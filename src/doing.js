// ---- air quality: the U.S. index, 0 to 500, hour by hour. Bands and words are the EPA's ----
const AIRB=[[0,'Good','#8fd07f'],[51,'Moderate','#f7dc5a'],[101,'Unhealthy for some','#f6a04d'],[151,'Unhealthy','#e0574f'],[201,'Very unhealthy','#a86bb5'],[301,'Hazardous','#8a4152']];
const airB=v=>AIRB.reduce((a,b)=>v>=b[0]?b:a),airInk=v=>v>=151?'#fff':'#1a1a1a';
const axisOf=(H,W,Hh,y0=6)=>H.map((x,i)=>x.h%12==0&&i>3&&i<HRS-3?`<path class="gl" d="M${i/(H.length-1)*W} ${y0}V${Hh}"/><text x="${i/(H.length-1)*W}" y="${Hh+14}">${x.h?'Noon':day(x.d)}</text>`:'').join('');
const airHead=H=>{const n=H[0];return n&&n.air!=null?`<span><b class="ki">${n.air}</b> now, ${airB(n.air)[1].toLowerCase()}</span>`:''};
const peakOf=H=>H.reduce((a,x,i)=>x.air!=null&&(a<0||x.air>H[a].air)?i:a,-1);
// a line over the index's own bands; hours without a number are marked as not given, and no answer at all is said out loud
function airCurve(M,W=360,Hh=84){const H=M.H.slice(0,HRS),p=peakOf(H);if(p<0)return M.airErr?'<div class="cv"><h3>Air quality<span>no answer right now</span></h3></div>':'';
  const n=H.length,top=Math.max(122,H[p].air*1.18),X=i=>i/Math.max(n-1,1)*W,Y=v=>Hh-v/top*(Hh-6),f=v=>v.toFixed(1),runs=[];let r=null;H.forEach((x,i)=>{if(x.air==null)r=null;else{if(!r)runs.push(r=[]);r.push([X(i),Y(x.air)])}});
  const last=H.reduce((a,x,i)=>x.air==null?a:i,0),end=last<n-1?X(last):W,px=Math.max(Math.min(X(p),end-14),14),up=Y(H[p].air)-6,py=up<15?Y(H[p].air)+16:up,P=runs.flat();
  const B=AIRB.map((b,i)=>({n:b[1],c:b[2],a:i?b[0]-1:0,z:AIRB[i+1]?AIRB[i+1][0]-1:500})).filter(b=>b.a<top).map(b=>({...b,y0:Math.max(Y(b.z),6),y1:Y(b.a)}));
  // each band's name goes in whichever corner of it the line and the number leave free
  const free=(x0,x1,y)=>!P.some(q=>q[0]>x0-3&&q[0]<x1+3&&q[1]>y-13&&q[1]<y+5)&&!(px+14>x0&&px-14<x1&&Math.abs(py-y)<14);
  const name=b=>{const w=b.n.length*6+4;if(b.y1-b.y0<13)return '';const at=[[4,b.y0+11],[4,b.y1-3.5],[end-w-4,b.y0+11],[end-w-4,b.y1-3.5]];if(!b.a)at.unshift(at.splice(1,1)[0]);const s=at.find(q=>free(q[0],q[0]+w,q[1]));return s?`<text class="bn" x="${f(s[0])}" y="${f(s[1])}">${b.n}</text>`:''};
  return `<div class="cv"><h3>Air quality${airHead(H)}</h3><svg viewBox="0 0 ${W} ${Hh+18}" role="img" aria-label="Air quality, next ${HRS} hours, highest ${H[p].air}, ${airB(H[p].air)[1].toLowerCase()}">${B.map(b=>`<rect class="ab0" x="0" y="${f(b.y0)}" width="${f(end)}" height="${f(b.y1-b.y0)}" fill="${b.c}"/>`).join('')}${W-end<12?'':`<rect class="nay" x="${f(end)}" y="6" width="${f(W-end)}" height="${Hh-6}" rx="4"/>${W-end<80?'':`<text x="${f((end+W)/2)}" y="${f(Hh/2+8)}">Not given yet</text>`}`}${axisOf(H,W,Hh)}${B.map(name).join('')}${runs.map(q=>`<path class="ka li" d="M${q.map(z=>z.map(f).join(' ')).join('L')}"/>`).join('')}<text class="pk" x="${f(px)}" y="${f(py)}">${H[p].air}</text></svg></div>`}
