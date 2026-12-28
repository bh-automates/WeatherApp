// ---- the app ----
const SNAP=window.SNAP||null,KEY='bh-weather-v1';
const store={get(){try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return {}}},set(v){try{localStorage.setItem(KEY,JSON.stringify(v))}catch{}}};
const saved=store.get(),OWN=setOwn(saved.own),S={own:OWN,places:Array.isArray(saved.places)&&saved.places.length?saved.places:[],at:saved.at||0,tab:0,sel:null,busy:false,err:false,data:cleanData(saved.data),grid:saved.grid&&typeof saved.grid=='object'?saved.grid:{},full:saved.full!==false,xl:saved.xl,face:[0,45,90,135,180,225,270,315].includes(saved.face)?saved.face:0,cl:saved.cl!==false,al:saved.al||{},frame:0,moon:0,dark:0,
  look:['light','dark'].includes(saved.look)?saved.look:'auto',amt:{rain:!saved.amt||saved.amt.rain!==false,snow:!saved.amt||saved.amt.snow!==false},bands:cleanBands(saved.bands),wb:cleanStarts(saved.wb,99),sb:cleanStarts(saved.sb,100),home:saved.home===true,first:saved.first===true,ed:saved.ed!==false,c:saved.c===true,act:cleanAct(saved.act),shut:Array.isArray(saved.shut)?['best','jobs','uvd','baro','norm','nums','good','orbit','phases','weeks','look',...GRP.map(g=>g[0]),...SKYK].filter(k=>saved.shut.includes(k)||k=='nums'&&!(saved.fk>1)||!(saved.fk>2)&&GSHUT.includes(k)||!(saved.fk>3)&&SKYK.includes(k)):(saved.icons===false?['good']:[]).concat('nums',GSHUT,SKYK),act7:saved.act7!==false,job:cleanJob(saved.job),done:saved.done&&typeof saved.done=='object'?saved.done:{},undo:null,air:saved.air||{},gnd:saved.gnd||{},obs:saved.obs||{},past:saved.past||{},met:saved.met||{},stn:saved.stn||{},norm:saved.norm||{},spc:saved.spc||{},warn:{ice:!saved.warn||saved.warn.ice!==false,air:!saved.warn||saved.warn.air!==false},rv:'radar',wide:false,wday:0,wl:'fronts'};
S.off=known(saved.off);
S.myOff=known(saved.myOff);
if(Array.isArray(saved.ord)){const mv=(old,now)=>{const L=saved.ord.filter(x=>old.includes(x)),i=saved.ord.indexOf(L[0]);if(L.join()==old.filter(x=>L.includes(x)).join()&&saved.ord.slice(i,i+L.length).join()==L.join())saved.ord=[...saved.ord.slice(0,i),...now.filter(x=>L.includes(x)),...saved.ord.slice(i+L.length)]}; // parts left in their old order move to the new one
  if(!(saved.fk>2))mv(['air','uv','amt','pop','temp','wind','press'],CHARTS);if(!(saved.fk>3))mv(['moon','orbit','clouds','cal','sky'],['clouds','moon','orbit','cal','sky'])}
S.ord=Array.isArray(saved.ord)?[...new Set(saved.ord.filter(x=>ALL.includes(x)))]:[];
ALL.forEach((x,i)=>{if(!S.ord.includes(x))S.ord.splice(i?S.ord.indexOf(ALL[i-1])+1:0,0,x)});
 // a part that is new since you last looked goes after the one it follows here
S.noTab=Array.isArray(saved.noTab)?[0,1,2,3,4,5].filter(i=>saved.noTab.includes(i)):[];
if(S.noTab.length>5)S.noTab=[];
if(S.bands)TEMP=S.bands;
if(S.wb)WINDB=S.wb;
if(S.sb)SKYB=S.sb;
CELS=S.c;
SHUT=S.shut;
if(S.at>=S.places.length)S.at=0;
const here=()=>S.places[S.at],id=p=>p.lat+','+p.lon,save=()=>store.set({places:S.places,at:S.at,data:S.data,full:S.full,xl:S.xl,face:S.face,cl:S.cl,al:S.al,look:S.look,amt:S.amt,bands:S.bands,wb:S.wb,sb:S.sb,home:S.home,first:S.first,ed:S.ed,c:S.c,off:S.off,myOff:S.myOff,ord:S.ord,noTab:S.noTab,act:S.act,shut:S.shut,act7:S.act7,own:S.own,job:S.job,done:S.done,air:S.air,gnd:S.gnd,obs:S.obs,past:S.past,met:S.met,stn:S.stn,norm:S.norm,spc:S.spc,grid:S.grid,warn:S.warn,fk:4});
const nowMs=()=>SNAP?SNAP.now:Date.now();
const LATE=6e3;
 // after this long without an answer, the page says it is still waiting
