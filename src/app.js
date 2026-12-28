// ---- the app ----
const SNAP=window.SNAP||null,KEY='bh-weather-v1';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(){try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return {}}},set(v){try{localStorage.setItem(KEY,JSON.stringify(v))}catch{}}};
const saved=store.get(),OWN=setOwn(saved.own),S={own:OWN,places:Array.isArray(saved.places)&&saved.places.length?saved.places:[],at:saved.at||0,tab:0,sel:null,busy:false,err:false,data:cleanData(saved.data),grid:saved.grid&&typeof saved.grid=='object'?saved.grid:{},full:saved.full!==false,xl:saved.xl,face:[0,45,90,135,180,225,270,315].includes(saved.face)?saved.face:0,cl:saved.cl!==false,al:saved.al||{},frame:0,moon:0,dark:0,
  look:['light','dark'].includes(saved.look)?saved.look:'auto',amt:{rain:!saved.amt||saved.amt.rain!==false,snow:!saved.amt||saved.amt.snow!==false},bands:cleanBands(saved.bands),wb:cleanStarts(saved.wb,99),sb:cleanStarts(saved.sb,100),home:saved.home===true,first:saved.first===true,ed:saved.ed!==false,c:saved.c===true,act:cleanAct(saved.act),shut:Array.isArray(saved.shut)?['best','jobs','uvd','baro','norm','nums','good','orbit','phases','weeks','look',...GRP.map(g=>g[0]),...SKYK].filter(k=>saved.shut.includes(k)||k=='nums'&&!(saved.fk>1)||!(saved.fk>2)&&GSHUT.includes(k)||!(saved.fk>3)&&SKYK.includes(k)):(saved.icons===false?['good']:[]).concat('nums',GSHUT,SKYK),act7:saved.act7!==false,job:cleanJob(saved.job),done:saved.done&&typeof saved.done=='object'?saved.done:{},undo:null,air:saved.air||{},gnd:saved.gnd||{},obs:saved.obs||{},past:saved.past||{},met:saved.met||{},stn:saved.stn||{},norm:saved.norm||{},spc:saved.spc||{},warn:{ice:!saved.warn||saved.warn.ice!==false,air:!saved.warn||saved.warn.air!==false},rv:'radar',wide:false,wday:0,wl:'fronts'};
// ---- what can be shown: every part, its name and the tab it lives on. Each tab, and My page, can leave parts out; My page has its own order ----
const PARTS=[['doing','Best times outside',0],['jobs','Around the house',0],['wheel','24-hour wheel',0],['today','Today in four parts',0],['uvd','UV today',0],['baro','Air pressure',0],['norm','How today compares',0],['nums','More numbers',0],['five','Next 5 days',1],['temp','Temperature curve',1],['amt','Rain and snow bars',1],['pop','Rain chance and cloud',1],['wind','Wind, gusts and direction',1],['uv','UV curve',1],['air','Air quality',1],['press','Air pressure curve',1],['radar','Radar',3],['seven','7 days by time of day',2],['heat','Heatmaps',2],['clouds','Clouds now',4],['moon','Moon tonight',4],['orbit','Why the Moon looks that way',4],['cal','Moon phases and calendar',4],['sky','Night sky',4]];
const ALL=PARTS.map(p=>p[0]),MY=5,known=a=>Array.isArray(a)?ALL.filter(x=>a.includes(x)):[];
S.off=known(saved.off);S.myOff=known(saved.myOff);if(Array.isArray(saved.ord)){const mv=(old,now)=>{const L=saved.ord.filter(x=>old.includes(x)),i=saved.ord.indexOf(L[0]);if(L.join()==old.filter(x=>L.includes(x)).join()&&saved.ord.slice(i,i+L.length).join()==L.join())saved.ord=[...saved.ord.slice(0,i),...now.filter(x=>L.includes(x)),...saved.ord.slice(i+L.length)]}; // parts left in their old order move to the new one
  if(!(saved.fk>2))mv(['air','uv','amt','pop','temp','wind','press'],CHARTS);if(!(saved.fk>3))mv(['moon','orbit','clouds','cal','sky'],['clouds','moon','orbit','cal','sky'])}
S.ord=Array.isArray(saved.ord)?[...new Set(saved.ord.filter(x=>ALL.includes(x)))]:[];ALL.forEach((x,i)=>{if(!S.ord.includes(x))S.ord.splice(i?S.ord.indexOf(ALL[i-1])+1:0,0,x)}); // a part that is new since you last looked goes after the one it follows here
S.noTab=Array.isArray(saved.noTab)?[0,1,2,3,4,5].filter(i=>saved.noTab.includes(i)):[];if(S.noTab.length>5)S.noTab=[];
if(S.bands)TEMP=S.bands;if(S.wb)WINDB=S.wb;if(S.sb)SKYB=S.sb;CELS=S.c;SHUT=S.shut;
if(S.at>=S.places.length)S.at=0;
const here=()=>S.places[S.at],id=p=>p.lat+','+p.lon,save=()=>store.set({places:S.places,at:S.at,data:S.data,full:S.full,xl:S.xl,face:S.face,cl:S.cl,al:S.al,look:S.look,amt:S.amt,bands:S.bands,wb:S.wb,sb:S.sb,home:S.home,first:S.first,ed:S.ed,c:S.c,off:S.off,myOff:S.myOff,ord:S.ord,noTab:S.noTab,act:S.act,shut:S.shut,act7:S.act7,own:S.own,job:S.job,done:S.done,air:S.air,gnd:S.gnd,obs:S.obs,past:S.past,met:S.met,stn:S.stn,norm:S.norm,spc:S.spc,grid:S.grid,warn:S.warn,fk:4});
const nowMs=()=>SNAP?SNAP.now:Date.now();
// ---- a forecast kept on this device is checked before it is used. One the app can't read is left out, and asked for again ----
function cleanData(o){const r={};if(!o||typeof o!='object')return r;
  for(const k in o){const d=o[k];try{if(!d||!Array.isArray(d.hours)||!(d.at>0)||typeof d.tz!='string')continue;zoned(d.tz)(0);
    const H=d.hours.filter(x=>x&&x.ms>0&&typeof x.t=='number'&&typeof x.d=='string'&&x.h>=0);if(H.length)r[k]={...d,hours:H}}catch{}}
  return r}
