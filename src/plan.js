// ---- looking ahead: the best time outside today, tomorrow and this weekend ----
const DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],wkd=d=>new Date(d+'T12:00Z').getUTCDay(),nm=d=>DAYS[wkd(d)],Cap=s=>s[0].toUpperCase()+s.slice(1);
const dayWord=(M,d)=>d==M.nd?'today':d==nextDate(M.nd)?'tomorrow':nm(d),onDay=(M,d)=>d==M.nd||d==nextDate(M.nd)?dayWord(M,d):'on '+nm(d);
const outRuns=(M,o)=>wins(M,rules({...o,lim:o.lim||{}},'walk'),o.air,M.H.length),longest=q=>q.slice().sort((x,y)=>(y.e-y.a)-(x.e-x.a))[0],runOn=(R,d)=>longest(R.filter(r=>r.d==d));
const degs=(M,r)=>{const T=M.H.slice(r.a,r.e).map(x=>x.t),l=min(T),h=max(T);return h-l<4?dgs(h):dg(l)+'–'+dgs(h)},spanN=r=>(r.a==0?'now ':'')+span2(r);
// the forecast for a day counts as known once it reaches late afternoon
const reaches=(M,d)=>M.H.some(x=>x.d==d&&x.h>=16&&x.wind!=null&&x.pop!=null);
// why a day has no good stretch: what rules out the most of its daylight
function whyNot(M,o,d){
  const r=rules({...o,lim:o.lim||{}},'walk'),H=M.H.filter(x=>x.d==d&&sunIn(M,x)[1]>-.83);if(!H.length)return '';if(!H.some(x=>x.wind!=null&&x.pop!=null))return 'No forecast that far yet';
  const f=x=>x.fx??x.t,P=H.reduce((a,x)=>(x.pop??-1)>(a.pop??-1)?x:a),k=P.kind||(P.t<=33?'snow':'rain'),fm=max(H.map(f));
  const C=[[x=>M.stop&&M.stop.some(s=>!s.wet&&x.ms+36e5>s.from&&x.ms<s.to),()=>'Storm warning'],[x=>x.pop>r.p||x.kind=='storms',()=>`${Cap(k)} ${P.pop>=60?'likely':'possible'}, ${P.pop}% around ${hr(P.h)}`],[x=>f(x)<r.f[0],()=>fm<r.f[0]?`Too cold, feels like ${dgs(fm)} at best`:'Too cold for long'],[x=>f(x)>r.f[1],()=>`Too hot, feels like up to ${dgs(fm)}`],[x=>x.wind>r.w[1],()=>`Too windy, up to ${max(H.map(x=>x.wind))} mph`],[x=>x.air>o.air,()=>'Unhealthy air']].map(([t,s])=>[H.filter(t).length,s]).reduce((a,b)=>b[0]>a[0]?b:a);
  return C[0]?C[1]():'No good stretch'}