async function refresh(){
  if(S.busy||SNAP||!here())return;S.busy=true;S.late=false;const p=here(),slow=setTimeout(()=>{S.late=true;draw()},LATE);draw();
  if(p.me)await follow(p);
  checkAlerts();checkSides();if(wantsRadar())loadRadar();
  try{S.data[id(p)]=await load(p);S.err=false;fail.n=0;if(!p.name)p.name=S.data[id(p)].city;const ids=S.places.map(id);for(const k in S.data)if(!ids.includes(k))delete S.data[k];for(const k in S.al)if(!ids.includes(k))delete S.al[k];for(const o of [S.air,S.gnd,S.obs,S.past,S.met,S.stn,S.norm,S.spc,S.grid])for(const k in o)if(!ids.includes(k))delete o[k];save();checkSides()}catch(e){S.err=e&&e.stop?'far':true;fail.n=fail.k==id(p)?fail.n+1:1;fail.k=id(p);fail.at=nowMs();console.warn("forecast:",e&&e.message)}
  clearTimeout(slow);S.busy=S.late=false;draw();if(p!==here())refresh();
}
// ---- warnings are asked for on their own, every few minutes, so a failed forecast can't hide them ----
let asking='',alLate='';
// ---- air quality and snow on the ground, each asked for on its own: the air every hour, the snow every six and only when it could matter for skiing ----
const asked={};
async function side(o,p,age,f){const k=id(p),n=(o==S.air?'a':o==S.gnd?'g':o==S.met?'m':o==S.stn?'s':o==S.norm?'n':o==S.spc?'c':o==S.past?'p':'o')+k,c=o[k];if(asked[n]||c&&nowMs()-Math.max(c.at||0,c.err||0)<(c.err>(c.at||0)?5*6e4:age))return;asked[n]=1;
  try{o[k]={...await f(p,nowMs()),at:nowMs()}}catch(e){o[k]={...c,err:nowMs()};console.warn('extra data:',e&&e.message)}
  delete asked[n];if(S.places.some(x=>id(x)==k))save();else delete o[k];draw();const e=document.getElementById('sn');if(e&&M)e.textContent=snowSay(M.gnd,nowMs(),rules(S.act,'ski').back)}
const skiable=p=>{const d=S.data[id(p)];return actsOn(S.act).some(a=>a.snow!=null)&&!!d&&d.hours.some(x=>x.t<=45)};
// a thaw and a freeze close together: worth knowing whether there is snow on the ground
const thaws=p=>{const d=M&&M.src.lat==p.lat&&M.src.lon==p.lon?M.src:S.data[id(p)],t=d?d.hours.filter(x=>x.ms>nowMs()-9*36e5&&x.ms<nowMs()+ICEH*36e5).map(x=>x.t):[];return S.warn.ice&&min(t)<=32&&max(t)>=35};
const uses=(...K)=>K.some(k=>on(k)||onMy(k));
 // is any of these parts switched on somewhere
function checkSides(){const p=here();if(!p||SNAP)return;const k0=id(p),D0=S.data[k0];
  if(uses('baro','press','nums','clouds')){side(S.met,p,36e5,metFor);side(S.stn,p,15*6e4,stnFor)}
  if(D0&&uses('norm')){const v=(S.norm[k0]||{}).v;side(S.norm,p,v&&v.d==zoned(D0.tz)(nowMs()).d?864e5:0,normFor)}
  if(uses('nums')&&covers(p))side(S.spc,p,36e5,spcFor);
  side(S.air,p,36e5,airFor);if(S.data[id(p)]){side(S.obs,p,4.5*6e4,obsFor);if(((S.obs[k0]||{}).L||[]).length)side(S.past,p,(S.past[k0]||{}).d==zoned(D0.tz)(nowMs()).d?20*6e4:0,pastFor)}if(skiable(p)||thaws(p))side(S.gnd,p,6*36e5,snowFor)}
const pastNow=()=>SNAP?null:S.past[id(here())];
const airNow=()=>{const a=S.air[id(here())];return a&&a.v&&nowMs()-a.at<24*36e5?a:null},gndNow=()=>{const g=S.gnd[id(here())];return g&&(g.v||g.s)&&nowMs()-g.at<36*36e5?g:null};
const alerts=()=>{const a=here()&&S.al[id(here())],L=a?a.L.filter(x=>!x.off||x.off>nowMs()):[],w=M&&S.warn.air&&!L.some(x=>/air quality|smoke/i.test(x.event))&&airAlert(M),z=M&&S.warn.ice&&!L.some(x=>/freezing (rain|drizzle)|ice storm/i.test(x.event))&&iceAlert(M);return L.concat(z||[],w||[])},alOld=()=>{const a=S.al[id(here())];return !a||!(nowMs()-a.at<=15*6e4)},unsure=()=>{const k=here()&&id(here());return !!k&&alOld()&&!!((S.al[k]||{}).err||alLate==k)};
// ---- radar: fetched only when its tab is open, and again every ten minutes while it is. On My page it counts as open ----
const RD={F:[],at:0,busy:false,err:false};
let play=0;
const on=k=>!S.off.includes(k),onMy=k=>!S.myOff.includes(k),wantsRadar=()=>S.tab==3||S.tab==MY&&onMy('radar');
async function loadRadar(force){
  loadMap(force);loadAirports(force);
  if(SNAP||RD.busy||!here()||!covers(here())||(!force&&nowMs()-RD.at<10*6e4))return;RD.busy=true;const ms=nowMs();
  try{const [run,seen]=await Promise.all([radarRun(),radarSeen()]);RD.F=radarFrames(run,ms,seen);RD.at=ms;RD.err=false}catch{RD.err=true}
  RD.busy=false;if(S.frame>=RD.F.length)S.frame=0;draw();
}
// the wider map: the fronts every half hour, and every airport's reading only while the map that shows them is open
const WM={now:null,days:[],st:null,at:0,sat:0,busy:false,sbusy:false,err:false,serr:false},wantsMap=()=>!SNAP&&here()&&covers(here())&&wantsRadar()&&(S.rv=='map'||S.wide);
async function loadMap(force){
  if(!wantsMap()||WM.busy||!force&&nowMs()-WM.at<30*6e4)return;WM.busy=true;const [a,...D]=await Promise.all([frontsNow(),frontsDay(0),frontsDay(1),frontsDay(2)].map(p=>p.catch(e=>{console.warn('map:',e&&e.message);return null})));
  if(a)WM.now=a;if(D.some(Boolean))WM.days=D.filter(Boolean);WM.err=!a;WM.at=nowMs()-(a?0:25*6e4);WM.busy=false;draw()}