// a failed request is tried again after a moment. A "too many requests" answer (429) waits as long as the service asks, at least 5 seconds: weather.gov's limit clears in about that long
const get=async(u,ms=15e3,tries=3)=>{for(let i=0;;i++){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);let wait=700*(i+1);try{const r=await fetch(u,{signal:c.signal});if(r.ok)return await r.json();if(r.status==404)throw Object.assign(new Error('not found'),{stop:1});if(r.status==429)wait=Math.min(Math.max((+r.headers.get('retry-after')||0)*1e3,5e3),15e3);throw new Error(r.status)}catch(e){if(e.stop||i>=tries-1)throw e;await new Promise(z=>setTimeout(z,wait))}finally{clearTimeout(t)}}};
// ---- when a service keeps failing, the app asks it less often: the forecast after 1, 2, 5 and then every 10 minutes, warnings after 1, 2 and then every 4.5.
// A tap on refresh, another place or coming back online asks at once ----
const fail={k:'',n:0,at:0},held=(n,at,W)=>n>0&&nowMs()-at<W[Math.min(n,W.length)-1]*6e4-5e3;
// the weather stations near a place: asked for once, and shared by the parts that need them
const stnAsk={},stationsNear=p=>stnAsk[id(p)]||(stnAsk[id(p)]=get(`https://api.weather.gov/points/${(+p.lat).toFixed(4)},${(+p.lon).toFixed(4)}/stations`).then(j=>j.features.map(f=>({id:f.properties.stationIdentifier,mi:f.properties.distance.value/1609.34,el:(f.properties.elevation||{}).value??null}))).catch(e=>{delete stnAsk[id(p)];throw e}));
// weather.gov gives each place the address of its forecast. That address is asked for once and kept for a week, which halves the requests for a forecast.
// It is asked for again when weather.gov no longer knows it, can't be read, or has failed three times in a row
async function load(p){
  const k=id(p),ask=async()=>{const pt=(await get(`https://api.weather.gov/points/${(+p.lat).toFixed(4)},${(+p.lon).toFixed(4)}`)).properties,c=pt.relativeLocation&&pt.relativeLocation.properties;return S.grid[k]={u:pt.forecastGridData,tz:pt.timeZone,city:c?`${c.city}, ${c.state}`:'',at:Date.now()}};
  let g=S.grid[k],grid,fresh;const kept=!!g&&typeof g.u=='string'&&g.u.startsWith('https://api.weather.gov/gridpoints/')&&typeof g.tz=='string'&&Date.now()-g.at<7*864e5;
  if(!kept)g=await ask();
  try{grid=await get(g.u)}catch(e){if(!kept)throw e;if(!e.stop){if(fail.k==k&&fail.n>1)delete S.grid[k];throw e}delete S.grid[k];g=await ask();grid=await get(g.u)}
  try{fresh=hoursFrom(grid,g.tz)}catch(e){delete S.grid[k];throw e}
  const tz=g.tz;if(!fresh.length){delete S.grid[k];throw new Error('empty')}
  // keep the last two days that weather.gov has already dropped, from the last copy on this device: today’s earlier hours, and snow that has just ended
  const old=S.data[id(p)],first=fresh[0].ms,keep=old?old.hours.filter(x=>x.ms<first&&x.ms>Date.now()-48*36e5):[];
  return {hours:keep.concat(fresh),f0:first,el:((grid.properties||{}).elevation||{}).value??null,tz,lat:+p.lat,lon:+p.lon,at:Date.now(),city:g.city||''};
}
const LATE=6e3; // after this long without an answer, the page says it is still waiting
async function refresh(){
  if(S.busy||SNAP||!here())return;S.busy=true;S.late=false;const p=here(),slow=setTimeout(()=>{S.late=true;draw()},LATE);draw();
  if(p.me)await follow(p);
  checkAlerts();checkSides();if(wantsRadar())loadRadar();
  try{S.data[id(p)]=await load(p);S.err=false;fail.n=0;if(!p.name)p.name=S.data[id(p)].city;const ids=S.places.map(id);for(const k in S.data)if(!ids.includes(k))delete S.data[k];for(const k in S.al)if(!ids.includes(k))delete S.al[k];for(const o of [S.air,S.gnd,S.obs,S.past,S.met,S.stn,S.norm,S.spc,S.grid])for(const k in o)if(!ids.includes(k))delete o[k];save();checkSides()}catch(e){S.err=e&&e.stop?'far':true;fail.n=fail.k==id(p)?fail.n+1:1;fail.k=id(p);fail.at=nowMs();console.warn("forecast:",e&&e.message)}
  clearTimeout(slow);S.busy=S.late=false;draw();if(p!==here())refresh();
}
// ---- warnings are asked for on their own, every few minutes, so a failed forecast can't hide them ----
let asking='',alLate='';
async function checkAlerts(){
  const p=here(),k=p&&id(p);if(!p||SNAP||asking==k)return;asking=k;const o=S.al[k]||{L:[],at:0},slow=setTimeout(()=>{alLate=k;draw()},LATE);
  try{S.al[k]={L:alertList(await get(`https://api.weather.gov/alerts/active?point=${+(+p.lat).toFixed(4)},${+(+p.lon).toFixed(4)}`)),at:Date.now()}}catch(e){S.al[k]={...o,err:1,ef:(o.err?o.ef||1:0)+1,et:Date.now()}}
  clearTimeout(slow);if(alLate==k)alLate='';if(asking==k)asking='';if(S.places.some(x=>id(x)==k))save();else delete S.al[k];draw();
}
// ---- air quality and snow on the ground, each asked for on its own: the air every hour, the snow every six and only when it could matter for skiing ----
const asked={};
async function side(o,p,age,f){const k=id(p),n=(o==S.air?'a':o==S.gnd?'g':o==S.met?'m':o==S.stn?'s':o==S.norm?'n':o==S.spc?'c':o==S.past?'p':'o')+k,c=o[k];if(asked[n]||c&&nowMs()-Math.max(c.at||0,c.err||0)<(c.err>(c.at||0)?5*6e4:age))return;asked[n]=1;
  try{o[k]={...await f(p,nowMs()),at:nowMs()}}catch(e){o[k]={...c,err:nowMs()};console.warn('extra data:',e&&e.message)}
  delete asked[n];if(S.places.some(x=>id(x)==k))save();else delete o[k];draw();const e=document.getElementById('sn');if(e&&M)e.textContent=snowSay(M.gnd,nowMs(),rules(S.act,'ski').back)}
const skiable=p=>{const d=S.data[id(p)];return actsOn(S.act).some(a=>a.snow!=null)&&!!d&&d.hours.some(x=>x.t<=45)};
// a thaw and a freeze close together: worth knowing whether there is snow on the ground
const thaws=p=>{const d=M&&M.src.lat==p.lat&&M.src.lon==p.lon?M.src:S.data[id(p)],t=d?d.hours.filter(x=>x.ms>nowMs()-9*36e5&&x.ms<nowMs()+ICEH*36e5).map(x=>x.t):[];return S.warn.ice&&min(t)<=32&&max(t)>=35};
const uses=(...K)=>K.some(k=>on(k)||onMy(k)); // is any of these parts switched on somewhere
function checkSides(){const p=here();if(!p||SNAP)return;const k0=id(p),D0=S.data[k0];
  if(uses('baro','press','nums','clouds')){side(S.met,p,36e5,metFor);side(S.stn,p,15*6e4,stnFor)}
  if(D0&&uses('norm')){const v=(S.norm[k0]||{}).v;side(S.norm,p,v&&v.d==zoned(D0.tz)(nowMs()).d?864e5:0,normFor)}
  if(uses('nums')&&covers(p))side(S.spc,p,36e5,spcFor);
  side(S.air,p,36e5,airFor);if(S.data[id(p)]){side(S.obs,p,4.5*6e4,obsFor);if(((S.obs[k0]||{}).L||[]).length)side(S.past,p,(S.past[k0]||{}).d==zoned(D0.tz)(nowMs()).d?20*6e4:0,pastFor)}if(skiable(p)||thaws(p))side(S.gnd,p,6*36e5,snowFor)}