// the app's own heads-up, for the first stretch over 100 as far as the charts reach. A state's own air alert takes its place
function airAlert(M){const H=M.H.slice(0,HRS),i=H.findIndex(x=>x.air>100);if(i<0)return null;let e=i;while(e<H.length&&H[e].air>100)e++;const p=H.slice(i,e).reduce((a,x)=>x.air>a.air?x:a),b=airB(p.air),at=`${hr(p.h)}${p.d==M.nd?' today':' '+day(p.d).slice(0,3)}`,z=e<H.length?`${hr(H[e].h)} ${day(H[e].d)}`:'',sm=i?`May reach ${p.air} around ${at}`:`${H[0].air} now${p.air>H[0].air?`, up to ${p.air} around ${at}`:''}`;
  return {event:i?'Unhealthy air ahead':'Unhealthy air now',ends:0,off:0,sev:3,air:1,brief:sm,parts:[['When',`${i?`From ${hr(H[i].h)} ${day(H[i].d)}`:'Now'}${z?` until about ${z}`:`, through the next ${HRS} hours`}. Highest around ${at}, at ${p.air} (${b[1].toLowerCase()}).`],['What it means',p.air<=150?'People with asthma, lung or heart trouble, children, and older adults may feel it. Most others won’t.':p.air<=200?'Anyone may feel it, and people with asthma, lung or heart trouble, children, and older adults more so.':'Everyone is likely to feel it.'],['What to do',p.air<=150?'If you’re in one of those groups, take it easier outside and take more breaks.':p.air<=200?'Keep hard or long efforts outside short. If you’re in one of those groups, stay in where you can.':'Stay inside with the windows closed where you can.']]}}