async function loadAirports(force){
  if(!wantsMap()||S.rv!='map'||S.wday||S.wl=='clouds'||WM.sbusy||!force&&nowMs()-WM.sat<30*6e4)return;WM.sbusy=true;
  try{WM.st=await airports();WM.serr=false;WM.sat=nowMs()}catch(e){WM.serr=true;WM.sat=nowMs()-25*6e4;console.warn('airports:',e&&e.message)}WM.sbusy=false;draw()}
const frontsOk=()=>WM.now&&nowMs()-WM.now.ms<10*36e5?WM.now:null;
const halt=()=>{clearInterval(play);play=0};
function frame(i){S.frame=i;const m=document.querySelector('.map'),f=RD.F[i];if(!m||!f)return;m.querySelectorAll('.fr').forEach((x,k)=>x.classList.toggle('on',k==i));m.querySelector('.tag').textContent=radarTag(f,M.src.tz);document.querySelector('.leg').outerHTML=legend(f);document.querySelectorAll('[data-frame]').forEach((b,k)=>b.classList.toggle('on',k==i));shown=view()}
let M=null;
// what the other services gave, as long as it is fresh enough to stand for now
function extras(p){
  const k=id(p),ms=nowMs(),ok=(o,h)=>{const a=o[k];return !SNAP&&a&&ms-(a.at||0)<h*36e5?a:null},s=ok(S.stn,2),c=ok(S.spc,6),a=airNow();
  M.ms=ms;M.met=ok(S.met,12);M.stn=s&&s.v&&ms-s.v.ms<3*36e5?s.v:null;M.norm=!SNAP&&S.norm[k]?S.norm[k].v:null;M.spc=c&&c.v;M.uv=a&&a.uv&&a.uv.length?{t:a.t,v:a.uv}:null;M.metErr=!M.met&&!!(S.met[k]||{}).err;M.stnErr=!M.stn&&!!(S.stn[k]||{}).err;
  M.smoke=((S.al[k]||{}).L||[]).some(x=>/air quality|smoke|dust|fire weather/i.test(x.event)&&(!x.off||x.off>ms))}