const pastNow=()=>SNAP?null:S.past[id(here())];
const airNow=()=>{const a=S.air[id(here())];return a&&a.v&&nowMs()-a.at<24*36e5?a:null},gndNow=()=>{const g=S.gnd[id(here())];return g&&(g.v||g.s)&&nowMs()-g.at<36*36e5?g:null};
const alerts=()=>{const a=here()&&S.al[id(here())],L=a?a.L.filter(x=>!x.off||x.off>nowMs()):[],w=M&&S.warn.air&&!L.some(x=>/air quality|smoke/i.test(x.event))&&airAlert(M),z=M&&S.warn.ice&&!L.some(x=>/freezing (rain|drizzle)|ice storm/i.test(x.event))&&iceAlert(M);return L.concat(z||[],w||[])},alOld=()=>{const a=S.al[id(here())];return !a||!(nowMs()-a.at<=15*6e4)},unsure=()=>{const k=here()&&id(here());return !!k&&alOld()&&!!((S.al[k]||{}).err||alLate==k)};
// ---- radar: fetched only when its tab is open, and again every ten minutes while it is. On My page it counts as open ----
const RD={F:[],at:0,busy:false,err:false};let play=0;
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
const seg2=(k,v,L,n)=>`<div class="sg" role="group" aria-label="${n}">${L.map(([a,t])=>`<button data-${k}="${a}" class="${v==a?'on':''}" aria-pressed="${v==a}">${t}</button>`).join('')}</div>`;
function radar(L,cw){
  const p=here(),map=S.rv=='map',top=seg2('rv',S.rv,[['radar','Radar'],['map','Weather map']],'Which map'),low=seg2('wide',S.wide?1:0,[[0,'Near me'],[1,'Whole country']],'How much to show'),none=t=>`<section><h2>${map?'Weather map':'Radar, next 6 hours'}</h2><p>${t}</p></section>`;
  if(SNAP)return none('Radar works once the app has its own address.');
  if(!covers(p))return none('The maps cover the lower 48 states only.');
  // the map stays the same size on every view, so the buttons under it never move
  const r=x=>Math.round(x),bar=alerts().length?1:0,w=cw?[r(cw),r(min([cw*.9,400,max([260,G.H-150])]))]:L=='desk'?[860,r(max([440,min([720,G.H-90-bar*62])]))]:L=='side'?[r(G.W*.41),max([220,r(G.H-68-bar*50)])]:(q=>[q,r(min([q*.94,max([255,G.H-412-bar*56])]))])(r(min([innerWidth,640]))-24);
  // waiting, or no answer: the same frame, so nothing jumps when the picture comes
  const A=frontsOk(),frame=(t,b)=>`<section id="radar"><h2>${map?'Weather map':'Radar, next 6 hours'}</h2>${top}<p class="cap up"></p><div class="map mt0" style="width:${w[0]}px;height:${w[1]}px"><p>${t}</p>${b?'<button class="wide" data-do="radar">Try again</button>':''}</div>${low}</section>`;
  if(map){
    const D=[{n:'Now',A},...WM.days.filter(d=>d.d>M.nd).slice(0,2).map(d=>({n:d.d==nextDate(M.nd)?'Tomorrow':nm(d.d),A:d}))],i=min([S.wday,D.length-1]);
    if(!D[i].A)return WM.busy||!WM.at?frame('Getting the weather map…'):frame('The weather map didn’t come through.',1);
    return weatherMap(M,p,w[0],w[1],{A:D[i].A,B:S.wl,near:!S.wide,st:WM.st,stErr:WM.serr&&!WM.sbusy,D,i,top,low,tz:M.src.tz})}
  const old=nowMs()-RD.at>40*6e4;
  if(!RD.F.length||old)return RD.err&&!RD.busy?frame('The radar service didn’t answer.',1):frame('Getting the radar…');
  return radarView(M,p,RD.F,min([S.frame,RD.F.length-1]),w[0],w[1],M.src.tz,{top,low,wide:S.wide,A:S.wide?A:null,late:WM.busy||!WM.at?'Adding the fronts…':'The fronts didn’t come through.'});
}
const at='viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
const I={re:`<svg ${at}><path d="M20 11a8 8 0 0 0-14.6-3.6L4 9M4 4v5h5M4 13a8 8 0 0 0 14.6 3.6L20 15M20 20v-5h-5"/></svg>`,sh:`<svg ${at}><path d="M12 15V3M8 7l4-4 4 4M5 12v8h14v-8"/></svg>`,se:`<svg ${at}><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2.2"/><circle cx="8" cy="17" r="2.2"/></svg>`,x:`<svg ${at}><path d="M6 6l12 12M18 6L6 18"/></svg>`,
 pin:`<svg ${at} class="pin"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/></svg>`,
 tabs:[`<svg ${at}><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 3v4.5M21 12h-4.5M12 21v-4.5M3 12h4.5"/></svg>`,`<svg ${at}><path d="M5 20v-8M12 20V5M19 20v-11"/></svg>`,`<svg ${at}><path d="M4 5h16v14H4zM4 10h16M4 14.5h16M10 5v14M15 5v14"/></svg>`,`<svg ${at}><circle cx="12" cy="12" r="9"/><path d="M12 12 18 6M12 7.5A4.5 4.5 0 1 0 16.5 12"/><circle cx="12" cy="12" r=".6"/></svg>`,`<svg ${at}><path d="M15.5 14.5A7 7 0 0 1 9 4.6a7.6 7.6 0 1 0 10 9 7 7 0 0 1-3.5.9ZM18 3v4M16 5h4"/></svg>`,`<svg ${at}><path d="M4 4.5h16v5H4zM4 13h7v6.5H4zM14.5 13H20v6.5h-5.5z"/></svg>`],
 ed:`<svg ${at}><path d="M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19ZM13.5 7l3.5 3.5"/></svg>`,up:`<svg ${at}><path d="M12 19V5M6 11l6-6 6 6"/></svg>`,gr:`<svg ${at}><path d="M5 9h14M5 15h14"/></svg>`};