// ---- good to do: every limit must hold ----
// lit: 'gold' is near sunrise and sunset, 'night' is full dark, 'any' is any hour, and nothing is daylight.
// f: feels like, w: wind, g: gusts, p: chance of rain or snow, dew: dew point, sky: cloud, moon: how much of it is lit while it is up,
// snow: inches on the ground, melt: how much of the deepest snow of the last 'back' days may be gone, r: good hours in a row. Degrees are Fahrenheit
const fig=(c,d)=>`<circle cx="${c[0]}" cy="${c[1]}" r="1.7"/><path d="${d}"/>`;
const WATER='The forecast can’t see waves, water temperature, ice, or wind that blows you away from shore.',TRAIL='The forecast can’t see ice, snow or mud on the ground.';
const ACT=[
 {k:'walk',n:'Walking',s:'Walk',f:[25,82],w:[0,20],p:30,r:2,no:TRAIL,i:fig([12.6,3.8],'M12.400 7.500 11 13.200l3.200 3 1 5M11 13.200l-1.600 4-2.700 4M12.400 8l3 3.200 2.800.6M12 7.800 8.700 9.900l-1 3.300')},
 {k:'run',n:'Running',s:'Run',f:[30,68],w:[0,15],p:30,dew:62,r:2,no:TRAIL,i:fig([15.6,4],'M13.300 7.700 10.400 13l4.100 2.500-1.300 5.700M10.400 13l-2 3.700H4M13.300 7.700l-4.500.2-2.500 3.400M13.300 7.700l2.700 3.700 3.800-.3')},
 {k:'hike',n:'Hiking',s:'Hike',f:[35,80],w:[0,20],g:30,p:25,r:3,no:TRAIL,i:fig([12.300,3.8],'M12.300 7.500 11.700 13.200l3 3.200.7 4.800M11.700 13.200l-1.700 4-2.300 4M12.300 8.300l2.900 2.900 3.300.4M18.700 8.500v12.700M9.900 7.300 7 7.900v5.200l2.800-.3')},
 {k:'bike',n:'Biking',s:'Bike',f:[45,85],w:[0,15],g:25,p:20,r:2,no:TRAIL,i:'<circle cx="5.800" cy="16" r="3.700"/><circle cx="18.200" cy="16" r="3.700"/><path d="M5.800 16 9 9.300h6.200l3 6.700M9 9.300l3.300 6.700 2.900-6.700M5.800 16h6.500M7.400 9.300h3M15.200 9.300l-.8-2.800h2.800"/>'},
 {k:'photo',n:'Photography',s:'Photos',f:[0,100],w:[0,20],p:30,sky:[20,70],r:1,lit:'gold',when:'Only near sunrise and sunset, when the light is warm and low.',i:'<path d="M3.500 8h4L9 5.500h6L16.500 8h4v11.200h-17Z"/><circle cx="12" cy="13.300" r="3.400"/>'},
 {k:'stars',n:'Stargazing',s:'Stars',f:[10,85],w:[0,12],p:10,sky:[0,25],moon:50,r:2,lit:'night',when:'Only in full dark. The moon counts only while it is up.',no:'The forecast can’t see street lights, haze or thin high cloud.',i:'<path d="M10.500 4.200 12.500 9l5.100.4-3.900 3.400 1.200 5-4.400-2.700-4.400 2.700 1.200-5L3.400 9.400 8.500 9ZM19 3v3.600M17.200 4.800h3.600M19.300 16.200v2.800M17.900 17.600h2.800"/>'},
 {k:'swim',n:'Swimming',s:'Swim',f:[80,105],w:[0,10],p:20,r:2,no:WATER,i:'<circle cx="17.200" cy="8.200" r="1.900"/><path d="M3.300 14.700 10.300 11 7.800 7.300l4.700-1.700 4 6.300M2.800 17.300c1.500 0 1.500 1.200 3.100 1.200s1.500-1.200 3-1.200 1.600 1.200 3.100 1.200 1.600-1.200 3.100-1.200 1.500 1.200 3 1.200 1.600-1.200 3.100-1.200"/>'},
 {k:'sail',n:'Sailing',s:'Sail',f:[55,92],w:[8,16],g:24,p:30,r:2,no:WATER,i:'<path d="M12 3v13M12 3.500c4 3 6.200 7 6.600 11.700H12M9.800 6.500c-2.300 2.500-3.600 5.500-4 8.700h4M3.800 18.200h16.400l-2 2.900H5.800Z"/>'},
 {k:'surf',n:'Windsurfing',s:'Windsurf',f:[60,95],w:[14,25],g:33,p:40,r:2,no:WATER,i:'<path d="M3 20.500c5 .9 12 .9 18-.4M10 20.300 14.300 3c3.700 3.700 5.200 8 4.600 12.600l-7.500-1.900"/><circle cx="6.900" cy="8.300" r="1.600"/><path d="M7 11l.4 4.700 1.400 4.300M7 11.700l4.900.4"/>'},
 {k:'ski',n:'Skiing',s:'Ski',f:[0,40],w:[0,20],g:35,p:20,snow:4,melt:50,back:5,r:2,no:'It can’t see ice, groomed trails, man-made snow or which lifts are open, and a mountain can hold more snow than the town below it.',i:'<circle cx="14.800" cy="4.300" r="1.700"/><path d="M12.900 8.200 9.600 12l4.300 2-1.900 4.300M12.900 8.200l2.800 3.100 3.300.2M12.900 8.200 8.300 8.500M19 11.500 16.700 17M8.300 8.500 5.200 13.700M3 15.800l15.200 5.200c1.100.3 2-.1 2.500-1"/>'}];
