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
const rules=(o,k)=>({...ACT.find(a=>a.k==k),...o.lim[k]});
// 'show' is the one switch for all of them. The single switches and limits are kept while it is off
const actsOn=o=>o.show===false?[]:ACT.filter(a=>!o.off.includes(a.k)).map(a=>rules(o,a.k));
const actI=(a,z=24)=>`<svg class="aci" width="${z}" height="${z}" viewBox="0 0 24 24" aria-hidden="true">${a.i}</svg>`;
// how high the sun is 10, 30 and 50 minutes into an hour, and how much moonlight there is. Worked out once for each hour
const sunIn=(M,x)=>x.alt||(x.alt=[6e5,18e5,3e6].map(m=>sunAlt(x.ms+m,M.src))),moonIn=(M,x)=>x.lit??(x.lit=moonAlt(x.ms+18e5,M.src).alt>0?Math.round(phase(x.ms+18e5).lit*100):0);
const lightOk=(M,a,x)=>{const s=sunIn(M,x);return a.lit=='any'||(a.lit=='gold'?s.some(v=>v>=-4&&v<=6):a.lit=='night'?s.every(v=>v<-12):s[1]>-.83&&(a.lit!='work'||x.h>=8&&x.h<20))};
const stops=(L,ms)=>L.filter(a=>STORM.test(a.event)||ROUGH.test(a.event)).map(a=>({from:a.from||0,to:a.ends||Math.max(a.off||0,ms+864e5),wet:!STORM.test(a.event)}));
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
// inches at a time, and the deepest in the days before it. Measured where there are stations, carried on by the forecast's change
function groundAt(g,ms,back){
  const F=t=>g.v?g.v[Math.round((t-g.t)/36e5)]??null:null,ref=g.s?g.s0+g.s.last*864e5:0,base=g.s?g.s.v[g.s.last]:null,f0=g.s?F(ref):null;
  const at=t=>{if(!g.s)return F(t);if(t<=ref)return g.s.v[Math.max(0,Math.round((t-g.s0)/864e5))];const f=F(t);if(f==null||f0==null)return base;return f>=f0?base+f-f0:f0>0?base*f/f0:base};
  const now=at(ms);if(now==null)return null;let top=now;for(let k=1;k<=back*4;k++){const v=at(ms-k*216e5);if(v>top)top=v}return {now,top}}
const snowSay=(g,ms,back)=>{const x=g&&groundAt(g,ms,back);return !x?'':x.top<.5?`No snow on the ground near you${g.s?', by the nearest weather stations':', by a computer estimate'}.`:`Near you: about ${x.now<.5?'no snow':Math.round(x.now)+' in'} now, ${Math.round(x.top)} in at its deepest in the last ${back} days${g.s?`, measured at ${g.s.n} weather station${g.s.n>1?'s':''}`:', by a computer estimate'}.`};