// ---- one of three arrangements, sized to fill the screen: upright phone, sideways (phone, tablet, small window) and wide computer ----
const shape=()=>innerWidth>=1250&&innerHeight>=560?'desk':innerWidth>=560&&innerWidth>innerHeight*1.2?'side':'phone';
const G={H:844,W:390};
function fit(){
  const w=innerWidth,h=innerHeight,L=shape(),lim=(x,a,b)=>Math.max(a,Math.min(b,x)),z=L=='desk'?lim(Math.min(w/1440,Math.max(h/898,.85)),.8,2):L=='side'?lim(Math.min(w/844,h/384),.75,1.6):1,R=document.documentElement,H=h/z,W=w/z;G.H=H;G.W=W;
  if(!R.style||!R.style.setProperty)return;
  for(const k of ['phone','side','desk'])R.classList.toggle(k,k==L);
  R.style.setProperty('--z',z.toFixed(3));R.style.setProperty('--H',H.toFixed(1)+'px');R.style.setProperty('--wh',Math.min((H-16)/1.02,W*.455).toFixed(1)+'px');
}
let shown='',tabNow=-1,io=null;
// on My page the radar pictures wait until you scroll near them
function feedSoon(el){const m=document.querySelector('.map');if(io){io.disconnect();io=null}if(!m)return;if(S.tab!=MY||!window.IntersectionObserver)return feed(el);io=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){io.disconnect();feed(el)}},{rootMargin:'500px'});io.observe(m)}
// ---- the page must never stay blank. If a forecast can't be drawn, it is dropped from this device and asked for again;
// if the new one can't be drawn either, the page says so. Places and settings are never touched ----
let mendAt=0;
const sorry=()=>{shown=null;document.getElementById('app').innerHTML='<main class="load"><div>This forecast can’t be shown right now. Your places and settings are safe.</div><button data-do="refresh">Try again</button></main>'};
function draw(){
  try{return draw0()}catch(e){console.warn('draw:',e&&e.message);const p=here(),k=p&&id(p);
    if(!k||SNAP||nowMs()-mendAt<10*6e4)return sorry();
    mendAt=nowMs();for(const o of [S.data,S.al,S.air,S.gnd,S.obs,S.past,S.met,S.stn,S.norm,S.spc,S.grid])delete o[k];save();shown=null;M=null;
    try{draw0()}catch{sorry()}if(!S.busy)refresh()}
}
function draw0(){
  fit();const was=PT,html=view();if(html===shown){tourFit();return}shown=html;
  const el=document.getElementById('app'),f=document.activeElement,on=f&&el.contains&&el.contains(f)&&f.closest&&f.closest('[data-do],[data-tab],[data-edit],[data-face],[data-dark],[data-moon],[data-frame],[data-play],[data-rv],[data-wide],[data-wday],[data-wl],[data-fold],[data-info],[data-job],.wheel'),key=on&&['face','dark','moon','frame','play','rv','wide','wday','wl','fold','info','job'].find(x=>on.dataset[x]!=null),k=on&&(key?`[data-${key}="${on.dataset[key]}"]`:on.dataset.do?`.${on.className.split(' ')[0]}[data-do="${on.dataset.do}"]`:on.dataset.tab?`[data-tab="${on.dataset.tab}"]`:'.wheel');
  const mn=tabNow==S.tab&&document.querySelector('main'),y=mn?mn.scrollTop:0;tabNow=S.tab;
  // My page is long and holds the radar, so only the parts that changed are drawn again
  if(mn&&was&&PT&&was.key===PT.key&&document.querySelector('.my')){let map=false;for(const i in PT.parts)if(PT.parts[i]!==was.parts[i]){document.querySelector(`[data-part="${i}"]`).innerHTML=PT.parts[i];map=map||i=='radar'}if(map)feedSoon(el)}
  else{el.innerHTML=html;if(y)document.querySelector('main').scrollTop=y;feedSoon(el)}
  tourFit();
  if(k){const n=document.querySelector(k);if(n)n.focus({preventScroll:true})}
}
// draws the open sheet again where it stands: same folds open, same place, same button in focus
function paint(msg){
  const q=dlg(),b=q.querySelector&&q.querySelector('.sheet'),y=b?b.scrollTop:0,open=b?[...q.querySelectorAll('details[open]')].map(x=>x.dataset.k):[],f=document.activeElement,ks=['do','own','sw','v','up','bs','b','bx','lims','jlim','st','sn','reset'].filter(k=>f&&q.contains(f)&&f.dataset&&f.dataset[k]!=null).map(k=>`[data-${k}="${f.dataset[k]}"]`).join('')+(f&&f.dataset&&f.dataset.by?`[data-by="${f.dataset.by}"]`:'')+(f&&f.dataset&&f.dataset.f?`[data-f="${f.dataset.f}"]`:'');
  q.setAttribute('aria-label',SH=='set'?'Settings':'Edit this page');q.innerHTML=SH=='set'?sheet(msg):editSheet(+SH.slice(5));
  open.forEach(k=>{const d=q.querySelector(`details[data-k="${k}"]`);if(d)d.open=true});q.querySelector('.sheet').scrollTop=y;if(ks){const n=q.querySelector(ks);if(n)n.focus({preventScroll:true})}
}
function flip(k){
  const [a,b]=k.split(':'),tog=(L,x)=>L.includes(x)?L.filter(y=>y!=x):L.concat(x);
  if(a=='rain'||a=='snow')S.amt={...S.amt,[a]:!S.amt[a]};
  else if(a=='c')CELS=S.c=!S.c;
  else if(a=='acts'){S.act={...S.act,show:!S.act.show};checkSides()}
  else if(a=='act'){S.act={...S.act,off:tog(S.act.off,b)};checkSides()}
  else if(a=='g7')S.act7=!S.act7;
  else if(a=='jobs')S.job={...S.job,show:!S.job.show};
  else if(a=='job')S.job={...S.job,off:tog(S.job.off,b)};
  else if(a=='w'){S.warn={...S.warn,[b]:!S.warn[b]};checkSides()}
  else if(a=='home')S.home=!S.home;
  else if(a=='first'){S.first=!S.first}
  else if(a=='ed')S.ed=!S.ed;
  else if(a=='at')S.off=tog(S.off,b);
  else if(a=='my')S.myOff=tog(S.myOff,b);
  else if(a=='tab'){const n=tog(S.noTab,+b);if(n.length>5){toast('Keep at least one tab');return}S.noTab=n;if(S.home&&n.includes(MY))S.home=false;if(n.includes(S.tab))go(tabs()[0])}
  save();draw();paint();if(wantsRadar())loadRadar();
}
// the button on a page opens only when it is held for 2 seconds, so a scroll or a stray tap never does. A keyboard or a screen reader presses it as usual
const HOLD=2000;
function openEdit(p){SH='edit:'+p;paint();if(!dlg().open)dlg().showModal();dlg().querySelector('.sheet').scrollTop=0}
function holds(){
  let t=0,at=null,done=false;const stop=()=>{clearTimeout(t);t=0;at=null;document.querySelectorAll('button.ed.go').forEach(x=>x.classList.remove('go'))};
  document.addEventListener('pointerdown',e=>{done=false;stop();const b=e.target.closest&&e.target.closest('button.ed');if(!b||e.button)return;at=[e.clientX,e.clientY];b.classList.add('go');t=setTimeout(()=>{stop();done=true;if(navigator.vibrate)try{navigator.vibrate(25)}catch{}openEdit(b.dataset.edit)},HOLD)});
  document.addEventListener('pointermove',e=>{if(at&&Math.hypot(e.clientX-at[0],e.clientY-at[1])>14)stop()});
  for(const k of ['pointerup','pointercancel','blur'])addEventListener(k,stop);
  document.addEventListener('contextmenu',e=>{if(e.target.closest&&e.target.closest('button.ed'))e.preventDefault()});
  document.addEventListener('click',e=>{if(done){done=false;e.stopPropagation();e.preventDefault()}},true); // letting go after a hold is not a tap on what just opened
}
const reorder=L=>{S.ord=L;save();draw();paint()};
// drag a part by its two lines: the row follows the finger past its neighbors, and the page follows when you let go
function drags(q){
  let row=null;
  q.addEventListener('pointerdown',e=>{const g=e.target.closest&&e.target.closest('.gr');if(!g||e.button)return;e.preventDefault();row=g.closest('.er');row.classList.add('mvg');try{g.setPointerCapture(e.pointerId)}catch{}});
  q.addEventListener('pointermove',e=>{if(!row)return;const box=q.querySelector('.sheet'),r=box.getBoundingClientRect();if(e.clientY<r.top+60)box.scrollTop-=9;else if(e.clientY>r.bottom-60)box.scrollTop+=9;
    for(const o of row.parentElement.children){if(o===row)continue;const b=o.getBoundingClientRect(),mid=b.top+b.height/2,after=row.compareDocumentPosition(o)&4;if(after&&e.clientY>mid)o.after(row);else if(!after&&e.clientY<mid){o.before(row);break}}});
  const end=()=>{if(!row)return;row.classList.remove('mvg');const L=[...row.parentElement.children].map(x=>x.dataset.id);row=null;reorder(L)};
  q.addEventListener('pointerup',end);q.addEventListener('pointercancel',end);
}
// ---- light or dark: as the device says, unless you picked one ----
function theme(){
  const t=document.documentElement.dataset.theme||new URLSearchParams(location.search).get('theme')||(S.look=='auto'?'':S.look);DARK=t?t=='dark':matchMedia('(prefers-color-scheme:dark)').matches;
  document.documentElement.classList.toggle('dark',DARK);document.querySelectorAll('meta[name=theme-color]').forEach(m=>{m.content=(t?DARK:/dark/.test(m.media||m.getAttribute('media')))?'#121417':'#ffffff'});
}
// ---- full screen: browsers only allow it from a tap, so the first tap after opening does it. iPhones allow it only from the home screen ----
const canFull=()=>!!document.fullscreenEnabled,isFull=()=>!!document.fullscreenElement,home=()=>navigator.standalone===true||matchMedia('(display-mode: fullscreen)').matches&&!isFull();
let armed=!SNAP&&S.full&&canFull()&&!home();
function goFull(on,say){armed=false;const no=()=>{if(say)toast('This browser didn’t allow full screen')};try{const p=on?document.documentElement.requestFullscreen({navigationUI:'hide'}):document.exitFullscreen();if(p&&p.catch)p.catch(no)}catch{no()}}
function add(p){const i=S.places.findIndex(x=>id(x)==id(p));if(i>=0)S.at=i;else{S.places=S.places.concat({zip:p.zip,name:p.name,lat:p.lat,lon:p.lon});S.at=S.places.length-1}S.sel=null;save();dlg().close();refresh()}
// ---- my location: asked for only when tapped. Rounded to about half a mile, kept on this device, and sent only to weather.gov. The radar asks for the pictures around it ----
const where=()=>new Promise((ok,no)=>navigator.geolocation?navigator.geolocation.getCurrentPosition(g=>ok({lat:+g.coords.latitude.toFixed(2),lon:+g.coords.longitude.toFixed(2)}),no,{timeout:15e3,maximumAge:6e5}):no({code:2}));
async function follow(p){ // on later visits it moves with you, but only if the browser won't have to ask again
  try{if((await navigator.permissions.query({name:'geolocation'})).state!='granted')return;const q=await where();if(q.lat!=p.lat||q.lon!=p.lon)Object.assign(p,q,{name:''})}catch{}
}
async function locate(m){
  if(SNAP){m.textContent='Your location works once the app has its own address.';return}m.textContent='Finding you…';
  try{const q={me:1,zip:'',name:'',...await where()},i=S.places.findIndex(x=>x.me);if(i>=0)S.places[i]=q;else S.places=S.places.concat(q);S.at=S.places.indexOf(q);S.sel=null;S.err=false;save();dlg().close();S.busy?draw():refresh()}
  catch(e){m.textContent=e&&e.code==1?'Your browser is blocking location for this page. Allow it in the browser’s site settings, or type a zip code.':'Your location didn’t come through. Try again, or type a zip code.'}
}
const rim=()=>{shown='';S.selMs=S.sel==null?0:M.n24[S.sel].ms;document.getElementById('wh').innerHTML=wheel(M,S.sel)};
const dlg=()=>document.getElementById('set');
const TOAST=4500;
// the heatmap boxes are small, so a tap anywhere on them takes the nearest one, and marks that part of that day on all four
let hOff;
const heatTap=(m,e)=>{const B=[...m.querySelectorAll('[data-hb]')],far=b=>{const r=b.getBoundingClientRect();return (r.x+r.width/2-e.clientX)**2+(r.y+r.height/2-e.clientY)**2},b=B.includes(e.target)?e.target:B.reduce((a,x)=>far(x)<far(a)?x:a);
  const un=()=>document.querySelectorAll('.hm .on').forEach(x=>x.classList.remove('on'));un();clearTimeout(hOff);B.forEach(x=>x.classList.toggle('on',x.dataset.hb==b.dataset.hb));toast(b.dataset.say);const o=document.querySelector('.toast'),y=m.getBoundingClientRect().top;if(o&&y>120)o.style.bottom=innerHeight-y+6+'px';hOff=setTimeout(un,TOAST)};