let M=null;
const stamp=ms=>{const q=zoned(M?M.src.tz:Intl.DateTimeFormat().resolvedOptions().timeZone)(ms),t=clock(q.h+q.m/60);return q.d==(M?M.nd:q.d)?t:`${day(q.d)}, ${t}`};
const FORM='<form class="add"><input name="q" placeholder="Zip code or town" aria-label="Zip code or town" autocomplete="off"><button>Add</button></form>';
const LOC=`<button class="wide" data-do="locate">${I.pin}Use my location</button>`;
const TABS=['24 hours','5 days','7 days','Radar','Sky','My page'];
const tabOrder=()=>S.first?[MY,0,1,2,3,4]:[0,1,2,3,4,MY]; // My page can come first
const tabs=()=>tabOrder().filter(i=>!S.noTab.includes(i));
// a part that can't be drawn says so in its own place, and never stops the rest of the app
const safe=(f,...a)=>{try{return f(...a)}catch(e){console.error(e);return '<section class="oops"><p class="cap">This part can’t be drawn right now.</p></section>'}};
// the parts one page can hold. On a computer the three forecast tabs are one page
const partsOf=p=>PARTS.filter(x=>p==MY||x[2]==p||p<3&&x[2]<3&&shape()=='desk');
const editI=p=>S.ed?`<button class="ed edi" data-edit="${p}" aria-label="Hold to edit this page"><span>${I.ed}</span></button>`:'',edit=p=>S.ed?holdBtn(p):'',holdBtn=p=>`<button class="ed" data-edit="${p}"><span>${I.ed}Hold to edit this page</span></button>`,bare=p=>`<p class="bare">Every part of this page is turned off.</p>${holdBtn(p)}`;
// My page: the parts in their own order. Curves that follow each other share one heading, moon parts that follow the moon sit in its row, and wide screens fill the shortest column next
const TALL={uvd:240,uv:130,baro:300,norm:230,nums:80,clouds:150,press:130,doing:260,jobs:230,wheel:480,today:330,five:450,amt:150,pop:130,temp:130,wind:130,air:130,radar:600,seven:500,heat:290,moon:150,orbit:400,cal:430,sky:150};
const MOONS=['moon','orbit','cal'];
function myPage(L,o){
  const B=[];for(const k of S.ord.filter(onMy)){const l=B[B.length-1];if(l&&[CHARTS,MOONS].some(G=>G.includes(k)&&G.includes(l[0])))l.push(k);else B.push([k])}
  const n=L=='desk'?3:L=='side'?2:1,cw=L=='phone'?0:Math.floor((L=='desk'?Math.min(G.W,1440)-68-2*36:G.W-66-20-24-22)/n);
  const D={doing:()=>{const g=ahead(M,S.act);return g&&`<section class="gds">${g}</section>`},jobs:()=>{const g=houseNow();return g&&`<section class="gds">${g}</section>`},wheel:()=>`<section><h2>Next 24 hours</h2>${o.W}</section>`,today:()=>today(M),five:()=>five(M,safe(dayIcons,M,S.act)),seven:()=>seven(M,S.act7&&safe(weekIcons,M,S.act)),heat:()=>heat(M),radar:()=>radar(L,cw),sky:()=>o.row('sky'),clouds:()=>o.row('clouds'),...Object.fromEntries([['uvd',uvCard],['baro',baroCard],['norm',normCard],['nums',numsCard]].map(([k,f])=>[k,()=>{const g=f(M);return g&&`<section class="gds">${g}</section>`}]))};
  const C=Array.from({length:n},()=>({h:0,b:[]}));PT={parts:{}};
  for(const b of B){const h=CHARTS.includes(b[0])?safe(curves,M,360,84,0,b,1):D[b[0]]?safe(D[b[0]]):b.includes('moon')?o.row('moon',b):o.moon(b).replace(' id="moon"','');if(!h)continue;const c=C.reduce((a,c)=>c.h<a.h?c:a),i=b.join('-');c.b.push(i);c.h+=b.includes('moon')?TALL.moon:b.reduce((s,k)=>s+TALL[k],0);PT.parts[i]=h}
  PT.key=L+C.map(c=>c.b).join('|');
  const wrap=i=>`<div data-part="${i}">${PT.parts[i]}</div>`,cols=C.map(c=>c.b.map(wrap).join('')).join('</div><div>');
  return B.length?(n>1?`<div class="mc"><div>${cols}</div></div>`:cols):bare(MY).split('<button')[0];
}
let PT=null;
// what the other services gave, as long as it is fresh enough to stand for now
function extras(p){
  const k=id(p),ms=nowMs(),ok=(o,h)=>{const a=o[k];return !SNAP&&a&&ms-(a.at||0)<h*36e5?a:null},s=ok(S.stn,2),c=ok(S.spc,6),a=airNow();
  M.ms=ms;M.met=ok(S.met,12);M.stn=s&&s.v&&ms-s.v.ms<3*36e5?s.v:null;M.norm=!SNAP&&S.norm[k]?S.norm[k].v:null;M.spc=c&&c.v;M.uv=a&&a.uv&&a.uv.length?{t:a.t,v:a.uv}:null;M.metErr=!M.met&&!!(S.met[k]||{}).err;M.stnErr=!M.stn&&!!(S.stn[k]||{}).err;
  M.smoke=((S.al[k]||{}).L||[]).some(x=>/air quality|smoke|dust|fire weather/i.test(x.event)&&(!x.off||x.off>ms))}
