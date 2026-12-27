// ---- the rest of today, corrected by the readings. When it is 5 degrees warmer than weather.gov said, the next hours are raised too: by the whole gap now, and by a smaller share each hour until it is gone ----
// KEEP: how much of the gap is still there that many hours later. From weather.gov's own past forecasts and the airports' readings in Minnesota and Wisconsin, in all four seasons (tools/fade.html)
// On 40 other days it took the average miss from 2.0 to 1.2 degrees an hour ahead, 2.0 to 1.5 two hours ahead, 2.0 to 1.7 at three and 2.1 to 1.9 at four. Past eight hours it no longer helped
const KEEP=[1,.8,.65,.55,.45,.35,.25,.2,.1,0];
const keepAt=h=>{h=Math.max(0,h);const i=Math.floor(h),a=KEEP[i]??0;return a+((KEEP[i+1]??0)-a)*(h-i)};
// how far to move an hour that is h hours away. The part of a gap past 8 degrees is mostly a change that came early or late, and is gone in 3 hours
const moveBy=(g,h)=>Math.sign(g)*(Math.min(Math.abs(g),8)*keepAt(h)+Math.max(0,Math.abs(g)-8)*Math.max(0,1-Math.max(0,h)/3));
// what the closest station has measured so far today, for the hours that are over
async function pastFor(p){
  const k=id(p),D=S.data[k],s=((S.obs[k]||{}).L||[]).filter(x=>x.net&&x.mi<=NEAR).sort((a,b)=>a.mi-b.mi)[0],d=zoned(D.tz)(nowMs()).d;if(!s)return {d,L:[]};
  const O=(await get(`${IEM}api/1/obhistory.json?station=${encodeURIComponent(stationId(s.id))}&network=${encodeURIComponent(s.net)}&date=${d}`,8e3,2)).data||[];
  return {d,L:O.filter(o=>o.tmpf!=null).map(o=>[Date.parse(o.utc_valid),o.tmpf]).filter(o=>o[0]>0).sort((a,b)=>a[0]-b[0])}}
// readings far off the forecast, or far off both of their neighbors, are left out
const soundPast=(L,f)=>L.filter(([ms,t],i)=>{const g=f(ms),a=L[i-1],b=L[i+1];return (g==null||Math.abs(t-g)<=25)&&!(a&&b&&Math.abs(t-a[1])>12&&Math.abs(t-b[1])>12&&(t>a[1])==(t>b[1]))});
const lineAt=(L,ms)=>{const i=L.findIndex(o=>o[0]>=ms);if(i<0){const l=L[L.length-1];return l&&ms-l[0]<=18e5?l[1]:null}const b=L[i],a=L[i-1];if(!a||b[0]==ms)return b[0]-ms<=18e5?b[1]:null;return b[0]-a[0]>9e6?null:a[1]+(b[1]-a[1])*(ms-a[0])/(b[0]-a[0])};
// a copy of the forecast with this hour, the hours ahead and today's earlier hours corrected. weather.gov's own numbers stay as they came in src. gov: its number, on the hours that were changed
function adjusted(src,obs,past,ms){
  const f=tempLine(src),nd=zoned(src.tz)(ms).d,L=past&&past.d==nd?soundPast(past.L.filter(o=>o[0]<=ms),f):[],g=obs?obs.gap:0,dg=obs&&obs.dgap||0;if(!L.length&&!g&&!dg)return src;
  let to=0;const hours=src.hours.map(x=>{const h=(x.ms-ms)/36e5;let t=x.t,dew=x.dew;if(h>-1){t=Math.round(x.t+moveBy(g,h));if(dew!=null)dew=Math.round(dew+moveBy(dg,h));if(t!=x.t&&h>0)to=x.ms+36e5}else if(x.d==nd){const r=lineAt(L,x.ms);if(r!=null)t=Math.round(r)}
    if(dew!=null)dew=Math.min(dew,t);if(t==x.t&&dew==x.dew)return x;return {...x,t,...(t==x.t?{}:{was:x.t}),dew,hum:dew==null?x.hum:humAt(dew,t)}});
  const T=L.map(o=>Math.round(o[1])).concat(obs?obs.t:[]);
  // the hours of today from before the forecast began, as measured
  const early=[];for(let q=src.hours[0].ms-36e5;zoned(src.tz)(q).d==nd;q-=36e5){const r=lineAt(L,q);if(r!=null)early.push([zoned(src.tz)(q).h,Math.round(r)])}
  return {...src,hours,early,adj:to?{gap:g,to}:null,seen:T.length?{hi:Math.max(...T),lo:Math.min(...T)}:null}}
// a gap in the degrees on show, and which way it goes
const gapSay=g=>{const n=Math.abs(Math.round(CELS?g/1.8:g));return `${n}° ${g>0?'warmer':'colder'}`};
const hourSay=(M,ms)=>{const q=zoned(M.src.tz)(ms);return hr(q.h)+(q.d==M.nd?'':' tomorrow')};
// one line under the top sentence, once the correction is big enough to notice
const adjNote=M=>{const a=M.src.adj;return a&&Math.abs(a.gap)>=1.5?`<small class="adj">It’s ${gapSay(a.gap)} than forecast, so the hours until ${hourSay(M,a.to)} are adjusted.</small>`:''};
function adjText(M){
  const a=M.src.adj,at=h=>Math.round(keepAt(h)*100)+'%';
  return `${a&&Math.abs(a.gap)>=.5?`Right now it’s ${gapSay(a.gap)} than weather.gov’s forecast, so the hours until ${hourSay(M,a.to)} are ${a.gap>0?'raised':'lowered'}. `:'When it’s warmer or colder than weather.gov’s forecast, the next hours are corrected. Right now the two agree. '}The whole gap counts now, ${at(1)} of it in an hour, ${at(3)} in 3 hours, ${at(6)} in 6 and none after 9. Those shares made past forecasts in Minnesota and Wisconsin the most accurate. Dew point is corrected the same way. Tap an hour on the clock to see what it was before.</p><p>Today’s earlier hours are what the nearest station measured. Wind, clouds and rain, the days ahead and official warnings are weather.gov’s own.`}