const toast=t=>{document.querySelectorAll('.toast').forEach(x=>x.remove());const d=document.createElement('div');d.className='toast';d.setAttribute('role','status');d.textContent=t;(dlg().open?dlg():document.body).append(d);setTimeout(()=>d.remove(),TOAST)};
// ---- share: one picture with the sentence, the wheel and the 5 days. It is made of the app's own parts on a phone's width, in the app's own styles, so whatever changes on the pages changes here too ----
function card(){
  const W=390,cls=document.documentElement.classList.contains('dark')?'phone dark':'phone',from=(M.obs?(M.obs.est?'Estimated from nearby stations now':'Measured now')+', then weather.gov’s forecast'+(M.src.adj?', adjusted to match':''):'Forecast from weather.gov');
  const d=document.createElement('div');d.className=cls;d.style.cssText=`width:${W}px;background:var(--bg);color:var(--ink);font:16px/1.35 Carlito,Calibri,sans-serif`;
  d.innerHTML=`<header style="position:static"><div class="pl"><b>${esc(here().name)}</b><span>${day(M.nd)}, ${clock(M.nh)}. ${from}</span></div></header>${alertBar(alerts(),nowMs(),M.src.tz).replace(/<em>.*?<\/em>/,'')}<div class="say"><span>${M.line}</span></div><main style="padding-bottom:18px">${wheel(M,null)}${five(M)}</main>`;
  const css=document.getElementById('css').textContent,box=document.createElement('div');box.style.cssText=`position:fixed;left:-9999px;top:0;width:${W}px`;document.body.append(box); // laid out once, apart from the page's own size and styles, to learn how tall it is
  const r=box.attachShadow({mode:'open'});r.innerHTML=`<style>${css}</style>`;r.append(d);const b=d.getBoundingClientRect(),h=Math.ceil(b.height/b.width*W)||900;box.remove();
  return {w:W,h,svg:`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${h}" viewBox="0 0 ${W} ${h}"><style>${css}</style><foreignObject width="100%" height="100%">${new XMLSerializer().serializeToString(d)}</foreignObject></svg>`};
}
async function share(){
  if(!M)return;if(SNAP){toast('Sharing works once the app has its own address');return}
  try{const c=card(),img=new Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(c.svg)});
    const k=document.createElement('canvas');k.width=c.w*4;k.height=c.h*4;const x=k.getContext('2d');x.scale(4,4);x.drawImage(img,0,0,c.w,c.h);
    const blob=await new Promise(r=>k.toBlob(r,'image/png')),f=new File([blob],'weather.png',{type:'image/png'});
    if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f],title:'Weather for '+here().name});
    else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='weather.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5e3);toast('Picture saved to your downloads')}
  }catch(e){if(e&&e.name=='AbortError')return;toast('That picture didn’t work. Try once more.')}
}
// ---- tabs: tap one, or swipe sideways. A swipe has to be quick and mostly level, so scrolling and taps on the wheel stay as they are,
// and one that starts at the very edge is left to the phone's own back gesture ----
function go(i,from=0){if(!(i>=0&&i<TABS.length)||i===S.tab)return;halt();S.tab=i;S.sel=S.undo=null;S.moon=S.dark=S.frame=S.wday=0;draw();if(wantsRadar())loadRadar();scrollTo(0,0);const m=document.querySelector('main');if(from&&m&&m.animate&&!matchMedia('(prefers-reduced-motion:reduce)').matches)m.animate([{transform:`translateX(${from*48}px)`,opacity:.3},{transform:'none',opacity:1}],{duration:170,easing:'ease-out'})}
let sw=null;
function swipes(el){
  el.addEventListener('touchstart',e=>{const t=e.touches[0],edge=28;sw=e.touches.length==1&&M&&!dlg().open&&shape()!='desk'&&!(window.visualViewport&&visualViewport.scale>1.05)&&t.clientX>edge&&t.clientX<innerWidth-edge?{x:t.clientX,y:t.clientY,at:Date.now()}:null},{passive:true});
  el.addEventListener('touchmove',e=>{if(sw&&e.touches.length>1)sw=null},{passive:true});
  el.addEventListener('touchcancel',()=>{sw=null},{passive:true});
  el.addEventListener('touchend',e=>{if(!sw)return;const t=e.changedTouches[0],x=t.clientX-sw.x,y=t.clientY-sw.y,ms=Date.now()-sw.at;sw=null;if(Math.abs(x)>50&&Math.abs(x)>2*Math.abs(y)&&ms<800){if(armed&&here())goFull(true);const V=tabs();go(V[V.indexOf(S.tab)+(x<0?1:-1)],x<0?1:-1)}},{passive:true});
}
function boot(){
  if(SNAP){const DEMO=SNAP.place;S.places=[DEMO];S.at=0;S.data={[id(DEMO)]:Object.assign({at:SNAP.now,lat:DEMO.lat,lon:DEMO.lon},SNAP.src)}}
  theme();const th=()=>{theme();draw()};matchMedia('(prefers-color-scheme:dark)').addEventListener('change',th);new MutationObserver(th).observe(document.documentElement,{attributeFilter:['data-theme']});
  S.tab=S.home&&tabs().includes(MY)?MY:tabs()[0];
  const link=()=>{const i=['24','5','7','radar','sky','my'].indexOf(location.hash.slice(1).toLowerCase());if(i>=0)go(i)};link();addEventListener('hashchange',link);
  draw();refresh();ownLink();addEventListener('hashchange',ownLink);
  addEventListener('resize',draw);swipes(document.getElementById('app'));drags(dlg());holds();
  const tick=()=>{if(!here())return;const k=id(here()),d=S.data[k];if((!d||nowMs()-d.at>20*6e4)&&!(fail.k==k&&held(fail.n,fail.at,[1,2,5,10])))return refresh();const a=S.al[k];if(!a||(a.err?!held(a.ef||1,a.et||0,[1,2,4.5]):nowMs()-a.at>4.5*6e4))checkAlerts();checkSides();if(wantsRadar())loadRadar();draw()};
  setInterval(()=>{if(!document.hidden&&!dlg().open)tick()},6e4);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});addEventListener('online',()=>refresh());
  document.addEventListener('keydown',e=>{if(!e.target.closest||!e.target.closest('.wheel'))return;const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(d){e.preventDefault();S.sel=S.sel==null?(d>0?0:23):(S.sel+d+M.n24.length)%M.n24.length}else if(e.key=='Escape')S.sel=null;else return;rim();document.querySelector('.wheel').focus()});
  document.addEventListener('change',e=>{if(e.target.dataset&&e.target.dataset.sn)stepTo(e.target.dataset.sn[0],+e.target.dataset.sn[1],e.target.value.trim()===''?NaN:+e.target.value);else if(e.target.dataset&&e.target.dataset.b!=null)bandChange(e.target);else if(e.target.dataset&&e.target.dataset.lim)limChange(e.target);else if(e.target.dataset&&e.target.dataset.jlim)jobChange(e.target);else if(e.target.dataset&&e.target.dataset.of)formType(e.target,true)});
  document.addEventListener('input',e=>{if(e.target.dataset&&e.target.dataset.of&&e.target.tagName!='SELECT')formType(e.target)});
  document.addEventListener('submit',async e=>{e.preventDefault();const q=e.target.elements.q.value.trim(),m=e.target.parentElement.querySelector('.msg');if(!q)return;if(SNAP){m.textContent='Adding a place works once the app has its own address.';return}m.textContent='Looking…';
    try{found=await find(q);if(!found.length)m.textContent='No match. Try a 5-digit zip code.';else if(found.length==1)add(found[0]);else m.innerHTML='Which one?'+found.map((p,i)=>`<div class="pl2"><button data-found="${i}"><b>${esc(p.name)}</b><span>${esc(p.county)}</span></button></div>`).join('')}catch(x){m.textContent=x.stop?'No match for that zip code.':'The lookup didn’t answer. Try again in a moment.'}});
  document.addEventListener('click',e=>{if(armed&&here()&&!dlg().open&&!e.target.closest('input,[data-do=share],[data-do=settings]'))goFull(true)},true);
  dlg().addEventListener('close',()=>{const b=document.querySelector(SH=='info'?'.inf':/^edit/.test(SH)?'button.ed':'.ib[data-do=settings]');if(b)b.focus({preventScroll:true})});
  document.addEventListener('click',e=>{
    if(document.querySelector('.rs.sure')&&!(e.target.closest&&e.target.closest('.rs'))){disarm();document.querySelectorAll('.toast').forEach(x=>x.remove())} // a tap anywhere else calls a reset off
    if(e.target===dlg()){dlg().close();return}
    const hb=e.target.closest('.hm3');if(hb){heatTap(hb,e);return}
    const b=e.target.closest('button'),g=e.target.closest('.hr');
    if(g){S.sel=S.sel===+g.dataset.i?null:+g.dataset.i;rim();return}
    if(!b)return;const d=b.dataset;
    if(d.tab!=null)go(+d.tab);
    else if(d.frame!=null){halt();frame(+d.frame)}
    else if(d.rv||d.wide!=null||d.wday!=null||d.wl){halt();if(d.rv){S.rv=d.rv;S.frame=S.wday=0}else if(d.wide!=null)S.wide=d.wide=='1';else if(d.wday!=null)S.wday=+d.wday;else S.wl=d.wl;draw();loadRadar()}
    else if(d.play!=null){if(play)halt();else{let n=0;const T=RD.F.length;play=setInterval(()=>{frame((S.frame+1)%T);if(++n>=T*2)halt()},800)}}
    else if(d.face!=null){S.face=+d.face;save();draw()}
    else if(d.dark!=null){S.dark=+d.dark;draw()}
    else if(d.moon!=null){S.moon=+d.moon;draw()}
    else if(d.sw)flip(d.sw);
    else if(d.own)ownTap(d.own,b);
    else if(d.set=='look'){S.look=d.v;save();theme();shown='';draw();paint()}
    else if(d.edit!=null){if(b.classList.contains('ed')&&e.detail>0){toast('Hold it for 2 seconds to edit this page');return}openEdit(d.edit);}
    else if(d.up){const L=S.ord.slice(),i=L.indexOf(d.up);if(i>0){[L[i-1],L[i]]=[L[i],L[i-1]];reorder(L)}}
    else if(d.bs)bandStep(+d.bs,+d.by);
    else if(d.bx!=null){if(b.classList.contains('sure'))bandDrop(+d.bx);else{dlg().querySelectorAll('.bx.sure').forEach(x=>x.classList.remove('sure'));b.classList.add('sure');b.setAttribute('aria-label','Tap again to remove')}}
    else if(d.reset)resetTap(b);
    else if(d.st)stepTo(d.st[0],+d.st[1],STEP[d.st[0]].cur()[+d.st[1]]+ +d.by);
    else if(d.do=='wEd'||d.do=='sEd'){stepEd=stepEd==d.do[0]?'':d.do[0];paint()}
    else if(d.do=='bandEd'){bandEd=!bandEd;paint()}
    else if(d.lims){actEd=actEd==d.lims?'':d.lims;paint()}
    else if(d.say)toast(d.say);
    else if(d.fold){SHUT=S.shut=S.shut.includes(d.fold)?S.shut.filter(k=>k!=d.fold):S.shut.concat(d.fold);save();draw()}
    else if(d.job)tickOff(d.job);
    else if(d.info!=null)about(+d.info);
    else if(d.limr){const l={...S.act.lim};delete l[d.limr];S.act={...S.act,lim:l};save();draw();paint()}
    else if(d.do=='bandAdd')bandAdd();
    else if(d.do=='partReset'){const p=+SH.slice(5);if(p==MY){S.ord=ALL.slice();S.myOff=[]}else{const L=partsOf(p).map(x=>x[0]);S.off=S.off.filter(x=>!L.includes(x))}save();draw();paint();if(wantsRadar())loadRadar()}
    else if(d.do=='radar')loadRadar(true);
    else if(d.do=='alerts'){const q=dlg();q.setAttribute('aria-label','Weather warnings');q.innerHTML=alertSheet(alerts(),nowMs(),M.src.tz);q.showModal()}
    else if(d.place!=null){S.at=+d.place;S.sel=null;save();dlg().close();S.err=false;draw();refresh()}
    else if(d.found!=null)add(found[+d.found]);
    else if(d.rm!=null){if(!b.classList.contains('sure')){b.classList.add('sure');b.textContent='Tap to remove'}else{const i=+d.rm,cur=here();S.places=S.places.filter((_,k)=>k!=i);S.at=Math.max(0,S.places.indexOf(cur));save();paint();draw();refresh()}}
    else if(d.do=='settings'){SH='set';STK=[];bandEd=false;stepEd='';actEd='';dlg().innerHTML='';paint();dlg().showModal()}
    else if(d.do=='close')dlg().close();
    else if(d.do=='srcs'){const e=dlg().querySelector('#srcs');if(e){dlg().querySelector('.sheet').scrollTop+=e.getBoundingClientRect().top-dlg().querySelector('.sheet').getBoundingClientRect().top;e.focus({preventScroll:true})}}
    else if(d.do=='full'){S.full=!isFull();save();dlg().close();goFull(S.full,true)}
    else if(d.tour)tourGo(b,+d.tour);
    else if(d.do=='tour'){const q=dlg();SH='tour';q.setAttribute('aria-label','A look at each screen');q.innerHTML=`<div class="sheet"><h2>A look at each screen<button class="ib" data-do="close" aria-label="Close">${I.x}</button></h2>${tour()}<button class="wide dn" data-do="close">Done</button></div>`;tourFit()}
    else if(d.do=='install')install(b.parentElement.querySelector('.msg'));
    else if(d.do=='locate')locate(b.parentElement.querySelector('.msg'));
    else if(d.do=='share')share();
    else if(d.do=='clouds'){S.cl=!S.cl;save();draw()}
    else if(d.do=='refresh'){if(SNAP)toast('Live refresh works once the app has its own address');else refresh()}
  });
  if('serviceWorker' in navigator&&!SNAP&&location.protocol=='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
}
if(typeof document!='undefined'&&document.getElementById('app'))boot();