function ahead(M,o){
  const R=outRuns(M,o),A=dayActs(M,o),D=M.days.map(x=>x&&x.d),of=d=>A[D.indexOf(d)]||[],tm=nextDate(M.nd),ico=(d,L=of(d))=>L.length?`<i>${L.map(x=>actB(M,d,x,22)).join('')}</i>`:'';
  const row=(t,d)=>{const r=runOn(R,d),L=of(d),y=r?'':whyNot(M,o,d);if(!r&&!L.length&&!y)return '';const b=!r&&L.slice().sort((x,z)=>(z[1].e-z[1].a)-(x[1].e-x[1].a))[0];
    return `<div class="la${r||b?'':' no'}"><b>${t}</b><span><strong>${r?`${r.a==0?'Now':'Best'} ${span2(r)}, ${degs(M,r)}`:b?`${b[0].n} ${spanN(b[1])}`:y}</strong>${b&&y?`<small>${y}</small>`:''}${ico(d)}</span></div>`};
  const dark=!M.up&&M.nh>12,st=dark&&of(M.nd).filter(([a])=>a.lit=='night'),rows=[dark?(st.length?`<div class="la"><b>Tonight</b><span><strong>${st[0][0].k=='stars'?'Stars':st[0][0].n} ${spanN(st[0][1])}</strong>${ico(M.nd,st)}</span></div>`:''):row('Today',M.nd),row('Tomorrow',tm)];
  // the weekend: which day to pick, and whether an earlier one is better than both
  const w=wkd(M.nd),sat=D.find(d=>d&&wkd(d)==6),sun=D.find(d=>d&&wkd(d)==0);
  if(w==0){if(sat&&reaches(M,sat))rows.push(row('Saturday',sat))}
  else if(sat&&!(w==6&&dark)){
    const a=runOn(R,sat),b=sun&&runOn(R,sun),n=r=>r?r.e-r.a:0,say=d=>dayWord(M,d),kb=sun&&reaches(M,sun),new_=[sat,sun].filter(d=>d&&d!=M.nd&&d!=tm);
    const because=d=>{const i=M.H.findIndex(x=>x.d==d&&x.pop>=50&&x.h<20),x=M.H[i];if(x&&!(i&&M.H[i-1].pop>=50))return `${Cap(x.kind=='storms'?'storms':x.kind||(x.t<=33?'snow':'rain'))} ${x.kind=='storms'?'start':'starts'} ${say(d)} around ${hr(x.h)}.`;const y=runOn(R,d)?'':whyNot(M,o,d);return y?`${nm(d)}: ${y[0].toLowerCase()+y.slice(1)}.`:`${Cap(say(d))} has fewer good hours.`};
    const early=longest(R.filter(r=>r.d<sat&&(r.d!=M.nd||!dark))),list=[sat,sun].filter(d=>d&&new_.includes(d)).map(d=>{const r=runOn(R,d);return r?`${nm(d)} ${span2(r)}, ${degs(M,r)}`:''}).filter(Boolean).join('. ');let v,s=list,pick=null;
    if(!reaches(M,sat)){v='';}
    else if(!kb){v=a?'Saturday looks good.':`Saturday: ${whyNot(M,o,sat).replace(/^./,c=>c.toLowerCase())||'no good stretch'}.`;s=[list,'Sunday’s forecast isn’t in yet'].filter(Boolean).join('. ');pick=a&&sat}
    else if(!a&&!b){v=early?`Do it before the weekend. Best is ${say(early.d)}.`:'Neither day is good for long outside.';s=early?`${Cap(say(early.d))} ${spanN(early)}, ${degs(M,early)}. ${nm(sat)}: ${(whyNot(M,o,sat)||'no good stretch').replace(/^./,c=>c.toLowerCase())}`:whyNot(M,o,sat)}
    else if(n(a)>n(b)+2){v=`Do it ${say(sat)=='tomorrow'?'Saturday':say(sat)}. ${because(sun)}`;pick=sat}
    else if(n(b)>n(a)+2){v=`${w==6?'Tomorrow':'Sunday'} is the better day. ${a&&n(a)>3?'':because(sat)}`.trim();pick=sun}
    else{v='Either day works.';pick=n(a)>=n(b)?sat:sun}
    if(v)rows.push(`<div class="la wk"><b>Weekend</b><span><strong>${v}</strong>${s?`<small>${s}</small>`:''}${pick&&new_.includes(pick)?ico(pick):''}</span></div>`)}
  const t=!dark&&runOn(R,M.nd),u=runOn(R,tm),h=rows.filter(Boolean).join('');
  return h&&foldSec('best','Best times outside',`<div class="las">${h}</div>`,t?'Today '+spanN(t):u?'Tomorrow '+span2(u):'')}