function view(){
  PT=null;
  if(!here())return welcome();
  const p=here(),src=S.data[id(p)],ob=src&&obsNow();M=src?model(adjusted(src,ob,pastNow(),nowMs()),nowMs(),S.amt,airNow(),ob):null;if(M){M.stop=stops((S.al[id(p)]||{L:[]}).L,nowMs());M.gnd=gndNow();M.airErr=!airNow()&&!!(S.air[id(p)]||{}).err;M.gndErr=!M.gnd&&skiable(p)&&!!(S.gnd[id(p)]||{}).err;extras(p)}
  if(M&&S.sel!=null){const i=M.n24.findIndex(x=>x.ms==S.selMs);S.sel=i<0?null:i} // a tapped hour stays the same hour as time moves on
  const old=src&&nowMs()-src.at>3*36e5;
  const L=shape(),dt=L=='desk'&&M?`<div class="dt" role="group" aria-label="Views">${[['Forecast',tabs().find(i=>i<3)??-1],['Radar',3],['Sky',4],['My page',MY]].sort((a,b)=>S.first?(b[1]==MY)-(a[1]==MY):0).filter(([n,i])=>tabs().includes(i)).map(([n,i])=>`<button data-tab="${i}" class="${S.tab==i||S.tab<3&&i<3?'on':''}">${n}</button>`).join('')}</div>`:'';
  const head=`<header><button class="pl" data-do="settings" aria-label="Change place"><b>${p.me?I.pin:''}${esc(p.name||p.zip||'Your location')}</b><span>${S.busy&&src&&nowMs()-src.at>20*6e4?`saved ${stamp(src.at)}`+(M&&zoned(src.tz)(src.at).d==M.nd?', updating…':''):esc(p.zip?p.zip+', ':'')+(S.busy?'updating…':src?'updated '+stamp(src.at):'not loaded yet')}</span></button>${dt}<button class="ib${S.busy?' spin':''}" data-do="refresh" aria-label="Refresh">${I.re}<span class="lb">Refresh</span></button><button class="ib" data-do="share" aria-label="Share a picture">${I.sh}<span class="lb">Share</span></button><button class="ib" data-do="settings" aria-label="Settings">${I.se}<span class="lb">Settings</span></button></header>`;
  if(!M)return head+`<main class="load">${S.busy?'Getting the forecast from weather.gov…':`<div>${S.err=='far'?'weather.gov has no forecast for this spot. It covers the United States only.':S.err?'weather.gov didn’t answer. Check your connection, then try again.':'No forecast on this device yet.'}</div><button data-do="refresh">Try again</button>`}</main>`;
  const warn=SNAP?`<div class="warn">${esc(SNAP.note)}</div>`:S.err?`<div class="warn">weather.gov isn’t answering right now. This is the forecast from ${stamp(src.at)}. ${unsure()?'Storm warnings can’t be checked either. ':''}Tap refresh to try again.</div>`:S.busy&&S.late&&nowMs()-src.at>20*6e4?`<div class="warn">Still waiting for weather.gov. This is the forecast from ${stamp(src.at)}.${alOld()?' Storm warnings haven’t been checked yet.':''}</div>`:old&&!S.busy?`<div class="warn">This forecast is from ${stamp(src.at)}. Tap refresh for a new one.</div>`:unsure()?'<div class="warn">weather.gov isn’t answering about storm warnings right now, so '+(alerts().some(a=>!a.air)?`the one shown is from ${stamp(S.al[id(p)].at)} and may have changed`:'none are shown')+'.</div>':'';
  const bar=alertBar(alerts(),nowMs(),src.tz),sayI=p=>`<div class="say"><span>${M.line}${safe(adjNote,M)}</span>${infoB(p)}</div>`,W=`<div id="wh">${safe(wheel,M,S.sel)}</div>`;
  const nav=`<nav aria-label="Views">${tabs().map(i=>`<button data-tab="${i}" class="${i==S.tab?'on':''}"${i==S.tab?' aria-current="page"':''}>${I.tabs[i]}${TABS[i]}</button>`).join('')}</nav>`;
  const top=bar+warn,where={lat:src.lat,lon:src.lon},ms=Math.floor(nowMs()/6e4)*6e4,moon=k=>safe(moonView,ms,where,src.tz,S.moon,k),SR=(on,all)=>skyRows(M,ms,where,src.tz,{t:S.dark,face:S.face,moon:S.moon,cl:S.cl},on,all),row=(k,P)=>`<section class="gds">${safe(SR(P?x=>P.includes(x):()=>true)[k])}</section>`;
  if(S.tab==MY){const m=myPage(L,{W,moon,row}),t=head+top+sayI(MY)+(S.ed?`<div class="edt">${edit(MY)}</div>`:'');PT.parts.top=t;PT.key+=nav;
    const T=`<div data-part="top" class="ct0">${PT.parts.top}</div>`;return L=='side'?nav+`<main class="my">${T}${m}</main>`:T+`<main class="my">${m}</main>`+(L=='desk'?'':nav)}
  const p0=partsOf(S.tab<3&&L=='desk'?0:S.tab),some=p0.some(x=>on(x[0])),end=S.tab==3?'':edit(S.tab),say=some?sayI(S.tab):sayI(S.tab).replace(/<button[^]*<\/button>/,''),inf=h=>withInfo(h,S.tab,L!='phone'),only=h=>some?h:bare(S.tab);
  const gd=on('doing')?safe(ahead,M,S.act):'',jb=on('jobs')?safe(houseNow):'',wh=on('wheel')?W:'',td=(on('today')?safe(today,M):'')+(x=>x&&`<div class="xs">${x}</div>`)([['uvd',uvCard],['baro',baroCard],['norm',normCard],['nums',numsCard]].filter(x=>on(x[0])).map(x=>safe(x[1],M)).join('')),fv=on('five')?safe(five,M,safe(dayIcons,M,S.act)):'',cv=(w,h,s)=>safe(curves,M,w,h,s,CHARTS.filter(on),1),sv=(x=>x&&L!='desk'?inf(x):x)((on('seven')?safe(seven,M,S.act7&&safe(weekIcons,M,S.act)):'')+(on('heat')?safe(heat,M):'')),sky=()=>{const R=SR(on,L=='desk'),[c,m,s]=['clouds','moon','sky'].map(k=>safe(R[k]));return withInfo('<h2>Sky</h2>',4)+(L=='phone'?c+m+s:L=='desk'?[c,m,s].filter(Boolean).map(x=>`<div>${x}</div>`).join(''):`<div>${c+m}</div><div>${s}</div>`)},rd=()=>on('radar')?inf(safe(radar,L)):bare(3);
  if(L=='desk'&&S.tab>2)return head+top+(S.tab==3?`<main class="radv">${rd()}</main>`:`<main class="skyv">${some?sky():bare(4)}</main>${some?`<div class="edb">${end}</div>`:''}`);
  if(L=='desk')return head+top+say+(gd&&`<div class="band">${gd}</div>`)+(some?`<main class="d3">${[fv+cv(500,84,56),sv+jb,(wh&&`<section><h2>Next 24 hours</h2>${wh}</section>`)+td].filter(Boolean).map(x=>`<div>${x}</div>`).join('')}</main><div class="edb">${end}</div>`:`<main>${bare(0)}</main>`);
  if(L=='side')return nav+[()=>`<main class="v0">${wh}<div class="col">${head+top+say+(some?gd+jb+td+end:bare(0))}</div></main>`,()=>`<main class="v1">${head+top}${some?`<div class="two">${inf([fv,cv(380,50,42)].filter(Boolean).join(''))}</div>${end}`:bare(1)}</main>`,()=>`<main class="v2">${head+top+(sv?sv+end:bare(2))}</main>`,()=>`<main class="radv">${head+top+rd()}</main>`,()=>`<main>${head+top}${some?`<div class="skyv">${sky()}</div>${end}`:bare(4)}</main>`][S.tab]();
  return head+top+[()=>say+`<main>${some?gd+jb+wh+td+end:bare(0)}</main>`,()=>`<main>${some?inf(fv+cv())+end:bare(1)}</main>`,()=>`<main${sv?' class="v7"':''}>${sv?sv.replace('<button class="inf"',x=>editI(2)+x):bare(2)}</main>`,()=>`<main class="radv">${rd()}</main>`,()=>`<main>${some?`<section>${sky()}</section>`+end:bare(4)}</main>`][S.tab]()+nav;
}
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
const pick=(k,v,L,n)=>`<div class="sg" role="group" aria-label="${n}">${L.map(([a,t])=>`<button data-set="${k}" data-v="${a}" class="${v==a?'on':''}" aria-pressed="${v==a}">${t}</button>`).join('')}</div>`;
const sw_=(k,v,t)=>`<button class="tg" role="switch" aria-checked="${!!v}" data-sw="${k}"><span>${t}</span><i></i></button>`;
const fold=(k,t,sum,body)=>`<details class="fold" data-k="${k}"><summary><h3>${t}<span>${sum}</span></h3></summary>${body}</details>`;
// ---- the end of each band editor: a small Reset beside a wide Done. Reset is off while the bands are the defaults, and takes two taps:
// the first turns it red and pops up a warning, the second, within the warning's time, puts the defaults back. A tap anywhere else calls it off ----
const bandEnd=(k,own)=>`<div class="fin"><button class="rs" data-reset="${k}" aria-label="Reset to the default bands"${own?'':' disabled'}>Reset</button><button class="wide dn" data-do="${k=='t'?'band':k}Ed">Done</button></div>`;
let armT=0;
const disarm=()=>{clearTimeout(armT);document.querySelectorAll('.rs.sure').forEach(x=>{x.classList.remove('sure');x.setAttribute('aria-label','Reset to the default bands')})};
function resetTap(b){
  if(b.classList.contains('sure')){disarm();document.querySelectorAll('.toast').forEach(x=>x.remove());if(b.dataset.reset=='t')setBands(null);else setSteps(b.dataset.reset,null);return}
  disarm();b.classList.add('sure');b.setAttribute('aria-label','Tap again to reset the bands');toast('Reset bands? Your own bands will be removed. Tap Reset again.');armT=setTimeout(disarm,TOAST)}
// ---- temperature bands: the words, colors and starting degrees. The defaults until you change them ----
let bandEd=false;
function bandFold(){
  const B=wholeBands(),n=B.length;
  if(!bandEd)return `<p>${S.bands?'Your own bands.':'The default bands.'}</p><div class="bands">${B.map((b,i)=>`<span style="background:${b[2]};color:${inkOn(b[2])}"><b>${b[1]}</b>${i?dgs(b[0],'°+'):dg(B[1][0])-1+'° or less'}</span>`).join('')}</div><button class="wide" data-do="bandEd">Change the bands</button>`;
  return `<p>Tap a color or a word to change it. The number is the degree ${CELS?'Celsius ':''}where that band starts.</p>${B.map((b,i)=>`<div class="be"><input type="color" value="${b[2]}" data-b="${i}" data-f="2" aria-label="Color for ${b[1]}"><input class="bw" value="${b[1]}" maxlength="14" data-b="${i}" data-f="1" aria-label="Word for band ${i+1}" autocomplete="off">${i?`<button data-bs="${i}" data-by="-1" aria-label="Start ${b[1]} one degree lower">−</button><input class="bn" type="number" value="${dg(b[0])}" data-b="${i}" data-f="0" aria-label="${b[1]} starts at"><button data-bs="${i}" data-by="1" aria-label="Start ${b[1]} one degree higher">+</button>`:`<em>${dg(B[1][0])-1}° or less</em>`}<button class="bx" data-bx="${i}" aria-label="Remove ${b[1]}"${n<3?' disabled':''}>${I.x}</button></div>`).join('')}
  ${n<12?'<button class="wide" data-do="bandAdd">Add a band</button>':''}${bandEnd('t',!!S.bands)}`;
}
// ---- wind and cloud bands: four steps each. Only the numbers where the steps start can change; the defaults until you change them ----
let stepEd='';
const STEP={w:{u:' mph',hi:99,base:WIND0,cur:()=>WINDB,own:()=>!!S.wb,put:v=>{S.wb=v;WINDB=v||WIND0},say:'The wind ring of the 24-hour clock darkens at each step, and two arrows show over the first number.',what:'in miles an hour',bg:['var(--soft)','var(--windbg)','color-mix(in srgb,var(--wind) 32%,var(--bg))','color-mix(in srgb,var(--wind) 55%,var(--bg))'],lab:(i,B)=>arrowI('W',i?B[i-1]+1:0,18)},
  s:{u:'%',hi:100,base:SKY0,cur:()=>SKYB,own:()=>!!S.sb,put:v=>{S.sb=v;SKYB=v||SKY0},say:'The cloud ring of the clock, every sky icon and its word follow these.',what:'in percent of the sky covered',bg:[0,1,2,3].map(i=>`var(--s${i})`),lab:(i,B)=>skyI(i?B[i-1]:0,false,20)+`<b>${SKY[i]}</b>`}};