// the limits someone can change: name, unit, least and most allowed. Two numbers are a range, 'up' is a most and 'low' a least
const LIM={f:['Feels like','°',-40,120],w:['Wind','mph',0,60],g:['Gusts up to','mph',5,90],p:['Chance of rain or snow up to','%',0,100],dew:['Dew point up to','°',20,80],sky:['Cloud','%',0,100],moon:['Moon lit up to','%',0,100],snow:['Snow on the ground, at least','in',0,60],melt:['Snow lost to melting, up to','%',0,100],back:['Look back over','days',1,6],air:['Air quality up to','',0,500],db:['Dry before it, at least','hrs',0,48],da:['Dry after it, at least','hrs',0,96],soon:['Rain has to follow within','days',1,6],r:['Good hours in a row, at least','',1,12]};
// a saved copy keeps only what differs, and anything odd in it is dropped
function cleanAct(o){o=o&&typeof o=='object'?o:{};const L={},num=(v,f)=>v!==null&&v!==''&&Number.isFinite(+v)?Math.min(LIM[f][3],Math.max(LIM[f][2],Math.round(+v))):null;
  for(const a of ACT){const s=o.lim&&o.lim[a.k];if(!s||typeof s!='object')continue;for(const f in LIM){if(a[f]==null||s[f]==null)continue;const two=Array.isArray(a[f]),v=two?Array.isArray(s[f])&&s[f].length==2?s[f].map(x=>num(x,f)):[null]:num(s[f],f);if(two?v.includes(null)||v[0]>v[1]||v.join()==a[f].join():v==null||v===a[f])continue;(L[a.k]=L[a.k]||{})[f]=v}}
  return {show:o.show!==false,off:Array.isArray(o.off)?ACT.map(a=>a.k).filter(k=>o.off.includes(k)):[],lim:L,air:o.air>=0&&o.air<=500?Math.round(o.air):100}}
const rules=(o,k)=>({...ACT.find(a=>a.k==k),...o.lim[k]});
// 'show' is the one switch for all of them. The single switches and limits are kept while it is off
const actsOn=o=>o.show===false?[]:ACT.filter(a=>!o.off.includes(a.k)).map(a=>rules(o,a.k));
const actI=(a,z=24)=>`<svg class="aci" width="${z}" height="${z}" viewBox="0 0 24 24" aria-hidden="true">${a.i}</svg>`;
// how high the sun is 10, 30 and 50 minutes into an hour, and how much moonlight there is. Worked out once for each hour
const sunIn=(M,x)=>x.alt||(x.alt=[6e5,18e5,3e6].map(m=>sunAlt(x.ms+m,M.src))),moonIn=(M,x)=>x.lit??(x.lit=moonAlt(x.ms+18e5,M.src).alt>0?Math.round(phase(x.ms+18e5).lit*100):0);
const lightOk=(M,a,x)=>{const s=sunIn(M,x);return a.lit=='any'||(a.lit=='gold'?s.some(v=>v>=-4&&v<=6):a.lit=='night'?s.every(v=>v<-12):s[1]>-.83&&(a.lit!='work'||x.h>=8&&x.h<20))};
// official warnings that rule things out while they last, and the ones that only matter on the water
const STORM=/(tornado|severe thunderstorm|flash flood|hurricane|tropical storm|storm surge|tsunami|blizzard|winter storm|ice storm|snow squall|lake effect snow|high wind|extreme wind|dust storm|extreme cold|wind chill|extreme heat|excessive heat|avalanche)\b.*\bwarning/i,ROUGH=/small craft|gale|rip current|surf|beach hazard|marine|hazardous seas|lakeshore|lakewind|lake wind/i;
const stops=(L,ms)=>L.filter(a=>STORM.test(a.event)||ROUGH.test(a.event)).map(a=>({from:a.from||0,to:a.ends||Math.max(a.off||0,ms+864e5),wet:!STORM.test(a.event)}));
// some jobs and activities need it dry for a while before or after, or rain on the way. Dry means no rain or snow and a chance of 30% or less.
// Hours that nobody knows about count as not dry. Worked out once: how many dry hours lead up to each hour, and how many follow it
const RAINY=.1;
function dryMap(M){
  if(M.dm)return M.dm;const H=M.src.hours,now=M.H[0].ms,n=H.length,bad=x=>x.rain>=.01||x.snow>=.02||x.ms>=now&&(x.pop==null||x.pop>30),next=i=>H[i+1].ms-H[i].ms<54e5,S=Array(n).fill(0),U=Array(n).fill(0),R=[];
  for(let i=1;i<n;i++)S[i]=next(i-1)&&!bad(H[i-1])?S[i-1]+1:0;for(let i=n-2;i>=0;i--)U[i]=next(i)&&!bad(H[i+1])?U[i+1]+1:0;
  // when each spell of real rain starts. Past the hours that have amounts, a 60% chance counts
  let last=-9,sum=0,at=0;H.forEach((x,i)=>{const w=x.rain>=.008,g=x.rain==null&&x.t>33&&x.pop>=60;if(!w&&!g)return;if(i-last>6){sum=0;at=x.ms}last=i;const was=sum;sum+=g?RAINY:x.rain;if(was<RAINY&&sum>=RAINY)R.push(at)});
  const ix=new Map(H.map((x,i)=>[x.ms,i]));return M.dm={S,U,R,ix}}
