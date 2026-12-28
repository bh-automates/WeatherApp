// ---- your own jobs and activities: what one can hold, the ready-made ones to start from, and how each rule is worked out and said ----
// An activity has the same limits as the ten that came with the app. A job follows one of three rules (ty):
//  good: a stretch of weather that suits it, with the same kinds of limits
//  ev:   some weather (e) of at least v, and at most vx. at says when to do the job: b before it, d while it lasts, a after it, s hold off until hrs hours after it
//  dry:  less than v inches of rain over the next days, and highs of at least hi
// mo: 'grow' is mild days with no frost, two numbers are the first and last month, and nothing is all year. rest: days it stays away once ticked off
const EV={rain:['Rain','in',.05,5],snow:['Snow or ice','in',.1,24],wind:['Strong wind','mph',15,90],cold:['Cold','°',-40,60],hot:['Heat','°',50,120],storm:['Thunderstorms','',0,0]},EV0={rain:.25,snow:1,wind:35,cold:32,hot:90};
const LITS={day:'Daylight',gold:'Near sunrise and sunset',night:'After dark',any:'Any time'},ATS={b:'Before it starts',d:'While it lasts',a:'Once it’s over',s:'Hold off until it’s over'},MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
const WIDE={f:[-40,120],w:[0,60],sky:[0,100]},MAXOWN=30,ownKey=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
// ---- a rule is only ever made of the parts named here, each kept within its limits. Everything typed, saved or sent by someone else goes through this ----
const cleanName=v=>typeof v!='string'?'':v.slice(0,200).normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu,' ').replace(/['`]/g,'’').replace(/&/g,'and').replace(/[<>"\\]/g,'').replace(/\s+/g,' ').trim().replace(/^.{40}.*$/su,t=>[...t].slice(0,40).join('')).trim();
const numIn=(v,lo,hi,dec)=>{if(typeof v!='number'&&typeof v!='string'||String(v).trim()===''||!Number.isFinite(+v))return null;const x=Math.min(hi,Math.max(lo,+v));return dec?+x.toFixed(2):Math.round(x)};
const cleanMo=m=>m=='grow'?m:Array.isArray(m)&&m.length==2&&m.every(x=>Number.isInteger(x)&&x>=1&&x<=12)?[m[0],m[1]]:null;
function cleanItem(x,job){
  if(!x||typeof x!='object'||Array.isArray(x))return null;const n=cleanName(x.n);if(!n)return null;const o={n,ic:typeof x.ic=='string'&&ownKey(ICO,x.ic)?x.ic:'star'};if(typeof x.l=='string'&&LIBK.has((job?'j.':'a.')+x.l))o.l=x.l;
  const lim=(f,z)=>numIn(x[f],LIM[f][2],LIM[f][3])??z,pair=f=>{const v=Array.isArray(x[f])?x[f]:[],a=numIn(v[0],LIM[f][2],LIM[f][3])??WIDE[f][0],b=numIn(v[1],LIM[f][2],LIM[f][3])??WIDE[f][1];return a>b?[b,a]:[a,b]};
  if(job){o.ty=['good','ev','dry'].includes(x.ty)?x.ty:'good';const m=cleanMo(x.mo);if(m)o.mo=m;const r=numIn(x.rest,0,365);if(r)o.rest=r}
  if(!job||o.ty=='good'){
    o.f=pair('f');o.w=pair('w');o.p=lim('p',100);for(const f of ['g','dew','air']){const v=lim(f);if(v!=null)o[f]=v}for(const f of ['db','da']){const v=lim(f);if(v)o[f]=v}
    const k=pair('sky');if(k[0]>0||k[1]<100)o.sky=k;o.r=lim('r',2);o.lit=typeof x.lit=='string'&&ownKey(LITS,x.lit)?x.lit:'day';if(o.lit=='night'){const v=lim('moon');if(v!=null)o.moon=v}
    if(job){const v=lim('soon');if(v)o.soon=v}else{if(x.sea===true)o.sea=true;const v=lim('snow');if(v){o.snow=v;o.melt=lim('melt',100);o.back=lim('back',5)}}}
  else if(o.ty=='ev'){o.e=typeof x.e=='string'&&ownKey(EV,x.e)?x.e:'rain';o.at=typeof x.at=='string'&&ownKey(ATS,x.at)?x.at:'b';if(o.e!='storm'){const E=EV[o.e],d=E[1]=='in';o.v=numIn(x.v,E[2],E[3],d)??EV0[o.e];if(d){const y=numIn(x.vx,E[2],E[3],1);if(y!=null&&y>o.v)o.vx=y}}if(o.at=='s')o.hrs=numIn(x.hrs,0,96)??24}
  else{o.v=numIn(x.v,.05,5,1)??.25;o.days=numIn(x.days,1,6)??3;const h=numIn(x.hi,-40,110);if(h!=null)o.hi=h}
  return o}
// ---- the ready-made list. [key, name, icon, rule] ----
const GO=(o,ty='good')=>({ty,...o}),E_=(e,at,v,o)=>({ty:'ev',e,at,v,...o}),DRY=(v,days,hi,o)=>({ty:'dry',v,days,hi,...o});
const LIBJ=[
 ['Yard and garden',[
  ['garden','Water the garden','can',DRY(.25,4,75,{rest:3})],
  ['trees','Give young trees a deep soak','tree',DRY(.5,5,70,{rest:7})],
  ['seed','Spread grass seed','sprout',E_('rain','b',.1,{vx:.75,mo:'grow',rest:30})],
  ['feed','Fertilize the lawn','leaf',E_('rain','b',.1,{vx:.5,mo:'grow',rest:42})],
  ['weeds','Pull weeds while the soil is soft','pot',E_('rain','a',.25,{mo:'grow',rest:5})],
  ['spray','Spray the weeds','drop',GO({f:[60,85],w:[0,8],p:20,da:24,r:2,mo:'grow',rest:14})],
  ['trim','Trim the hedges','leaf',GO({f:[45,85],w:[0,15],p:20,db:12,da:24,r:2,mo:'grow',rest:30})],
  ['plant','Plant before a gentle rain','flower',GO({f:[50,80],w:[0,15],p:25,soon:2,r:2,mo:'grow',rest:7})],
  ['cover','Cover the plants before frost','flower',E_('cold','b',35,{mo:[4,10]})],
  ['potted','Bring the potted plants in','pot',E_('cold','b',45,{mo:[9,11],rest:3})],
  ['leaves','Rake the leaves while they’re dry','rake',GO({f:[35,75],w:[0,12],p:20,db:24,r:2,mo:[10,12],rest:7})],
  ['sticks','Pick up fallen branches','tree',E_('wind','a',40)]]],
 ['House',[
  ['gutters','Clean the gutters before rain','ladder',GO({f:[38,85],w:[0,12],p:20,db:24,soon:5,r:2,rest:90})],
  ['laundry','Hang laundry outside','shirt',GO({f:[50,100],w:[3,18],p:10,dew:65,r:4,rest:2})],
  ['glass','Wash the windows','window',GO({f:[45,80],w:[0,12],p:15,sky:[40,100],da:24,r:2,rest:60})],
  ['stain','Stain the deck','paint',GO({f:[50,85],w:[0,12],p:15,dew:65,db:48,da:48,r:4,mo:[4,10],rest:180})],
  ['seal','Seal the driveway','paint',GO({f:[55,90],w:[0,15],p:15,db:24,da:48,r:4,mo:[5,9],rest:300})],
  ['drains','Clear the drains and downspouts','rake',E_('rain','b',.75,{rest:7})],
  ['sump','Check the sump pump','drop',E_('rain','b',1.5,{rest:7})],
  ['hoses','Unhook and drain the hoses','tap',E_('cold','b',28,{mo:[9,12],rest:120})],
  ['power','Charge phones for a power cut','bolt',E_('wind','b',50)]]],
 ['Car',[
  ['car','Wash the car','car',GO({f:[45,95],w:[0,15],p:20,da:48,r:2,rest:7})],
  ['roadsalt','Rinse the road salt off the car','car',GO({f:[36,60],w:[0,20],p:20,da:24,r:2,mo:[12,3],rest:10})],
  ['garage','Put the car under cover','car',E_('storm','b')],
  ['street','Move the car for the plows','car',E_('snow','b',3)],
  ['heater','Plug in the engine heater','therm',E_('cold','b',0)]]],
 ['Snow and cold',[
  ['roof','Rake snow off the roof','house',E_('snow','a',8)],
  ['wood','Bring in firewood','flame',E_('snow','b',3)],
  ['vents','Clear the furnace vent','flake',E_('snow','a',6)],
  ['hydrant','Dig out the mailbox','package',E_('snow','a',4)]]],
 ['Pets and people',[
  ['dogheat','Walk the dog before the heat','dog',E_('hot','b',85)],
  ['dogcold','Keep the dog’s walks short','dog',E_('cold','d',15)],
  ['petsin','Bring the pets inside','dog',E_('cold','b',25)],
  ['feeder','Fill the bird feeder','bird',E_('snow','b',2,{rest:2})],
  ['snowpants','Find the boots and snow pants','baby',E_('snow','b',1,{rest:3})],
  ['neighbor','Check on a neighbor','heart',E_('hot','d',98)],
  ['pool','Fill the kiddie pool','drop',GO({f:[82,105],w:[0,12],p:20,r:3})]]],
 ['Trash and patio',[
  ['bins','Tie the bin lids down','bin',E_('wind','b',30)],
  ['umbrella','Close the patio umbrella','shade',E_('storm','b')],
  ['cushions','Bring the cushions in','table',E_('rain','b',.1)],
  ['grillclean','Clean the grill','grill',GO({f:[50,90],w:[0,15],p:20,r:2,rest:45})]]]];
const LIBA=[
 ['Games and wheels',[
  ['golf','Golf','golf',{f:[55,88],w:[0,15],g:25,p:20,r:3}],
  ['tennis','Tennis or pickleball','racket',{f:[50,85],w:[0,10],g:16,p:15,db:4,r:2}],
  ['ballgame','Ball game','ball',{f:[50,88],w:[0,18],p:25,db:3,r:2}],
  ['mtb','Mountain biking on dry trails','bike',{f:[45,85],w:[0,20],p:20,db:24,r:2}],
  ['motor','Motorcycle ride','bike',{f:[58,88],w:[0,18],g:28,p:10,db:3,da:2,r:3}],
  ['topdown','Drive with the top down','car',{f:[62,84],w:[0,20],p:5,r:1}]]],
 ['Trails and wildlife',[
  ['climb','Rock climbing on dry rock','peak',{f:[45,75],w:[0,18],p:15,db:24,r:3}],
  ['birds','Bird watching','bird',{f:[25,80],w:[0,10],p:20,lit:'gold',r:1}],
  ['dogrun','Long dog walk','dog',{f:[25,75],w:[0,20],p:25,dew:65,r:1}],
  ['kids','Playground with the kids','baby',{f:[45,85],w:[0,18],p:20,db:3,r:1}],
  ['horse','Horseback riding','tree',{f:[35,82],w:[0,18],g:25,p:20,db:12,r:2}]]],
 ['Food and fire',[
  ['picnic','Picnic','table',{f:[62,84],w:[0,12],p:15,db:6,r:2}],
  ['cookout','Grilling','grill',{f:[40,95],w:[0,15],g:25,p:20,lit:'any',r:1}],
  ['patio','Eating outside','table',{f:[65,85],w:[0,10],p:15,dew:68,r:2}],
  ['fire','Fire pit','flame',{f:[35,72],w:[0,8],g:14,p:10,lit:'night',r:2}],
  ['movie','Outdoor movie','star',{f:[58,80],w:[0,8],p:10,dew:66,lit:'night',r:2}]]],
 ['Sky and wind',[
  ['sunset','Watching the sunset','sunrise',{f:[30,90],w:[0,20],p:20,sky:[15,65],lit:'gold',r:1}],
  ['kite','Flying a kite','kite',{f:[45,88],w:[9,20],g:28,p:15,r:2}],
  ['drone','Flying a drone','wind',{f:[35,95],w:[0,12],g:18,p:10,r:1}],
  ['moonwalk','Walk in the dark','star',{f:[35,80],w:[0,12],p:15,sky:[0,40],lit:'night',r:1}]]],
 ['Water',[
  ['fish','Fishing','fish',{f:[45,85],w:[0,12],p:35,sea:true,r:2}],
  ['kayak','Kayaking or paddleboarding','kayak',{f:[65,95],w:[0,9],g:14,p:15,sea:true,r:2}],
  ['beach','Beach day','sun',{f:[80,100],w:[0,14],p:15,sky:[0,45],sea:true,r:3}]]],
 ['Snow',[
  ['sled','Sledding','sled',{f:[8,34],w:[0,15],p:30,snow:3,melt:50,back:3,r:2}],
  ['shoe','Snowshoeing','hike',{f:[5,38],w:[0,18],p:30,snow:6,melt:60,back:5,r:2}],
  ['snowman','Building a snowman','flake',{f:[28,40],w:[0,15],p:30,snow:3,melt:60,back:2,r:1}]]]];
const LIBK=new Set([...LIBJ.flatMap(g=>g[1].map(x=>'j.'+x[0])),...LIBA.flatMap(g=>g[1].map(x=>'a.'+x[0]))]);
const libItem=(job,k)=>{const x=(job?LIBJ:LIBA).flatMap(g=>g[1]).find(x=>x[0]==k);return x?cleanItem({l:x[0],n:x[1],ic:x[2],...x[3]},job):null};
// ---- a person's own items join the ones that came with the app, so every screen treats them alike ----
const ACT0=ACT.length,JOBS0=JOBS.length;
function setOwn(o){
  o=o&&typeof o=='object'?o:{};const list=(a,job)=>{const seen=new Set();return (Array.isArray(a)?a:[]).slice(0,MAXOWN).map(x=>{const c=cleanItem(x,job),k=x&&typeof x.k=='string'&&/^u[a-z0-9]{1,16}$/.test(x.k)?x.k:'';return c&&k&&!seen.has(k)&&seen.add(k)?{k,...c}:null}).filter(Boolean)},r={act:list(o.act),job:list(o.job,1)};
  ACT.splice(ACT0,ACT.length,...r.act.map(actOf));JOBS.splice(JOBS0,JOBS.length,...r.job.map(j=>({...j,i:ICO[j.ic],own:1})));return r}
const actOf=x=>({...x,s:x.n,i:ICO[x.ic],own:1,...(x.sea?{no:WATER}:{})});
// what someone gets when they duplicate one: the same limits it has now. The seven jobs that came with the app become the nearest rule a person can change
function copyOf(job,k,so){
  if(!job){const a=rules(so.act,k);return cleanItem({...a,n:'Copy of '+a.n,ic:a.own?a.ic:k,lit:a.lit||'day',sea:a.no==WATER,l:null},0)}
  const j=JOBS.find(x=>x.k==k),L=f=>jobLim(so.job,f);if(j.own)return cleanItem({...j,n:'Copy of '+j.n,l:null},1);
  const R={salt:E_('snow','b',L('snow')),shovel:E_('snow','a',L('snow')),tap:E_('cold','d',L('cold'),{rest:2}),wind:E_('wind','b',L('gust')),water:E_('rain','s',L('rain'),{hrs:48,mo:'grow'}),
   mow:GO({f:[45,95],w:[0,25],p:25,db:8,soon:4,r:2,mo:'grow',rest:4}),paint:GO({f:[50,90],w:[0,15],p:25,db:48,da:24,r:4,mo:'grow',rest:13}),
   fresh:GO({f:[L('wlo'),L('whi')],w:[0,15],p:20,dew:60,air:60,lit:'any',r:3}),shut:E_('hot','d',L('sunhot')),sunin:GO({f:[-40,45],p:100,sky:[0,40],r:3}),leak:GO({f:[-40,32],w:[15,60],p:100,r:3,rest:30})};
  return cleanItem({n:'Copy of '+j.n,ic:k,...R[k]},1)}
// ---- a rule in one line, always written from the rule itself, so it stays true after a change ----
const inOf=v=>v==1?'1 inch':v+' inches',hrsOf=n=>n%24?`${n} hour${n==1?'':'s'}`:`${n/24} day${n==24?'':'s'}`,degR=([a,b])=>a<=-40&&b>=120?'':a<=-40?`up to ${dgs(b)}`:b>=120?`${dgs(a)} or warmer`:`${dg(a)} to ${dgs(b)}`,andL=(L,w='and')=>L.length<3?L.join(` ${w} `):L.slice(0,-1).join(', ')+` ${w} `+L[L.length-1];
const moSay=m=>m=='grow'?'in the growing season':m?m[0]==m[1]?'in '+MON[m[0]-1]:`${MON[m[0]-1]} to ${MON[m[1]-1]}`:'';
const icy=x=>x.at=='a'?'':', or ice';
 // ice needs salt before it, but leaves nothing to clear
const evWhat=x=>({rain:()=>x.vx?`${x.v} to ${inOf(x.vx)} of rain`:`${inOf(x.v)} of rain or more`,snow:()=>x.vx?`${x.v} to ${inOf(x.vx)} of snow${icy(x)}`:`${inOf(x.v)} of snow or more${icy(x)}`,wind:()=>`gusts of ${x.v} mph or more`,cold:()=>`${dgs(x.v)} or colder`,hot:()=>`${dgs(x.v)} or hotter`,storm:()=>'thunderstorms'})[x.e]();
function goodSay(x){ // what sets a rule apart comes first
  const L=[];if(x.lit=='gold')L.push('near sunrise or sunset');if(x.lit=='night')L.push('after dark');if(x.snow!=null)L.push(`${inOf(x.snow)} of snow on the ground`);if(x.db&&x.da)L.push(`dry for ${hrsOf(x.db)} before and ${hrsOf(x.da)} after`);else if(x.db)L.push(`dry for ${hrsOf(x.db)} before`);else if(x.da)L.push(`dry for ${hrsOf(x.da)} after`);if(x.soon)L.push(`rain coming within ${hrsOf(x.soon*24)}`);
  L.push(degR(x.f));if(x.w[0]>0)L.push(`wind ${x.w[0]} to ${x.w[1]} mph`);else if(x.w[1]<60)L.push(`wind up to ${x.w[1]} mph`);if(x.g!=null)L.push(`gusts up to ${x.g}`);if(x.p<100)L.push(`rain chance up to ${x.p}%`);if(x.dew!=null)L.push(`dew point up to ${dgs(x.dew)}`);if(x.sky)L.push(x.sky[0]<=0?`cloud up to ${x.sky[1]}%`:x.sky[1]>=100?`at least ${x.sky[0]}% cloud`:`${x.sky[0]} to ${x.sky[1]}% cloud`);
  if(x.moon!=null)L.push('little moonlight');if(x.air!=null)L.push('clean air');if(x.mo)L.push(moSay(x.mo));return L.filter(Boolean).join(', ')||'Any weather'}
const evSay=x=>{const w=evWhat(x);return ({b:x.e=='cold'||x.e=='hot'?'Before it’s '+w:'Before '+w,d:x.e=='cold'||x.e=='hot'?'When it’s '+w:'During '+w,a:'After '+w,s:`Hold off until ${x.hrs?hrsOf(x.hrs)+' after ':'the end of '}${w}`})[x.at]+(x.mo?', '+moSay(x.mo):'')};
const drySay=x=>`Under ${inOf(x.v)} of rain in the next ${x.days==1?'day':x.days+' days'}${x.hi!=null?`, and highs of ${dgs(x.hi)} or more`:''}${x.mo?', '+moSay(x.mo):''}`;
const ruleSay=(x,job)=>Cap(!job||x.ty=='good'?goodSay(x):x.ty=='ev'?evSay(x):drySay(x));
// the seven that came with the app, said the same way with their limits as they are now
const jobSay=(k,o)=>{const L=f=>jobLim(o,f);return ({salt:()=>`Before ${inOf(L('snow'))} of snow or more, or freezing rain`,shovel:()=>`After ${inOf(L('snow'))} of snow or more, by the next morning`,tap:()=>`When it’s ${dgs(L('cold'))} or colder`,mow:()=>'Dry grass, before the next rain, in the growing season',water:()=>`Hold off until 2 days after ${inOf(L('rain'))} of rain or more`,wind:()=>`Before gusts of ${L('gust')} mph or more`,paint:()=>`${dg(50)} to ${dgs(90)}, light wind, dry for 2 days before and 1 day after`,fresh:()=>`${dg(L('wlo'))} to ${dgs(L('whi'))}, dry, calm and clean air, or 10 minutes at the mildest hour`,shut:()=>`Sunny days of ${dgs(L('sunhot'))} or more`,sunin:()=>`Sunny days of ${dgs(45)} or colder`,leak:()=>`Wind of 15 mph or more at ${dgs(32)} or colder`})[k]()};
// ---- when a job of someone's own shows ----
const inMo=(M,mo,d)=>{if(!mo)return true;if(mo=='grow')return growing(M);const m=+d.slice(5,7);return mo[0]<=mo[1]?m>=mo[0]&&m<=mo[1]:m>=mo[0]||m<=mo[1]};
// stretches of hours that pass a test, with breaks of up to 'gap' hours between them
function runsOf(H,test,gap){const R=[];H.forEach((x,i)=>{if(!test(x))return;const l=R[R.length-1];if(l&&i-l.e<=gap)l.e=i+1;else R.push({a:i,e:i+1})});return R}
function evRuns(M,x){
  const H=M.src.hours,hs=r=>H.slice(r.a,r.e),sum=(r,k)=>hs(r).reduce((s,y)=>s+(y[k]||0),0),most=v=>!x.vx||v<=x.vx,ice=y=>x.at!='a'&&y.kind=='freezing rain'&&y.pop>=50;
  if(x.e=='rain')return runsOf(H,y=>y.rain>=.008,6).map(r=>({...r,v:sum(r,'rain')})).filter(r=>+r.v.toFixed(2)>=x.v&&most(r.v));
  if(x.e=='snow')return runsOf(H,y=>y.snow>=.02||ice(y),6).map(r=>({...r,v:sum(r,'snow'),ice:hs(r).some(ice)})).filter(r=>r.ice||+r.v.toFixed(2)>=x.v&&most(r.v));
  if(x.e=='wind')return runsOf(H,y=>(y.gust??y.wind)>=x.v,6).map(r=>({...r,v:max(hs(r).map(y=>y.gust??y.wind))}));
  if(x.e=='storm')return runsOf(H,y=>y.kind=='storms'&&y.pop>=30,6).map(r=>({...r,v:max(hs(r).map(y=>y.pop))}));
  return runsOf(H,y=>x.e=='cold'?y.t<=x.v:y.t>=x.v,3).map(r=>({...r,v:(x.e=='cold'?min:max)(hs(r).map(y=>y.t))}))}
function ownJob(M,x){
  const H=M.src.hours,i0=H.length-M.H.length,H1=36e5,tm=nextDate(M.nd),W=d=>dayWord(M,d),hh=i=>H[Math.min(i,H.length-1)],end=i=>i<H.length?H[i].ms:H[H.length-1].ms+H1,at=y=>`${hr(y.h)} ${W(y.d)}`,now=H[i0].ms;
  if(x.ty=='ev'){
    const say=r=>({rain:()=>`About ${winch(r.v)} ${winch(r.v)=='1'?'inch':'inches'} of rain ${r.a<=i0?(r.e>i0?'now':'has fallen'):onDay(M,H[r.a].d)}.`,snow:()=>r.ice&&r.v<.1?`Ice ${r.a<=i0?'now':onDay(M,H[r.a].d)}.`:`About ${inch(r.v)} ${inch(r.v)=='1'?'inch':'inches'} of snow${r.ice?' and ice':''}${r.e<=i0?', which has ended':r.e<H.length?`, ending around ${at(hh(r.e))}`:''}.`,wind:()=>`Gusts up to ${r.v} mph.`,storm:()=>`Thunderstorms, ${r.v}% around ${at(H.slice(r.a,r.e).reduce((a,y)=>y.pop>a.pop?y:a))}.`,cold:()=>`Down to ${dgs(r.v)}.`,hot:()=>`Up to ${dgs(r.v)}.`})[x.e]();
    const R=evRuns(M,x).filter(r=>inMo(M,x.mo,H[r.a].d)),far=x.at=='b'?96:120,rest=12+(x.rest||0)*24,mk=(r,by,due,to=end(r.e))=>({by,y:say(r),from:H[r.a].ms,to,due,rest});
    if(x.at=='b'){const r=R.find(r=>r.a>i0&&r.a<i0+far);if(!r)return null;const y=H[r.a],q=nightOfDay(y);
      // frost in the small hours is a job for the evening before
      return mk(r,x.e=='cold'&&y.h<11&&q>=M.nd&&(q>M.nd||M.nh<20)?`By ${q==M.nd?'this evening':q==tm?'tomorrow evening':nm(q)+' evening'}`:'Before '+at(y),y.ms)}
    if(x.at=='s'){const n=x.hrs*H1,r=R.find(r=>r.a<i0+84&&end(r.e)+n>now&&(r.e<H.length||r.a>i0));if(!r)return null;const t=end(r.e)+n,z=zoned(M.src.tz)(t);return {...mk(r,'Until '+(z.d==M.nd?hr(z.h)+' today':W(z.d)),now,t),rest:x.rest?x.rest*24:0}}
    if(x.at=='a'){const r=R.find(r=>r.e>i0-24&&r.a<i0+72&&r.e<H.length);return r?mk(r,r.e<=i0?'Now':'After '+at(H[r.e]),Math.max(end(r.e),now)):null}
    const r=R.find(r=>r.e>i0&&r.a<i0+far);if(!r)return null;const a=H[Math.max(r.a,i0)],z=hh(r.e),q=nightOfDay(a),nite=(a.h>=17||a.h<10)&&x.e=='cold';
    return mk(r,r.a<=i0?(r.e<H.length&&r.e-i0<30?'Now, until '+(z.d==M.nd?hr(z.h):at(z)):'Now'):nite?(q==M.nd?'Tonight':q<M.nd?'This morning':q==tm?'Tomorrow night':nm(q)+' night'):a.d==z.d||z.h==0?`${Cap(W(a.d))} ${span2({a:r.a,e:r.e,h:a.h})}`:`${Cap(W(a.d))} from ${hr(a.h)}`,a.ms)}
  if(x.ty=='dry'){
    if(!inMo(M,x.mo,M.nd))return null;const N=H.slice(i0,i0+x.days*24);if(N.length<x.days*24-6||N.some(y=>y.rain==null&&!(y.pop<=30)))return null;
    const was=H.slice(Math.max(0,i0-24),i0).reduce((s,y)=>s+(y.rain||0),0),v=N.reduce((s,y)=>s+(y.rain||0),0),hi=max(M.days.slice(0,x.days).filter(Boolean).map(d=>d.hi));if(was+v>=x.v||x.hi!=null&&hi<x.hi)return null;
    const to=N[N.length-1].d;return {by:'Today',y:`${v<.01?'No':'Only '+winch(v)+' inches of'} rain through ${W(to)=='today'?'tonight':W(to)}, with highs up to ${dgs(hi)}.`,from:now,to:now,due:now+12*H1,rest:(x.rest||1)*24}}
  const R=goodRuns(M,x);if(!R.length)return null;const D=[...new Set(R.map(r=>r.d))],b=runOn(R,D[0]),one=`${Cap(W(D[0]))} ${spanN(b)}`;
  return {by:D.length==1?one:D.length<4?Cap(andL(D.map(W),'or')):`${Cap(W(D[0]))}, or ${D.length-1} other days`,y:`${D.length==1?'':one+', '}${degs(M,b)}.${x.da>=12?` Dry for ${hrsOf(x.da)} after.`:x.db>=12?` Dry for ${hrsOf(x.db)} before.`:''}${x.soon?' Then rain.':''}`,from:now,to:now,due:M.H[b.a].ms,rest:(x.rest||1)*24}}
const goodRuns=(M,x)=>wins(M,{...x,lit:!x.lit||x.lit=='day'?'work':x.lit},100,M.H.length).filter(r=>inMo(M,x.mo,r.d));
// ---- what a rule would do in the forecast on screen, and when it does nothing, what is in the way ----
function weekSay(M,x,job,air=100){
  if(!M)return '';M.has=M.has||{};const W=d=>dayWord(M,d),off=x.mo&&!inMo(M,x.mo,M.nd)?x.mo=='grow'?'It waits for mild days with no frost.':`It shows only ${/^in/.test(moSay(x.mo))?moSay(x.mo):'from '+moSay(x.mo)}.`:'';
  if(job&&x.ty!='good'){const r=ownJob(M,x);return r?`<b>This week:</b> it shows as “${r.by}”. ${r.y}`:`<b>This week:</b> it wouldn’t show. ${off||(x.ty=='dry'?'It isn’t dry or warm enough for this.':'Nothing like that is in the forecast.')}`}
  const run=y=>job?goodRuns(M,y):wins(M,y,air,M.H.length),days=R=>[...new Set(R.map(r=>r.d))],D=days(run(x));if(D.length)return `<b>This week:</b> good ${andL(D.map(W))}.`;if(off)return `<b>This week:</b> it wouldn’t show. ${off}`;
  if(x.snow!=null&&!M.gnd)return '<b>This week:</b> can’t tell yet. It needs the snow on the ground, which loads once this is on your list.';
  // the first limit that, on its own, keeps it from showing
  const free={f:WIDE.f,w:WIDE.w,p:100,g:null,dew:null,sky:null,moon:null,air:null,snow:null,db:0,da:0,soon:0,r:1,lit:'any'},why={f:'the temperature range',w:'the wind range',p:'the chance of rain',g:'the gust limit',dew:'the dew point',sky:'the cloud range',moon:'the moonlight',air:'the air quality',snow:'the snow on the ground',db:'the dry time before it',da:'the dry time after it',soon:'the rain that has to follow',r:'the number of hours in a row',lit:'the time of day'},L=Object.keys(free).filter(k=>x[k]!=null&&run({...x,[k]:free[k]}).length);
  return `<b>This week:</b> it wouldn’t show. ${L.length?`What’s in the way is ${andL(L.slice(0,2).map(k=>why[k]),'or')}.`:'More than one limit is in the way.'}`}
// ---- sharing: the items themselves, packed into a link or a code. No places, and nothing kept anywhere else ----
const packOwn=L=>{const b=new TextEncoder().encode(JSON.stringify(L.map(([t,x])=>{const {k,...y}=x;return [t,y]})));let s='';b.forEach(c=>s+=String.fromCharCode(c));return 'W1'+btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
function unpackOwn(t){ // takes a whole link or just its code. Gives null for anything that isn't one
  t=String(t).slice(0,60000);const m=/(?:#add=|^\s*)(W1[A-Za-z0-9_-]+)\s*$/.exec(t.replace(/\s+/g,''));if(!m)return null;
  try{const s=atob(m[1].slice(2).replace(/-/g,'+').replace(/_/g,'/')),a=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(s,c=>c.charCodeAt(0))));if(!Array.isArray(a))return null;
    const L=a.slice(0,2*MAXOWN).map(e=>{if(!Array.isArray(e))return null;const t=e[0]==='job'?'job':e[0]==='act'?'act':'',x=t&&cleanItem(e[1],t=='job');return x&&[t,x]}).filter(Boolean);return L.length?L:null}catch{return null}}
const sameItem=(a,b)=>{const f=x=>{const {k,l,...y}=x;return JSON.stringify(Object.entries(y).sort())};return f(a)==f(b)};