function stepFold(k){
  const T=STEP[k],B=T.cur(),rng=i=>i==0?`under ${B[0]}${T.u}`:i==3?(k=='s'?`${B[2]}%+`:`${B[2]}+ mph`):B[i]-1>B[i-1]?`${B[i-1]} to ${B[i]-1}${T.u}`:`${B[i-1]}${T.u}`;
  if(stepEd!=k)return `<p>${T.say} ${T.own()?'Your own bands.':'The default bands.'}</p><div class="bands stp">${[0,1,2,3].map(i=>`<span style="background:${T.bg[i]}"><u>${T.lab(i,B)}</u><i>${rng(i)}</i></span>`).join('')}</div><button class="wide" data-do="${k}Ed">Change the bands</button>`;
  return `<p>The number is where that step starts, ${T.what}.</p>${[0,1,2,3].map(i=>`<div class="be"><span class="sw" style="background:${T.bg[i]}">${T.lab(i,B)}</span>${i?`<button data-st="${k}${i-1}" data-by="-1" aria-label="Start step ${i+1} one lower">−</button><input class="bn" type="number" inputmode="numeric" value="${B[i-1]}" data-sn="${k}${i-1}" aria-label="Step ${i+1} starts at"><button data-st="${k}${i-1}" data-by="1" aria-label="Start step ${i+1} one higher">+</button><em class="un">${T.u.trim()}</em>`:`<em>under ${B[0]}${T.u}</em>`}</div>`).join('')}
  ${bandEnd(k,T.own())}`;
}
// keeps a new set of starts, or the defaults for null or for a set the same as the defaults
function setSteps(k,a){const T=STEP[k],c=a&&cleanStarts(a,T.hi);if(a&&!c)return;T.put(c&&String(c)!=String(T.base)?c:null);save();tourHtml='';draw();paint()}
// one start moves to v, kept between its neighbors so the steps stay in order
function stepTo(k,i,v){const T=STEP[k],B=T.cur().slice(),lo=i?B[i-1]+1:1,hi=i<2?B[i+1]-1:T.hi;if(!Number.isFinite(v)||lo>hi)return paint();B[i]=Math.min(hi,Math.max(lo,Math.round(v)));setSteps(k,B)}
function setBands(B){const c=B&&cleanBands(B);if(B&&!c)return;S.bands=c;TEMP=c||BASE;save();draw();paint()}
function bandChange(e){const i=+e.dataset.b,f=+e.dataset.f,B=wholeBands();if(f==0){const lo=i>1?dg(B[i-1][0])+1:dg(-60),hi=i<B.length-1?dg(B[i+1][0])-1:dg(130),v=Math.min(hi,Math.max(lo,Math.round(+e.value)));if(e.value.trim()!==''&&Number.isFinite(v)&&lo<=hi&&v!=dg(B[i][0]))B[i][0]=undg(v)}else if(String(e.value).trim())B[i][f]=e.value;setBands(B)}
const bandStep=(i,by)=>{const B=wholeBands(),v=dg(B[i][0])+by;if(v>(i>1?dg(B[i-1][0]):dg(-60)-1)&&v<(i<B.length-1?dg(B[i+1][0]):dg(130)+1)){B[i][0]=undg(v);setBands(B)}else toast(by>0?`${B[i+1]?B[i+1][1]+' starts there':'That’s as high as it goes'}`:`${i>1?B[i-1][1]+' starts there':'That’s as low as it goes'}`)};
function bandAdd(){const B=wholeBands(),l=B[B.length-1];if(l[0]>125){toast('There’s no room above the last band');return}B.push([Math.min(l[0]+10,130),'New band','#8e44ad']);setBands(B);const w=dlg().querySelectorAll('.bw');w[w.length-1].select()}
function bandDrop(i){const B=wholeBands();B.splice(i,1);B[0][0]=-99;setBands(B)}
// ---- activities: which ones to look for, and the limits each one has to meet ----
let actEd='';
const ownRow=(j,x)=>`<div class="ar1">${sw_((j?'job:':'act:')+x.k,!(j?S.job:S.act).off.includes(x.k),icoI(x.ic,24)+x.n)}<button class="lm" data-own="edit:${j}${x.k}" aria-label="Change ${x.n}">Change</button></div>`;
const limShow=(f,v)=>LIM[f][1]=='°'?dg(v):v,limUnit=f=>LIM[f][1]=='°'?DC():LIM[f][1];
function limRow(k,f,v){const two=Array.isArray(v),[t]=LIM[f],n=(i,x)=>`<input type="number" inputmode="numeric" value="${limShow(f,x)}" data-lim="${k}.${f}.${i}" aria-label="${t}${two?i?', most':', least':''}">`;return `<div class="lmr"><span>${k=='ski'&&f=='p'?'Chance of rain up to':t}</span>${two?`${n(0,v[0])}<em>to</em>${n(1,v[1])}`:n(0,v)}<u>${limUnit(f)}</u></div>`}
function actFold(){
  const all=sw_('acts',S.act.show,'<b>Show activity icons</b>');if(!S.act.show)return all+'<p>Off on every screen. Your choices and limits are kept for when you turn it back on.</p>';
  return `${all}${sw_('g7',S.act7,'Icons on the 7 days table')}<p>Icons show on 24 hours, 5 days, 7 days and My page when the weather suits them. Tap Limits to change what counts as good.</p>${ownBar(0)}${ownList(0,ACT.filter(a=>a.own).map(a=>ownRow(0,a)).join(''))}${ACT.filter(a=>!a.own).map(a=>{const r=rules(S.act,a.k),open=actEd==a.k,own=!!S.act.lim[a.k];
   return `<div class="ar1" data-row="${a.k}">${sw_('act:'+a.k,!S.act.off.includes(a.k),`${actI(a,24)}${a.n}`)}<button class="lm" data-lims="${a.k}" aria-expanded="${open}" aria-label="Limits for ${a.n}">Limits</button></div>${open?`<div class="lims">${Object.keys(LIM).filter(f=>a[f]!=null).map(f=>limRow(a.k,f,r[f])).join('')}${a.when?`<p>${a.when}</p>`:''}${a.k=='ski'&&M?`<p id="sn">${snowSay(M.gnd,nowMs(),r.back)}</p>`:''}${a.no?`<p>${a.no}</p>`:''}<button class="wide" data-limr="${a.k}"${own?'':' hidden'}>Put back the starting limits</button></div>`:''}`}).join('')}
  <div class="lmr all"><span>Air quality up to, for all of them</span><input type="number" inputmode="numeric" value="${S.act.air}" data-lim="air" aria-label="Air quality up to, for all of them"></div><p>All but stargazing need daylight, and thunderstorms or an official storm warning rule everything out.</p>`}