function dryOk(M,a,x){const D=dryMap(M),i=D.ix.get(x.ms);return i!=null&&!(D.S[i]<(a.db||0))&&!(D.U[i]<(a.da||0))&&(!a.soon||D.R.some(t=>t>x.ms&&t<=x.ms+a.soon*864e5))}
function fits(M,a,x,air=100){if(M.stop&&M.stop.some(s=>x.ms+36e5>s.from&&x.ms<s.to&&(!s.wet||a.no==WATER)))return false;
  const f=x.fx??x.t,snowing=a.snow!=null&&(x.kind=='snow'||!x.kind&&x.t<=33);if(x.wind==null||x.pop==null||f==null||x.kind=='storms')return false;
  if(f<a.f[0]||f>a.f[1]||x.wind<a.w[0]||x.wind>a.w[1]||a.g!=null&&x.gust>a.g||x.pop>a.p&&!snowing||a.dew!=null&&x.dew>a.dew||a.sky&&(x.sky==null||x.sky<a.sky[0]||x.sky>a.sky[1])||x.air>Math.min(air,a.air??500)||!lightOk(M,a,x)||(a.db||a.da||a.soon)&&!dryOk(M,a,x))return false;
  if(a.moon!=null&&moonIn(M,x)>a.moon)return false;
  if(a.snow!=null){const g=M.gnd&&groundAt(M.gnd,x.ms,a.back);if(!g||g.now<a.snow||g.now<g.top*(1-a.melt/100))return false}
  return true}
// what an activity needs to know that the forecasts don't reach at some hour, though they do earlier on
const gap=(M,a,x)=>M.has.air&&x.air==null?'air quality':a.g!=null&&M.has.gust&&x.gust==null?'gusts':a.snow!=null&&M.gnd&&(M.gnd.v?M.gnd.v[Math.round((x.ms-M.gnd.t)/36e5)]==null:x.ms>M.now.ms+864e5)?'snow':'';
// the stretches of good hours. A night belongs to the day it starts on
const nightOfDay=x=>x.h<12?new Date(+new Date(x.d+'T12:00Z')-864e5).toISOString().slice(0,10):x.d;
function wins(M,a,air,n=HRS,sure){const R=[];M.H.slice(0,n).forEach((x,i)=>{if(!fits(M,a,x,air)||sure&&gap(M,a,x))return;const d=a.lit=='night'?nightOfDay(x):x.d,l=R[R.length-1];if(l&&l.e==i&&l.d==d)l.e=i+1;else R.push({a:i,e:i+1,d,h:x.h})});return R.filter(r=>r.e-r.a>=a.r||r.a==0&&a.r<3)}
const span2=r=>{const a=hr(r.h,1),b=hr((r.h+r.e-r.a)%24,1);return r.a==0?'to '+b:(a.slice(-1)==b.slice(-1)&&r.e-r.a<12?a.slice(0,-1):a)+'–'+b};
// what fits each day ahead: [activity, its best stretch, the forecast that stops short of it]. Hours that are known come first
const longSpan=r=>{const b=hr((r.h+r.e-r.a)%24);return r.a==0?'now to '+b:hr(r.h)+' to '+b};
function dayActs(M,o){
  const A=actsOn(o),n=M.H.length,top=q=>q.sort((x,y)=>(y.a==0)-(x.a==0)||(y.e-y.a)-(x.e-x.a))[0];M.has={air:M.H.some(x=>x.air!=null),gust:M.H.some(x=>x.gust!=null)};
  const W=A.map(a=>[a,wins(M,a,o.air,n,1),wins(M,a,o.air,n)]),mine=(q,d)=>q.filter(r=>r.d==d||r.a==0&&d==M.nd);
  return M.days.map(x=>!x?[]:W.map(([a,s,l])=>{const r=top(mine(s,x.d));if(r)return [a,r,''];const m=top(mine(l,x.d));return m&&[a,m,[...new Set(M.H.slice(m.a,m.e).map(h=>gap(M,a,h)).filter(Boolean))].join(' and ')]}).filter(Boolean))}