// ---- jobs around the house: only the ones the weather calls for, each with when and why ----
const JOBS=[
 {k:'salt',n:'Put salt down',i:'<path d="M8 9.500h8l1 11H7ZM9 9.500V5.500h6v4M10.300 13.500h.01M13.700 13.500h.01M12 16.500h.01"/>'},
 {k:'shovel',n:'Clear the drive',i:'<path d="M9.500 3.500h5M12 3.500v9M7.500 12.500h9v4.500a4.500 4.500 0 0 1-9 0Z"/>'},
 {k:'tap',n:'Let a faucet drip',i:'<path d="M3 9.500h10a5 5 0 0 1 5 5v.5M3 6.500v6M9 9.500V5M6.500 5h5M18 18c1 1.300 1.500 2 1.500 2.700a1.500 1.500 0 0 1-3 0c0-.700.500-1.400 1.500-2.700Z"/>'},
 {k:'mow',n:'Mow the lawn',i:'<circle cx="6.800" cy="18" r="2.400"/><circle cx="16" cy="18" r="2.400"/><path d="M4.400 15.500V12h8.800l3.300 3.500M13.200 12 19 4.500h2M9.200 18h4.400"/>'},
 {k:'water',n:'Skip the sprinklers',i:'<path d="M12 3.500c3.500 4.300 5.500 7.200 5.500 10a5.500 5.500 0 0 1-11 0c0-2.800 2-5.700 5.500-10ZM4 5l16 15"/>'},
 {k:'wind',n:'Bring in or tie down loose things',i:'<path d="M3 9h11a2.500 2.500 0 1 0-2.500-2.500M3 13h15a2.500 2.500 0 1 1-2.500 2.500M3 17h8"/>'},
 {k:'paint',n:'Paint or stain outside',i:'<path d="M4 4.500h13v5H4ZM17 7h3v5.500h-9V16M9.500 16h3v5h-3Z"/>'},
 {k:'fresh',n:'Open the windows',i:'<path d="M5 4h14v16H5ZM12 4v16M5 12h14"/>'},
 {k:'shut',n:'Close the blinds on hot days',i:'<path d="M4 4h16M5.500 8h13M5.500 12h13M5.500 16h13M5.500 20h13M17 4v16"/>'},
 {k:'sunin',n:'Let the winter sun in',i:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2.500M12 18.500V21M3 12h2.500M18.500 12H21M5.600 5.600l1.800 1.800M16.600 16.600l1.800 1.800M18.400 5.600l-1.800 1.800M7.400 16.600l-1.800 1.800"/>'},
 {k:'leak',n:'Look for drafts',i:'<path d="M5 21V3.500h9V21M3 21h13M11.300 12.500h.01M17 8h2.500a1.700 1.700 0 1 0-1.700-1.700M17 12h4M17 16h2a1.600 1.600 0 1 1-1.600 1.600"/>'}];
// the limits someone can change: name, unit, least, most and the starting value
const JLIM={snow:['Salt and clear for snow of at least','in',.5,24,1],cold:['Drip a faucet at or below','°',-40,32,5],rain:['Skip sprinklers for rain of at least','in',.1,5,.25],gust:['Tie things down for gusts of at least','mph',15,90,35],wlo:['Open the windows from','°',45,80,60],whi:['Open the windows up to','°',55,95,76],sunhot:['Close the blinds for highs of at least','°',65,115,85]};
const jobLim=(o,f)=>o.lim[f]??JLIM[f][4];
function cleanJob(o){o=o&&typeof o=='object'?o:{};const lim={};for(const f in JLIM){const v=o.lim&&o.lim[f];if(v==null||v===''||!Number.isFinite(+v))continue;const x=Math.min(JLIM[f][3],Math.max(JLIM[f][2],JLIM[f][1]=='in'?+(+v).toFixed(2):Math.round(+v)));if(x!==JLIM[f][4])lim[f]=x}return {show:o.show!==false,off:Array.isArray(o.off)?JOBS.map(j=>j.k).filter(k=>o.off.includes(k)):[],lim}}
const jobI=(j,z=26)=>`<svg class="aci" width="${z}" height="${z}" viewBox="0 0 24 24" aria-hidden="true">${j.i}</svg>`;
// one spell of rain or snow: hours with some, and breaks of up to 6 hours between them
function spells(H,k,least){const R=[];H.forEach((x,i)=>{if(!(x[k]>=least))return;const l=R[R.length-1];if(l&&i-l.e<=6){l.e=i+1;l.v+=x[k]}else R.push({a:i,e:i+1,v:x[k]})});return R.map(r=>({...r,more:r.e<H.length?H[r.e][k]==null:true}))}
const mild=M=>avg(M.days.filter(Boolean).map(x=>x.hi))>=55,growing=M=>mild(M)&&min(M.days.filter(Boolean).map(x=>x.lo))>32;
function jobsFor(M,o){ // each job: when, why, and the stretch of time it is about
  const H=M.src.hours,i0=H.length-M.H.length,J=[],H1=36e5,tm=nextDate(M.nd),W=d=>dayWord(M,d),at=x=>`${hr(x.h)} ${W(x.d)}`,add=(k,t,by,y,from,to,due,rest)=>{if(!o.off.includes(k))J.push({k,t,by,y,from,to,due,rest})};
  const lowOver=(a,b)=>min(H.slice(a,b).map(x=>x.t)),L=f=>jobLim(o,f),inches=(s,say)=>{const n=say==inch&&s.v>=3?String(Math.round(s.v)):say(s.v);return `About ${n}${s.more?' or more':''} ${n=='1'&&!s.more?'inch':'inches'}`},end=i=>i<H.length?H[i].ms:H[H.length-1].ms+H1,hh=i=>H[Math.min(i,H.length-1)];
  // snow, and freezing rain, which wants salt too
  const S=spells(H,'snow',.02).filter(s=>s.v>=L('snow')),s1=S.find(s=>s.a>i0&&s.a<i0+72),ice=H.findIndex((x,i)=>i>i0&&i<i0+72&&x.kind=='freezing rain'&&x.pop>=50),sa=s1&&!(ice>=0&&ice<s1.a)?s1.a:ice;
  if(sa>=0){const x=H[sa],deep=lowOver(sa,sa+12)<15;add('salt',deep?'Put down ice melt for deep cold':'Put salt down','Before '+at(x),deep?`It falls to ${dgs(lowOver(sa,sa+12))}, and plain rock salt stops working near ${dgs(15)}.`:x.kind=='freezing rain'?'Freezing rain is likely, and salt keeps steps and walks from icing over.':'A thin layer under the snow keeps it from sticking.',x.ms,s1&&sa==s1.a?end(s1.e):x.ms+12*H1,x.ms,12)}
  // rain or meltwater that freezes later on
  else{const z=iceAhead(M);if(z)add('salt','Put salt on the wet spots',z.now?'Now':'Before '+at(H[z.a]),z.k=='melt'?'Melted snow can freeze again on steps and walks.':'Rain can freeze on steps and walks.',z.from,z.to,z.from,12)}
  const morn=s=>{const x=hh(s.e);return x.h<8?x.d:nextDate(x.d)},s2=S.find(s=>s.a<i0+96&&(morn(s)>M.nd||morn(s)==M.nd&&M.nh<12));
  if(s2){const d=morn(s2),x=hh(s2.e),c=lowOver(s2.e,s2.e+36),done=s2.e<=i0;add('shovel','Clear the drive',d==M.nd?'This morning':`By ${d==tm?'tomorrow':nm(d)} morning`,`${inches(s2,inch)}, ${done?'which has ended':`ending around ${at(x)}`}.${c<=20&&s2.e<H.length?` It hardens as it falls to ${dgs(c)}.`:''}`,H[s2.a].ms,end(s2.e),Date.parse(d+'T14:00Z'),12)}
  // deep cold
  const c=H.findIndex((x,i)=>i>=i0&&i<i0+120&&x.t<=L('cold'));
  if(c>=0){const x=H[c],q=nightOfDay(x),lo=lowOver(c,c+30),nite=x.h>=17||x.h<10;let e=c;while(e<H.length&&(H[e].t<=L('cold')+5))e++;add('tap','Let a faucet drip',c==i0?'Now':nite?(q==M.nd?'Tonight':q<M.nd?'This morning':nm(q)+' night'):Cap(W(x.d)),`Down to ${dgs(lo)}. Pipes on outside walls can freeze.`,x.ms,end(e),x.ms,48)}
  // the growing season: mild days and no frost
  const dd=M.days.filter(Boolean),warm=mild(M),grow=growing(M),RN=spells(H,'rain',.008),r1=RN.find(r=>r.e>i0&&r.v>=.1&&r.a<i0+96),r2=RN.find(r=>r.e>i0&&r.v>=L('rain')&&r.a<i0+84);
  if(grow&&r1&&r1.a>i0){const ok=(x,i)=>i>=i0&&i<r1.a&&x.h>=10&&x.h<20&&x.pop<=25&&x.t>=45&&x.t<=95&&x.wind<=25&&!H.slice(Math.max(0,i-8),i).some(y=>y.rain>=.008||y.pop>50),R=[];H.forEach((x,i)=>{if(!ok(x,i))return;const l=R[R.length-1];if(l&&l.e==i&&l.d==x.d)l.e++;else R.push({a:i,e:i+1,d:x.d,h:x.h})});const b=longest(R.filter(r=>r.e-r.a>=3&&wkd(r.d)%6==0))||longest(R.filter(r=>r.e-r.a>=2)); // a weekend day first, since that is when most people are free
    if(b)add('mow','Mow the lawn',`${Cap(W(b.d))} ${spanN({...b,a:b.a-i0,e:b.e-i0})}`,`${b.a==i0?'The grass is dry now':'The dew is gone by then'}, and rain ${onDay(M,H[r1.a].d)} leaves it wet.`,H[i0].ms,H[r1.a].ms,H[b.a].ms,96)}
  if(grow&&r2){const u=H[Math.min(r2.e+47,H.length-1)];add('water','Skip the sprinklers','Until '+W(u.d),`${inches(r2,winch)} of rain ${r2.a<=i0?'now':onDay(M,H[r2.a].d)}.`,H[r2.a].ms,end(r2.e+48),H[i0].ms,0)}
  // strong wind
  const g=H.findIndex((x,i)=>i>=i0&&i<i0+96&&x.gust>=L('gust'));
  if(g>=0){let e=g;H.slice(g,g+24).forEach((x,i)=>{if(x.gust>=L('gust'))e=g+i+1});add('wind',warm?'Bring in cushions and umbrellas':'Tie down loose things outside',g==i0?'Now':'Before '+at(H[g]),`Gusts up to ${max(H.slice(g,e).map(x=>x.gust))} mph.`,H[g].ms,end(e),H[g].ms,12)}
  // paint needs two dry days before it, one after, and mild air all along
  if(grow){const p=dd.find(x=>{const a=H.findIndex(y=>y.d==x.d&&y.h==9);if(a<48||a<i0)return false;const all=H.slice(a-48,a+34),day=H.slice(a,a+9);return all.length==82&&all.every(y=>y.pop!=null&&y.pop<=25&&!(y.rain>=.008))&&day.every(y=>y.t>=50&&y.t<=90&&y.wind<=15)&&H.slice(a,a+34).every(y=>y.t>=40)});if(p){const a=H.findIndex(y=>y.d==p.d&&y.h==9);add('paint','Paint or stain outside',Cap(W(p.d)),'Two dry days before it, one after, and mild air.',H[a].ms,H[a].ms+24*H1,H[a].ms,13*24)}}
  J.push(...saverJobs(M,L,o.off));
  // and the ones this person added, which all run on the rules in own.js
  for(const j of JOBS)if(j.own&&!o.off.includes(j.k)){const r=ownJob(M,j);if(r)J.push({k:j.k,t:j.n,...r})}
  const late=j=>['fresh','shut','sunin','leak'].includes(j.k)?1:0;return J.sort((a,b)=>late(a)-late(b)||a.due-b.due)}
// ticked off: gone until this spell of weather is over. 'done' holds when each one may come back
const jobsLeft=(M,o,done={})=>jobsFor(M,o).filter(j=>!(done[j.k]>j.from));
const jobUntil=(j,ms)=>Math.max(j.to,ms)+j.rest*36e5;
function house(M,o,done,undo){
  if(o.show===false)return ''; // the one switch for all of them. The single switches and limits are kept while it is off
  const L=jobsLeft(M,o,done);if(!L.length&&!undo)return '';
  return foldSec('jobs','Around the house',L.map(j=>`<div class="jb">${jobI(JOBS.find(x=>x.k==j.k))}<span><b>${j.t}</b><strong>${j.by}</strong><small>${j.y}</small></span><button class="tick" data-job="${j.k}" aria-label="${j.t}: tick off"><i></i></button></div>`).join('')+(undo?`<p class="undo">${undo} is ticked off. <button data-job="undo">Undo</button></p>`:''),L.length?L.length+' to do':'All done')}