// a typed limit is kept within reason, and the two ends of a range can't cross. The sheet isn't drawn again, so moving from box to box is smooth
function limChange(e){
  const [k,f,i]=e.dataset.lim.split('.'),raw=e.value.trim()===''?NaN:Math.round(+e.value);
  if(k=='air'){if(Number.isFinite(raw))S.act={...S.act,air:Math.min(500,Math.max(0,raw))};e.value=S.act.air}
  else{const r=rules(S.act,k),two=Array.isArray(r[f]),was=two?r[f][i]:r[f];let v=was;
    if(Number.isFinite(raw)&&raw!=limShow(f,was)){v=LIM[f][1]=='°'?(i==1||f=='dew'?undg(raw+1)-1:undg(raw)):raw;v=Math.min(LIM[f][3],Math.max(LIM[f][2],v));if(two)v=i==0?Math.min(v,r[f][1]):Math.max(v,r[f][0])}
    S.act=cleanAct({...S.act,lim:{...S.act.lim,[k]:{...S.act.lim[k],[f]:two?r[f].map((x,j)=>j==i?v:x):v}}});e.value=limShow(f,v);const b=e.closest('.lims').querySelector('[data-limr]');if(b)b.hidden=!S.act.lim[k]}
  save();draw()}
// ---- editing a page: switches for its parts and, on My page, their order ----
let SH='set';
function editSheet(p){
  const my=p==MY,L=my?S.ord.map(k=>PARTS.find(x=>x[0]==k)):partsOf(p),has=my?onMy:on,n=shape()=='desk'&&p<3?'Forecast':TABS[p];
  return `<div class="sheet"><h2>Edit ${n}<button class="ib" data-do="close" aria-label="Close">${I.x}</button></h2><p class="cap up">${my?'Turn parts on or off. To move one, drag its two lines or tap the arrow.':'Turn parts of this page on or off. My page keeps its own list.'}</p>
  <div class="el">${L.map(([k,t],i)=>`<div class="er" data-id="${k}">${my?`<button class="gr" data-grip="${k}" aria-label="Drag ${t}">${I.gr}</button><button class="mv" data-up="${k}" aria-label="Move ${t} up"${i?'':' disabled'}>${I.up}</button>`:''}${sw_((my?'my:':'at:')+k,has(k),t)}</div>`).join('')}</div>
  ${my&&!S.first?`<div class="fold">${sw_('home',S.home,'Open the app on My page')}</div>`:''}<button class="wide" data-do="partReset">${my?'Put back the usual order':'Show everything'}</button><button class="wide dn" data-do="close">Done</button></div>`;
}
// ---- jobs around the house: which ones, from what limit, and ticking them off ----
const doneNow=()=>{const p=id(here())+'|',o={};for(const k in S.done)if(k.startsWith(p))o[k.slice(p.length)]=S.done[k];return o},houseNow=()=>house(M,S.job,doneNow(),S.undo&&S.undo.p==id(here())?S.undo.t:'');
function tickOff(k){
  const p=id(here())+'|',ms=nowMs();
  if(k=='undo'){if(S.undo){S.done={...S.done};if(S.undo.was)S.done[p+S.undo.k]=S.undo.was;else delete S.done[p+S.undo.k];S.undo=null}}
  else{const j=jobsLeft(M,S.job,doneNow()).find(j=>j.k==k);if(!j)return;S.undo={p:id(here()),k,t:j.t,was:S.done[p+k]};S.done=Object.fromEntries(Object.entries(S.done).filter(([,v])=>v>ms-864e5));S.done[p+k]=jobUntil(j,ms)}
  save();draw()}
const jobFold=()=>{const all=sw_('jobs',S.job.show,'<b>Show house and yard jobs</b>');if(!S.job.show)return all+'<p>Off on every screen. Your choices and limits are kept for when you turn it back on.</p>';return `${all}<p>They show on 24 hours and My page when the weather calls for them.</p>${ownBar(1)}${ownList(1,JOBS.filter(j=>j.own).map(j=>ownRow(1,j)).join(''))}${JOBS.filter(j=>!j.own).map(j=>`<div class="ar1">${sw_('job:'+j.k,!S.job.off.includes(j.k),`${jobI(j,24)}${j.n}`)}</div>`).join('')}${Object.keys(JLIM).map(f=>{const [t,u]=JLIM[f],v=jobLim(S.job,f);return `<div class="lmr"><span>${t}</span><input type="number" inputmode="decimal" step="any" value="${u=='°'?dg(v):v}" data-jlim="${f}" aria-label="${t}"><u>${u=='°'?DC():u}</u></div>`}).join('')}`};
function jobChange(e){const f=e.dataset.jlim,deg=JLIM[f][1]=='°',raw=e.value.trim()===''?NaN:+e.value,was=jobLim(S.job,f);if(Number.isFinite(raw)&&raw!=(deg?dg(was):was))S.job=cleanJob({...S.job,lim:{...S.job.lim,[f]:deg?undg(Math.round(raw)+1)-1:raw}});const v=jobLim(S.job,f);e.value=deg?dg(v):v;save();draw()}
function about(p){const L=(p==MY?S.ord.filter(onMy):partsOf(p<3&&shape()=='desk'?0:p).map(x=>x[0]).filter(on)).filter(k=>k!='jobs'||S.job.show).flatMap((k,i,A)=>k==TEMPS.find(x=>A.includes(x))?[k,'adj']:[k]),q=dlg();SH='info';q.setAttribute('aria-label','About this page');q.innerHTML=aboutSheet(M,L,{act:S.act,act7:S.act7,icons:actsOn(S.act).length>0,off:alerts().filter(a=>!a.air).length,airW:alerts().some(a=>a.air&&!a.ice),iceW:alerts().some(a=>a.ice)});if(!q.open)q.showModal();q.querySelector('.sheet').scrollTop=0}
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
function sheet(msg=''){
  return `<div class="sheet"><h2>Settings<button class="ib" data-do="close" aria-label="Close settings">${I.x}</button></h2>
  <div class="fold"><h3>Places</h3>${S.places.map((p,i)=>`<div class="pl2${i==S.at?' on':''}"><button data-place="${i}"><b>${p.me?I.pin:''}${esc(p.name||p.zip||'Your location')}</b><span>${p.me?'My location':esc(p.zip||'')}</span></button>${S.places.length>1?`<button class="rm" data-rm="${i}" aria-label="Remove ${esc(p.name||p.zip||'your location')}">Remove</button>`:''}</div>`).join('')}
  ${FORM}${LOC}<div class="msg" role="status">${msg}</div></div>
  <div class="fold"><h3>Temperature</h3>${sw_('c',S.c,'Show in Celsius')}</div>
  <div class="fold"><h3>Light or dark</h3>${pick('look',S.look,[['auto','Automatic'],['light','Light'],['dark','Dark']],'Light or dark')}<p>${S.look=='auto'?'Automatic follows your device.':'Stays this way, whatever your device does.'}</p></div>
  ${fold('amt','Rain and snow amounts',S.amt.rain&&S.amt.snow?'Both':S.amt.rain?'Rain':S.amt.snow?'Snow':'Off',`<p>Inches for each day, and bars for the next ${HRS} hours. Each one shows only when some is coming, so summer has rain and winter has mostly snow.</p>${sw_('rain',S.amt.rain,'Inches of rain')}${sw_('snow',S.amt.snow,'Inches of snow')}`)}
  ${fold('act','Activities',S.act.show?`${ACT.length-S.act.off.length} of ${ACT.length} on`:'All off',actFold())}
  ${fold('jobs','House and yard jobs',S.job.show?`${JOBS.length-S.job.off.length} of ${JOBS.length} on`:'All off',jobFold())}
  ${fold('warn','The app’s own warnings',S.warn.ice&&S.warn.air?'Both':S.warn.ice?'Ice':S.warn.air?'Air':'Off',`<p>Official warnings always show, and always come first. These two are the app’s own, worked out from the forecast.</p>${sw_('w:ice',S.warn.ice,'Possible ice')}<p>For the next 2 days: rain, or a thaw with snow around, and then ${dgs(32)} or colder within 12 hours. It can’t see the ground, so no ice warning doesn’t mean the ground is clear.</p>${sw_('w:air',S.warn.air,'Unhealthy air')}<p>When the air quality index is over 100 in the next ${HRS} hours.</p>`)}
  ${fold('feels','How “feels like” works','Wind, sun, humidity',`<p>The big temperatures are weather.gov’s own. “Feels like” is worked out here.</p><p><b>Wind:</b> the wind chill chart up to ${dgs(50)}, easing to ${CELS?'about 2':3}° off by ${dgs(80)} in wind over 7 mph.</p><p><b>Sun:</b> over freezing, daytime sun adds up to ${CELS?'about 3':5}°, less with more cloud.</p><p><b>Humidity:</b> counts a little more with each degree over ${dgs(50)}. From ${dgs(80)} it is the official heat index.</p>`)}
  ${fold('bands','Temperature words and colors',S.bands?'Changed':'Default',bandFold())}
  ${fold('wbands','Wind bands',S.wb?'Changed':'Default',stepFold('w'))}
  ${fold('sbands','Cloud cover bands',S.sb?'Changed':'Default',stepFold('s'))}
  ${fold('tabs','Tabs and pages',S.noTab.length?`${6-S.noTab.length} of 6 showing`:'All showing',`${sw_('first',S.first,'My page as the first tab')}${sw_('ed',S.ed,'Edit buttons on the pages')}<p>${S.first?'The app opens on My page. ':''}${S.ed?'Hold an edit button for 2 seconds to use it.':'With the buttons hidden, tap Edit here instead.'}</p><p>Turn off a tab you don’t use, or tap Edit to choose what it holds.</p>${tabOrder().map(i=>`<div class="ar1">${sw_('tab:'+i,!S.noTab.includes(i),TABS[i])}${partsOf(i).length>1?`<button class="lm" data-edit="${i}" aria-label="Edit ${TABS[i]}">Edit</button>`:''}</div>`).join('')}`)}
  ${aboutRow()}${fullRow()}
  <div class="fold"><p>Forecast from weather.gov, the National Weather Service. Air quality is the Copernicus (CAMS) forecast from <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>, one number for each area about 28 miles wide, so it can miss smoke from something close by. Snow on the ground comes from the Regional Climate Centers’ weather stations and Open-Meteo. Air pressure ahead and cloud heights come from NOAA’s computer models, through Open-Meteo (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>). UV is from the Copernicus (CAMS) forecast too. Normals and records come from the Regional Climate Centers. Fronts, severe storm risk and the satellite picture are NOAA’s. Radar pictures and airport readings, the ones behind the big number too, come from Iowa State University and weather.gov, and the star map from d3-celestial. The i on each page lists the sources for that page. This device remembers your places.</p></div></div>`}