// one icon to tap for its name and hours. A dashed edge: it fits as far as anyone can tell, but a forecast stops short
const actB=(M,d,[a,r,g],z)=>{const t=`${a.n}, ${d==M.nd?'today':day(d)}: ${longSpan(r)}${g?`. The ${g} forecast doesn’t reach that far yet`:''}`;return `<button data-say="${t}" aria-label="${t}" title="${t}"${g?' class="du"':''}>${actI(a,z)}</button>`};
// under the 5 days: just the icons, two across, in a section that folds
function dayIcons(M,o){
  if(!actsOn(o).length)return '';const A=dayActs(M,o),D=M.days.slice(0,5).map((x,i)=>x&&[x.d,A[i]]).filter(Boolean),told=d=>M.H.some(h=>h.d==d&&h.wind!=null&&h.pop!=null);
  const N=[M.airErr?'Air quality didn’t answer, so it isn’t counted.':'',M.gndErr?`${actsOn(o).filter(a=>a.snow!=null).map(a=>a.n).join(' and ')} left out, because the snow readings didn’t come.`:''].filter(Boolean).join(' ');
  return foldSec('good','Good to do',`<div class="d5">${D.map(([d,L])=>`<div>${L.map(x=>actB(M,d,x,24)).join('')||`<em>${told(d)?'None':'–'}</em>`}</div>`).join('')}</div>${N?`<p class="cap">${N}</p>`:''}`)}
// at the end of each row of the 7 days: small icons (on a phone, eight at most in the space of six), and one tap on a day names them all with their hours
function weekIcons(M,o){
  if(!actsOn(o).length)return null;return dayActs(M,o).map((L,i)=>{const x=M.days[i];if(!x)return '';const n=i?day(x.d):'Today',t=L.length?`${n}: ${L.map(([a,r])=>`${a.s.toLowerCase()} ${r.a==0?'now ':''}${span2(r)}`).join(', ')}`:'';
    return `<td class="ga">${t?`<button data-say="${t}" aria-label="Good to do, ${t}"${L.length>6?' class="mny"':''}>${L.map(([a,,g],k)=>`<span class="${g?'du':''}${L.length>8&&k>6?' xt':''}">${actI(a,19)}</span>`).join('')}${L.length>8?`<em class="mr">+${L.length-7}</em>`:''}</button>`:`<em>${M.H.some(h=>h.d==x.d&&h.wind!=null&&h.pop!=null)?'None':'–'}</em>`}</td>`})}
