// ---- the big number: the temperature right now, near you. Weather stations post anywhere from every 20 minutes to once an hour, so between readings the number is worked out:
// each reading nearby is moved along by the forecast's change since it was taken, and the closest and newest count most. A reading under 15 minutes old from the closest station is shown as it is ----
const FRESH=15*6e4,OLDEST=100*6e4,NEAR=12,REACH=25;
const usable=(ms,now)=>now-ms<=OLDEST&&now-ms>-6e5;
// the forecast at any minute, straight from hour to hour. Hours that came with an older forecast are moved to join the new one, so a new forecast is never taken for a change in the weather
function tempLine(src,key='t'){
  const H=key=='t'?src.hours:src.hours.filter(x=>x[key]!=null).map(x=>({ms:x.ms,t:x[key]})),n=src.f0?H.findIndex(x=>x.ms>=src.f0):0,d=i=>H[i]&&H[i+1]&&H[i+1].ms-H[i].ms==36e5?H[i+1].t-H[i].t:null;let P=H.map(x=>[x.ms,x.t]);
  if(n>0){const s=[d(n),n>1?d(n-2):null].filter(x=>x!=null),off=H[n].t-(s.length?s.reduce((a,b)=>a+b,0)/s.length:0)-H[n-1].t;P=P.map((p,i)=>i<n?[p[0],p[1]+off]:p)}
  return ms=>{const i=P.findIndex(p=>p[0]>ms);if(i<0||!P.length)return null;if(i==0)return ms<P[0][0]-2*36e5||P.length<2?null:P[0][1]-(P[1][1]-P[0][1])*(P[0][0]-ms)/36e5;const a=P[i-1],b=P[i];return b[0]-a[0]>2*36e5?null:a[1]+(b[1]-a[1])*(ms-a[0])/(b[0]-a[0])}
}
function bigNow(src,L,ms){
  const f=tempLine(src),n=f(ms);if(n==null)return null;
  let X=L.filter(x=>usable(x.ms,ms)).map(x=>({...x,r:x.t-(f(x.ms)??n)})).filter(x=>Math.abs(x.r)<=25).sort((a,b)=>a.mi-b.mi); // 25 degrees off the forecast is more likely a broken thermometer
  // a reading 12 degrees away from what the others say is left out; with only two, the one farther from the forecast goes
  if(X.length>2){const s=X.map(x=>x.r).sort((a,b)=>a-b),m=(s[(s.length-1)>>1]+s[s.length>>1])/2;X=X.filter(x=>Math.abs(x.r-m)<=12)}else if(X.length==2&&Math.abs(X[0].r-X[1].r)>12)X=[Math.abs(X[0].r)<=Math.abs(X[1].r)?X[0]:X[1]];
  if(!X.length)return null;
  // the dew point's gap, from the same stations. Left out where a station gives none, or one that is above its temperature or 25 degrees off
  const wt=x=>Math.exp(-((x.mi/8)**2))*Math.exp(-Math.max(0,ms-x.ms)/48e5),fd=tempLine(src,'dew'),D=X.filter(x=>x.dw!=null&&x.dw<=x.t+1).map(x=>[x.dw-(fd(x.ms)??NaN),wt(x)]).filter(x=>Math.abs(x[0])<=25),dgap=D.length?D.reduce((s,x)=>s+x[0]*x[1],0)/(.02+D.reduce((s,x)=>s+x[1],0)):0;
  const a=X[0],last={t:Math.round(a.t),ms:a.ms,mi:a.mi};if(a.mi<=NEAR&&ms-a.ms<=FRESH)return {...last,last,gap:a.r,dgap};
  let w=.02,s=0;const C=[];for(const x of X){const k=wt(x);w+=k;s+=k*x.r;if(k>=.01||x==a)C.push(x)} // .02: with only far or old readings, the forecast has its say. C: the ones that count for something
  return {t:Math.round(n+s/w),est:1,ms,mi:a.mi,n:C.length,far:C[C.length-1].mi,last,gap:s/w,dgap};
}
const obsNow=()=>{const k=id(here()),o=!SNAP&&S.obs[k],d=S.data[k];return o&&o.L&&d?bigNow(d,o.L,nowMs()):null};
const away=mi=>mi<.75?'less than a mile':Math.round(mi)==1?'1 mile':Math.round(mi)+' miles';
function nowLine(){
  const k=id(here()),o=S.obs[k]||{},T=`<b>${dgs(M.cur.t)}</b>`,z=ms=>{const q=zoned(M.src.tz)(ms);return clock(q.h+q.m/60)},m=M.obs;
  if(m&&m.est)return `${T} is an estimate for ${z(m.ms)}, worked out from ${m.n>1?`${m.n} weather stations within ${away(m.far)}`:'the nearest weather station'} and the forecast’s change since they reported. The closest last measured ${dgs(m.last.t)} at ${z(m.last.ms)}, ${away(m.last.mi)} away. The number is worked out again every minute, and new readings are looked for every 5.`;
  return `${m?`${T} was measured at ${z(m.ms)}, ${away(m.mi)} away.`:`${T} is the forecast for this hour. ${SNAP?'':asked['o'+k]&&!o.err?'Checking the weather stations…':o.err>(o.at||0)?'The weather stations didn’t answer.':'No station nearby has a fresh reading.'}`}`;
}