// ---- full screen: browsers only allow it from a tap, so the first tap after opening does it. iPhones allow it only from the home screen ----
const canFull=()=>!!document.fullscreenEnabled,isFull=()=>!!document.fullscreenElement,home=()=>navigator.standalone===true||matchMedia('(display-mode: fullscreen)').matches&&!isFull();
let armed=!SNAP&&S.full&&canFull()&&!home();
function goFull(on,say){armed=false;const no=()=>{if(say)toast('This browser didn’t allow full screen')};try{const p=on?document.documentElement.requestFullscreen({navigationUI:'hide'}):document.exitFullscreen();if(p&&p.catch)p.catch(no)}catch{no()}}
function fullRow(){
  if(SNAP)return '';const row=(sum,more)=>`<div class="fold"><h3>Full screen<span>${sum}</span></h3>${more}</div>`;
  if(home())return row('On','<p>You opened it from your home screen, so it already fills the screen.</p>');
  if(canFull())return row(S.full?'On, from your first tap':'Off when the app opens',`<button class="wide" data-do="full">${isFull()?'Leave full screen':'Go full screen'}</button>`);
  return row('From your home screen','<p>In Safari, tap Share, then Add to Home Screen. Opened from that icon, it has no browser bars.</p>');
}
let found=[];
async function find(q){
  if(/^\d{5}$/.test(q)){ // zip codes come from the app's own list, one small file for each first digit: the other four digits, then the place in hundredths of a degree
    const r=await fetch(`zips/${q[0]}.bin`);if(!r.ok)throw new Error(r.status);const D=new DataView(await r.arrayBuffer()),n=+q.slice(1);
    for(let i=0;i<D.byteLength;i+=6)if(D.getUint16(i)==n)return [{zip:q,name:'',lat:D.getInt16(i+2)/100,lon:D.getInt16(i+4)/100}];
    throw Object.assign(new Error('no zip'),{stop:1})}
  const [town,st]=q.split(',').map(x=>x.trim()),r=await get(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(town)}&count=20&language=en&format=json&countryCode=US`);
  return (r.results||[]).filter(x=>/^PPL/.test(x.feature_code)&&(!st||x.admin1.toLowerCase().startsWith(st.toLowerCase())||ST[st.toUpperCase()]==x.admin1)).slice(0,5).map(x=>({zip:'',name:`${x.name}, ${Object.keys(ST).find(k=>ST[k]==x.admin1)||x.admin1}`,county:x.admin2||'',lat:x.latitude,lon:x.longitude}));
}
const ST=Object.fromEntries('AL Alabama,AK Alaska,AZ Arizona,AR Arkansas,CA California,CO Colorado,CT Connecticut,DE Delaware,DC District of Columbia,FL Florida,GA Georgia,HI Hawaii,ID Idaho,IL Illinois,IN Indiana,IA Iowa,KS Kansas,KY Kentucky,LA Louisiana,ME Maine,MD Maryland,MA Massachusetts,MI Michigan,MN Minnesota,MS Mississippi,MO Missouri,MT Montana,NE Nebraska,NV Nevada,NH New Hampshire,NJ New Jersey,NM New Mexico,NY New York,NC North Carolina,ND North Dakota,OH Ohio,OK Oklahoma,OR Oregon,PA Pennsylvania,RI Rhode Island,SC South Carolina,SD South Dakota,TN Tennessee,TX Texas,UT Utah,VT Vermont,VA Virginia,WA Washington,WV West Virginia,WI Wisconsin,WY Wyoming'.split(',').map(x=>[x.slice(0,2),x.slice(3)]));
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
let hOff;const heatTap=(m,e)=>{const B=[...m.querySelectorAll('[data-hb]')],far=b=>{const r=b.getBoundingClientRect();return (r.x+r.width/2-e.clientX)**2+(r.y+r.height/2-e.clientY)**2},b=B.includes(e.target)?e.target:B.reduce((a,x)=>far(x)<far(a)?x:a);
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