// ---- the air and the snow on the ground come from other services, each on its own, so neither can hold up the forecast ----
const near1=v=>+(+v).toFixed(1);
// the U.S. air quality index by the hour, about four days ahead, for a square about 28 miles wide. Asked for to a tenth of a degree
async function airFor(p){const h=(await get(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${near1(p.lat)}&longitude=${near1(p.lon)}&hourly=us_aqi,uv_index&forecast_days=7&timezone=GMT`)).hourly,t=Date.parse(h.time[0]+'Z');if(!t||!h.us_aqi.some(x=>x!=null))throw new Error('no air');return {t,v:h.us_aqi.map(x=>x==null?null:Math.round(x)),uv:(h.uv_index||[]).map(x=>x==null?null:+x.toFixed(1))}}
// snow on the ground: what stations and volunteers nearby measured each morning, and a computer forecast of how it changes from there
const inchOf=v=>/^T/.test(v)?0:/^\d/.test(v)?parseFloat(v):null;
function stationsFrom(j,p){ // the middle one of the five nearest that have measured in the last three days; a missed day keeps the reading before it
  const C=(j.data||[]).filter(s=>s.meta&&s.meta.ll).map(s=>({mi:Math.hypot((s.meta.ll[0]-p.lon)*Math.cos(p.lat*Math.PI/180),s.meta.ll[1]-p.lat)*69,v:s.data.map(d=>inchOf(String(Array.isArray(d)?d[0]:d)))})).filter(s=>s.mi<=16&&s.v.slice(-3).some(x=>x!=null)).sort((a,b)=>a.mi-b.mi).slice(0,5);if(!C.length)return null;
  const last=Math.max(...C.map(s=>s.v.reduce((a,x,i)=>x==null?a:i,0)));C.forEach(s=>{let k=null;s.v=s.v.map(x=>x==null?k:k=x)});
  return {n:C.length,last,v:C[0].v.map((_,i)=>{const a=C.map(s=>s.v[i]).filter(x=>x!=null).sort((x,y)=>x-y);return a.length?(a[(a.length-1)>>1]+a[a.length>>1])/2:null})}}
async function snowFor(p,ms){
  const la=+(+p.lat).toFixed(2),lo=+(+p.lon).toFixed(2),D=k=>new Date(ms+k*864e5).toISOString().slice(0,10),w=.2/Math.cos(la*Math.PI/180),q={bbox:[lo-w,la-.2,lo+w,la+.2].map(x=>x.toFixed(2)).join(','),sdate:D(-6),edate:D(0),elems:[{name:'snwd'}],meta:['ll']};
  const [m,s]=await Promise.all([get(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&hourly=snow_depth&models=ecmwf_ifs025&past_days=6&forecast_days=7&timezone=GMT`).catch(()=>null),get('https://data.rcc-acis.org/MultiStnData?params='+encodeURIComponent(JSON.stringify(q)),45e3,1).catch(()=>null)]);
  const h=m&&m.hourly,v=h&&h.snow_depth.some(x=>x!=null)?h.snow_depth.map(x=>x==null?null:+(x*39.3701).toFixed(1)):null,st=s&&stationsFrom(s,p);if(!v&&!st)throw new Error('no snow');
  return {t:h?Date.parse(h.time[0]+'Z'):0,v,s:st,s0:Date.parse(D(-6)+'T13:00Z')}}
// inches at a time, and the deepest in the days before it. Measured where there are stations, carried on by the forecast's change
function groundAt(g,ms,back){
  const F=t=>g.v?g.v[Math.round((t-g.t)/36e5)]??null:null,ref=g.s?g.s0+g.s.last*864e5:0,base=g.s?g.s.v[g.s.last]:null,f0=g.s?F(ref):null;
  const at=t=>{if(!g.s)return F(t);if(t<=ref)return g.s.v[Math.max(0,Math.round((t-g.s0)/864e5))];const f=F(t);if(f==null||f0==null)return base;return f>=f0?base+f-f0:f0>0?base*f/f0:base};
  const now=at(ms);if(now==null)return null;let top=now;for(let k=1;k<=back*4;k++){const v=at(ms-k*216e5);if(v>top)top=v}return {now,top}}
const snowSay=(g,ms,back)=>{const x=g&&groundAt(g,ms,back);return !x?'':x.top<.5?`No snow on the ground near you${g.s?', by the nearest weather stations':', by a computer estimate'}.`:`Near you: about ${x.now<.5?'no snow':Math.round(x.now)+' in'} now, ${Math.round(x.top)} in at its deepest in the last ${back} days${g.s?`, measured at ${g.s.n} weather station${g.s.n>1?'s':''}`:', by a computer estimate'}.`};
