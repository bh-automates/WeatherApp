// ---- the app ----
const SNAP=window.SNAP||null,KEY='bh-weather-v1';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(){try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return {}}},set(v){try{localStorage.setItem(KEY,JSON.stringify(v))}catch{}}};
const saved=store.get(),S={places:Array.isArray(saved.places)&&saved.places.length?saved.places:[],at:saved.at||0,tab:0,sel:null,busy:false,err:false,data:saved.data||{},full:saved.full!==false,xl:saved.xl!==false,face:[0,45,90,135,180,225,270,315].includes(saved.face)?saved.face:0,al:saved.al||{},frame:0,moon:0,dark:0};
if(S.at>=S.places.length)S.at=0;
const here=()=>S.places[S.at],id=p=>p.lat+','+p.lon,save=()=>store.set({places:S.places,at:S.at,data:S.data,full:S.full,xl:S.xl,face:S.face,al:S.al});
const nowMs=()=>SNAP?SNAP.now:Date.now();
const get=async u=>{for(let i=0;;i++){const c=new AbortController(),t=setTimeout(()=>c.abort(),15e3);try{const r=await fetch(u,{signal:c.signal});if(r.ok)return await r.json();if(r.status==404)throw Object.assign(new Error('not found'),{stop:1});throw new Error(r.status)}catch(e){if(e.stop||i>=2)throw e;await new Promise(z=>setTimeout(z,700*(i+1)))}finally{clearTimeout(t)}}};
async function load(p){
  const pt=(await get(`https://api.weather.gov/points/${(+p.lat).toFixed(4)},${(+p.lon).toFixed(4)}`)).properties,grid=await get(pt.forecastGridData);
  const tz=pt.timeZone,fresh=hoursFrom(grid,tz);if(!fresh.length)throw new Error('empty');
  // keep the hours of today that weather.gov has already dropped, from the last copy on this device
  const old=S.data[id(p)],first=fresh[0].ms,today=zoned(tz)(Date.now()).d,keep=old?old.hours.filter(x=>x.ms<first&&x.d==today):[];
  const c=pt.relativeLocation&&pt.relativeLocation.properties;
  return {hours:keep.concat(fresh),tz,lat:+p.lat,lon:+p.lon,at:Date.now(),city:c?`${c.city}, ${c.state}`:''};
}
async function refresh(){
  if(S.busy||SNAP||!here())return;S.busy=true;const p=here();draw();
  if(p.me)await follow(p);
  checkAlerts();if(S.tab==3)loadRadar();
  try{S.data[id(p)]=await load(p);S.err=false;if(!p.name)p.name=S.data[id(p)].city;const ids=S.places.map(id);for(const k in S.data)if(!ids.includes(k))delete S.data[k];for(const k in S.al)if(!ids.includes(k))delete S.al[k];save()}catch(e){S.err=e&&e.stop?'far':true;console.warn("forecast:",e&&e.message)}
  S.busy=false;draw();if(p!==here())refresh();
}
// ---- warnings are asked for on their own, every few minutes, so a failed forecast can't hide them ----
let asking='';
async function checkAlerts(){
  const p=here(),k=p&&id(p);if(!p||SNAP||asking==k)return;asking=k;const o=S.al[k]||{L:[],at:0};
  try{S.al[k]={L:alertList(await get(`https://api.weather.gov/alerts/active?point=${+(+p.lat).toFixed(4)},${+(+p.lon).toFixed(4)}`)),at:Date.now()}}catch(e){S.al[k]={...o,err:1}}
  if(asking==k)asking='';if(S.places.some(x=>id(x)==k))save();else delete S.al[k];draw();
}
const alerts=()=>{const a=here()&&S.al[id(here())];return a?a.L.filter(x=>!x.off||x.off>nowMs()):[]},unsure=()=>{const a=here()&&S.al[id(here())];return !!(a&&a.err&&nowMs()-a.at>15*6e4)};
// ---- radar: fetched only when its tab is open, and again every ten minutes while it is ----
const RD={F:[],at:0,busy:false,err:false};let play=0;
async function loadRadar(force){
  if(SNAP||RD.busy||!here()||!covers(here())||(!force&&nowMs()-RD.at<10*6e4))return;RD.busy=true;const ms=nowMs();
  try{const [run,seen]=await Promise.all([radarRun(),radarSeen()]);RD.F=radarFrames(run,ms,seen);RD.at=ms;RD.err=false}catch{RD.err=true}
  RD.busy=false;if(S.frame>=RD.F.length)S.frame=0;draw();
}
const halt=()=>{clearInterval(play);play=0};
function frame(i){S.frame=i;const m=document.querySelector('.map'),f=RD.F[i];if(!m||!f)return;m.querySelectorAll('.fr').forEach((x,k)=>x.classList.toggle('on',k==i));m.querySelector('.tag').textContent=radarTag(f,M.src.tz);document.querySelector('.leg').outerHTML=legend(f);document.querySelectorAll('[data-frame]').forEach((b,k)=>b.classList.toggle('on',k==i));shown=view()}
function radar(L){
  const p=here(),none=(t,b='')=>`<section><h2>Radar, next 6 hours</h2><p>${t}</p>${b}</section>`;
  if(SNAP)return none('Radar works once the app has its own address.');
  if(!covers(p))return none('This radar covers the lower 48 states only.');
  const old=nowMs()-RD.at>40*6e4;
  if(!RD.F.length||old)return none(RD.err&&!RD.busy?'The radar service didn’t answer.':'Getting the radar…',RD.err&&!RD.busy?'<button class="wide" data-do="radar">Try again</button>':'');
  const r=x=>Math.round(x),bar=alerts().length?1:0,w=L=='desk'?[860,r(max([440,min([760,G.H-90-bar*62])]))]:L=='side'?[r(G.W*.41),max([240,r(G.H-68-bar*50)])]:(q=>[q,min([q,r(max([300,G.H-330-bar*56]))])])(r(min([innerWidth,640]))-24);
  return radarView(M,p,RD.F,min([S.frame,RD.F.length-1]),w[0],w[1],M.src.tz);
}
const at='viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
const I={re:`<svg ${at}><path d="M20 11a8 8 0 0 0-14.6-3.6L4 9M4 4v5h5M4 13a8 8 0 0 0 14.6 3.6L20 15M20 20v-5h-5"/></svg>`,sh:`<svg ${at}><path d="M12 15V3M8 7l4-4 4 4M5 12v8h14v-8"/></svg>`,se:`<svg ${at}><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2.2"/><circle cx="8" cy="17" r="2.2"/></svg>`,x:`<svg ${at}><path d="M6 6l12 12M18 6L6 18"/></svg>`,
 pin:`<svg ${at} class="pin"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/></svg>`,
 tabs:[`<svg ${at}><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 3v4.5M21 12h-4.5M12 21v-4.5M3 12h4.5"/></svg>`,`<svg ${at}><path d="M5 20v-8M12 20V5M19 20v-11"/></svg>`,`<svg ${at}><path d="M4 5h16v14H4zM4 10h16M4 14.5h16M10 5v14M15 5v14"/></svg>`,`<svg ${at}><circle cx="12" cy="12" r="9"/><path d="M12 12 18 6M12 7.5A4.5 4.5 0 1 0 16.5 12"/><circle cx="12" cy="12" r=".6"/></svg>`,`<svg ${at}><path d="M15.5 14.5A7 7 0 0 1 9 4.6a7.6 7.6 0 1 0 10 9 7 7 0 0 1-3.5.9ZM18 3v4M16 5h4"/></svg>`]};
let M=null;
const stamp=ms=>{const q=zoned(M?M.src.tz:Intl.DateTimeFormat().resolvedOptions().timeZone)(ms),t=clock(q.h+q.m/60);return q.d==(M?M.nd:q.d)?t:`${day(q.d)}, ${t}`};
const FORM='<form class="add"><input name="q" placeholder="Zip code or town" aria-label="Zip code or town" autocomplete="off"><button>Add</button></form>';
const LOC=`<button class="wide" data-do="locate">${I.pin}Use my location</button>`;
const TABS=['24 hours','5 days','7 days','Radar','Sky'];
function view(){
  mk=0;
  if(!here())return `<main class="load hi"><h1>Weather</h1><p>Type your zip code to start. This device will remember it.</p>${FORM}${LOC}<div class="msg" role="status"></div></main>`;
  const p=here(),src=S.data[id(p)];M=src?model(src,nowMs(),S.xl):null;
  if(M&&S.sel!=null){const i=M.n24.findIndex(x=>x.ms==S.selMs);S.sel=i<0?null:i} // a tapped hour stays the same hour as time moves on
  const old=src&&nowMs()-src.at>3*36e5;
  const L=shape(),dt=L=='desk'&&M?`<div class="dt" role="group" aria-label="Views">${[['Forecast',0],['Radar',3],['Sky',4]].map(([n,i])=>`<button data-tab="${i}" class="${(S.tab<3?0:S.tab)==i?'on':''}">${n}</button>`).join('')}</div>`:'';
  const head=`<header><button class="pl" data-do="settings" aria-label="Change place"><b>${p.me?I.pin:''}${esc(p.name||p.zip||'Your location')}</b><span>${S.xl?'Excel temps, ':esc(p.zip?p.zip+', ':'')}${S.busy?'updating…':src?'updated '+stamp(src.at):'not loaded yet'}</span></button>${dt}<button class="ib${S.busy?' spin':''}" data-do="refresh" aria-label="Refresh">${I.re}<span class="lb">Refresh</span></button><button class="ib" data-do="share" aria-label="Share a picture">${I.sh}<span class="lb">Share</span></button><button class="ib" data-do="settings" aria-label="Settings">${I.se}<span class="lb">Settings</span></button></header>`;
  if(!M)return head+`<main class="load">${S.busy?'Getting the forecast from weather.gov…':`<div>${S.err=='far'?'weather.gov has no forecast for this spot. It covers the United States only.':S.err?'weather.gov didn’t answer. Check your connection, then try again.':'No forecast on this device yet.'}</div><button data-do="refresh">Try again</button>`}</main>`;
  const warn=SNAP?`<div class="warn">${esc(SNAP.note)}</div>`:S.err?`<div class="warn">weather.gov isn’t answering right now. This is the forecast from ${stamp(src.at)}. ${unsure()?'Storm warnings can’t be checked either. ':''}Tap refresh to try again.</div>`:old&&!S.busy?`<div class="warn">This forecast is from ${stamp(src.at)}. Tap refresh for a new one.</div>`:unsure()?'<div class="warn">weather.gov isn’t answering about storm warnings right now, so none are shown.</div>':'';
  const bar=alertBar(alerts(),nowMs(),src.tz),say=`<div class="say">${M.line}</div>`,W=`<div id="wh">${wheel(M,S.sel)}</div>`;
  const nav=`<nav aria-label="Views">${TABS.map((x,i)=>`<button data-tab="${i}" class="${i==S.tab?'on':''}"${i==S.tab?' aria-current="page"':''}>${I.tabs[i]}${x}</button>`).join('')}</nav>`;
  const top=bar+warn,where={lat:src.lat,lon:src.lon},ms=Math.floor(nowMs()/6e4)*6e4,sky=()=>moonView(ms,where,src.tz,S.moon)+skyView(M,ms,where,src.tz,{t:S.dark,face:S.face});
  if(L=='desk'&&S.tab>2)return head+top+(S.tab==3?`<main class="radv">${radar(L)}</main>`:`<main class="skyv">${sky()}</main>`);
  if(L=='desk')return head+top+say+`<main class="d3"><div>${five(M)}${curves(M,500,84,56)}</div>${seven(M)}<div><section><h2>Next 24 hours</h2>${W}${key()}</section>${today(M)}</div></main>`;
  if(L=='side')return nav+[()=>`<main class="v0">${W}<div class="col">${head+top+say+today(M)}</div></main>`,()=>`<main class="v1">${head+top}<div class="two">${five(M)}${curves(M,380,50,34)}</div></main>`,()=>`<main class="v2">${head+top+seven(M)}</main>`,()=>`<main class="radv">${head+top+radar(L)}</main>`,()=>`<main>${head+top}<div class="skyv">${sky()}</div></main>`][S.tab]();
  return head+top+[()=>say+`<main>${W}${key()}${today(M)}</main>`,()=>`<main>${five(M)}${curves(M)}</main>`,()=>`<main>${seven(M)}</main>`,()=>`<main class="radv">${radar(L)}</main>`,()=>`<main>${sky()}</main>`][S.tab]()+nav;
}
// ---- one of three arrangements, sized to fill the screen: upright phone, sideways (phone, tablet, small window) and wide computer ----
const shape=()=>innerWidth>=1250&&innerHeight>=560?'desk':innerWidth>=560&&innerWidth>innerHeight*1.2?'side':'phone';
const G={H:844,W:390};
function fit(){
  const w=innerWidth,h=innerHeight,L=shape(),lim=(x,a,b)=>Math.max(a,Math.min(b,x)),z=L=='desk'?lim(Math.min(w/1440,Math.max(h/898,.85)),.8,2):L=='side'?lim(Math.min(w/844,h/384),.75,1.6):1,R=document.documentElement,H=h/z,W=w/z;G.H=H;G.W=W;
  if(!R.style||!R.style.setProperty)return;
  for(const k of ['phone','side','desk'])R.classList.toggle(k,k==L);
  R.style.setProperty('--z',z.toFixed(3));R.style.setProperty('--H',H.toFixed(1)+'px');R.style.setProperty('--wh',Math.min(H-16,W*.455).toFixed(1)+'px');
}
let shown='',tabNow=-1;
function draw(){
  fit();const html=view();if(html===shown)return;shown=html;
  const el=document.getElementById('app'),f=document.activeElement,on=f&&el.contains&&el.contains(f)&&f.closest&&f.closest('[data-do],[data-tab],[data-face],[data-dark],[data-moon],[data-frame],[data-play],.wheel'),key=on&&['face','dark','moon','frame','play'].find(x=>on.dataset[x]!=null),k=on&&(key?`[data-${key}="${on.dataset[key]}"]`:on.dataset.do?`.${on.className.split(' ')[0]}[data-do="${on.dataset.do}"]`:on.dataset.tab?`[data-tab="${on.dataset.tab}"]`:'.wheel');
  const mn=tabNow==S.tab&&document.querySelector('main'),y=mn?mn.scrollTop:0;tabNow=S.tab;el.innerHTML=html;if(y)document.querySelector('main').scrollTop=y;if(document.querySelector('.map'))feed(el);if(k){const n=document.querySelector(k);if(n)n.focus({preventScroll:true})}
}
function sheet(msg=''){
  return `<div class="sheet"><h2>Settings<button class="ib" data-do="close" aria-label="Close settings">${I.x}</button></h2>
  <div class="fold"><h3>Places</h3>${S.places.map((p,i)=>`<div class="pl2${i==S.at?' on':''}"><button data-place="${i}"><b>${p.me?I.pin:''}${esc(p.name||p.zip||'Your location')}</b><span>${p.me?'My location':esc(p.zip||'')}</span></button>${S.places.length>1?`<button class="rm" data-rm="${i}" aria-label="Remove ${esc(p.name||p.zip||'your location')}">Remove</button>`:''}</div>`).join('')}
  ${FORM}${LOC}<div class="msg" role="status">${msg}</div></div>
  <div class="fold"><h3>Excel temperatures<span>${S.xl?'On':'Off'}</span></h3><p>${S.xl?'Each hour goes up 5%. Then add 3° under a mostly clear sky and 4° in humid air (over 70%), and take off 3° in wind over 7 mph. “Feels like” stays weather.gov’s.':'You’re seeing weather.gov’s own temperatures.'}</p><button class="wide" data-do="xl">${S.xl?'Use weather.gov’s temperatures':'Use my Excel adjustment'}</button></div>
  <div class="fold"><h3>Your temperature words</h3><p>Same words and colors as the Excel app</p><div class="bands">${TEMP.map((b,i)=>`<span style="background:${b[2]};color:${inkOn(b[2])}"><b>${b[1]}</b>${i?Math.ceil(b[0])+'°+':'10° or less'}</span>`).join('')}</div></div>
  ${fullRow()}
  <div class="fold"><h3>Light or dark<span>Follows your device</span></h3></div>
  <div class="fold"><p>Forecast from weather.gov, the National Weather Service. Radar pictures come from Iowa State University, and the star map from d3-celestial. This device remembers your places.</p></div></div>`}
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
  if(/^\d{5}$/.test(q)){const r=await get('https://api.zippopotam.us/us/'+q),x=r.places[0];return [{zip:q,name:'',lat:+x.latitude,lon:+x.longitude,alt:`${x['place name']}, ${x['state abbreviation']}`}]}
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
const toast=t=>{document.querySelectorAll('.toast').forEach(x=>x.remove());const d=document.createElement('div');d.className='toast';d.setAttribute('role','status');d.textContent=t;document.body.append(d);setTimeout(()=>d.remove(),4000)};
// ---- share: one picture with the sentence, the wheel and the 5 days ----
function card(){
  const css=document.getElementById('css').textContent,v=k=>`var(--${k})`,T=(x,y,s,t,o='')=>`<text x="${x}" y="${y}" font-size="${s}" ${o}>${t}</text>`,b='font-weight="700"',mid='text-anchor="middle"',g=`fill="${v('mid')}"`;
  const words=M.line.split(' ');let lines=[''];const A0=alerts();if(A0.length)lines=[A0[0].event+', '+endWords(A0[0],nowMs(),M.src.tz,1).replace(/^[A-Z]/,x=>x.toLowerCase()),''];words.forEach(w=>{if((lines[lines.length-1]+' '+w).length>44)lines.push(w);else lines[lines.length-1]=(lines[lines.length-1]+' '+w).trim()});
  const D=M.days.slice(0,5).filter(Boolean),hi=max(D.map(x=>x.hi)),lo=min(D.map(x=>x.lo)),y0=1130+lines.length*40;
  const cols=D.map((x,i)=>{const c=band(x.hi),h=90+(x.hi-lo)/Math.max(hi-lo,1)*70,X=40+i*146,k=inkOn(c[2]);return T(X+67,y0-178,24,i?day(x.d):'Today',`${b} ${mid} fill="${v('ink')}"`)+`<rect x="${X}" y="${y0-h}" width="134" height="${h}" rx="8" fill="${c[2]}"/>`+T(X+67,y0-h+46,44,x.hi+'°',`${b} ${mid} fill="${k}"`)+T(X+67,y0-14,26,x.lo+'°',`${mid} fill="${k}"`)+T(X+67,y0+34,22,(x.popD==null?x.popN:Math.max(x.popD,x.popN||0))+'% rain/snow',`${mid} ${g}`)}).join('');
  const H=y0+60;return {w:800,h:H,svg:`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="${H}" viewBox="0 0 800 ${H}" class="${document.documentElement.className}" font-family="Carlito,Calibri,sans-serif"><style>${css}</style><rect width="800" height="${H}" fill="${v('bg')}"/>${T(40,66,42,esc(here().name),`${b} fill="${v('ink')}"`)}${T(40,100,24,`${day(M.nd)}, ${clock(M.nh)}. Forecast from weather.gov${M.xl?', Excel temps':''}`,g)}${lines.map((l,i)=>T(40,150+i*40,34,l,`${b} fill="${v('ink')}"`)).join('')}${wheel(M,null).replace('<svg class="wheel"',`<svg class="wheel" x="40" y="${130+lines.length*40}" width="720" height="720" style="width:720px;height:720px;max-width:none"`)}${cols}</svg>`};
}
async function share(){
  if(!M)return;if(SNAP){toast('Sharing works once the app has its own address');return}
  try{const c=card(),img=new Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(c.svg)});
    const k=document.createElement('canvas');k.width=c.w*2;k.height=c.h*2;const x=k.getContext('2d');x.scale(2,2);x.drawImage(img,0,0,c.w,c.h);
    const blob=await new Promise(r=>k.toBlob(r,'image/png')),f=new File([blob],'weather.png',{type:'image/png'});
    if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f],title:'Weather for '+here().name});
    else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='weather.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5e3);toast('Picture saved to your downloads')}
  }catch(e){if(e&&e.name=='AbortError')return;toast('That picture didn’t work. Try once more.')}
}
// ---- tabs: tap one, or swipe sideways. A swipe has to be quick and mostly level, so scrolling and taps on the wheel stay as they are,
// and one that starts at the very edge is left to the phone's own back gesture ----
function go(i,from=0){if(i<0||i>=TABS.length||i===S.tab)return;halt();S.tab=i;S.sel=null;S.moon=S.dark=S.frame=0;draw();if(i==3)loadRadar();scrollTo(0,0);const m=document.querySelector('main');if(from&&m&&m.animate&&!matchMedia('(prefers-reduced-motion:reduce)').matches)m.animate([{transform:`translateX(${from*48}px)`,opacity:.3},{transform:'none',opacity:1}],{duration:170,easing:'ease-out'})}
let sw=null;
function swipes(el){
  el.addEventListener('touchstart',e=>{const t=e.touches[0],edge=28;sw=e.touches.length==1&&M&&!dlg().open&&shape()!='desk'&&!(window.visualViewport&&visualViewport.scale>1.05)&&t.clientX>edge&&t.clientX<innerWidth-edge?{x:t.clientX,y:t.clientY,at:Date.now()}:null},{passive:true});
  el.addEventListener('touchmove',e=>{if(sw&&e.touches.length>1)sw=null},{passive:true});
  el.addEventListener('touchcancel',()=>{sw=null},{passive:true});
  el.addEventListener('touchend',e=>{if(!sw)return;const t=e.changedTouches[0],x=t.clientX-sw.x,y=t.clientY-sw.y,ms=Date.now()-sw.at;sw=null;if(Math.abs(x)>50&&Math.abs(x)>2*Math.abs(y)&&ms<800){if(armed&&here())goFull(true);go(S.tab+(x<0?1:-1),x<0?1:-1)}},{passive:true});
}
function boot(){
  if(SNAP){const DEMO=SNAP.place;S.places=[DEMO];S.at=0;S.data={[id(DEMO)]:Object.assign({at:SNAP.now,lat:DEMO.lat,lon:DEMO.lon},SNAP.src)}}
  const mq=matchMedia('(prefers-color-scheme:dark)'),th=()=>{const t=document.documentElement.dataset.theme||new URLSearchParams(location.search).get('theme');document.documentElement.classList.toggle('dark',t?t=='dark':mq.matches)};th();mq.addEventListener('change',th);new MutationObserver(th).observe(document.documentElement,{attributeFilter:['data-theme']});
  const link=()=>{const i=['24','5','7','radar','sky'].indexOf(location.hash.slice(1).toLowerCase());if(i>=0)go(i)};link();addEventListener('hashchange',link);
  draw();refresh();
  addEventListener('resize',draw);swipes(document.getElementById('app'));
  const tick=()=>{if(!here())return;const d=S.data[id(here())];if(!d||nowMs()-d.at>20*6e4)refresh();else{const a=S.al[id(here())];if(!a||a.err||nowMs()-a.at>4.5*6e4)checkAlerts();if(S.tab==3)loadRadar();draw()}};
  setInterval(()=>{if(!document.hidden&&!dlg().open)tick()},6e4);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});addEventListener('online',()=>refresh());
  document.addEventListener('keydown',e=>{if(!e.target.closest||!e.target.closest('.wheel'))return;const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(d){e.preventDefault();S.sel=S.sel==null?(d>0?0:23):(S.sel+d+M.n24.length)%M.n24.length}else if(e.key=='Escape')S.sel=null;else return;rim();document.querySelector('.wheel').focus()});
  document.addEventListener('submit',async e=>{e.preventDefault();const q=e.target.elements.q.value.trim(),m=e.target.parentElement.querySelector('.msg');if(!q)return;if(SNAP){m.textContent='Adding a place works once the app has its own address.';return}m.textContent='Looking…';
    try{found=await find(q);if(!found.length)m.textContent='No match. Try a 5-digit zip code.';else if(found.length==1)add(found[0]);else m.innerHTML='Which one?'+found.map((p,i)=>`<div class="pl2"><button data-found="${i}"><b>${esc(p.name)}</b><span>${esc(p.county)}</span></button></div>`).join('')}catch(x){m.textContent=x.stop?'No match for that zip code.':'The lookup didn’t answer. Try again in a moment.'}});
  document.addEventListener('click',e=>{if(armed&&here()&&!dlg().open&&!e.target.closest('input,[data-do=share],[data-do=settings]'))goFull(true)},true);
  dlg().addEventListener('close',()=>{const b=document.querySelector('.ib[data-do=settings]');if(b)b.focus({preventScroll:true})});
  document.addEventListener('click',e=>{
    if(e.target===dlg()){dlg().close();return}
    const b=e.target.closest('button'),g=e.target.closest('.hr');
    if(g){S.sel=S.sel===+g.dataset.i?null:+g.dataset.i;rim();return}
    if(!b)return;const d=b.dataset;
    if(d.tab!=null)go(+d.tab);
    else if(d.frame!=null){halt();frame(+d.frame)}
    else if(d.play!=null){if(play)halt();else{let n=0;const T=RD.F.length;play=setInterval(()=>{frame((S.frame+1)%T);if(++n>=T*2)halt()},800)}}
    else if(d.face!=null){S.face=+d.face;save();draw()}
    else if(d.dark!=null){S.dark=+d.dark;draw()}
    else if(d.moon!=null){S.moon=+d.moon;draw()}
    else if(d.do=='radar')loadRadar(true);
    else if(d.do=='alerts'){const q=dlg();q.setAttribute('aria-label','Weather warnings');q.innerHTML=alertSheet(alerts(),nowMs(),M.src.tz);q.showModal()}
    else if(d.place!=null){S.at=+d.place;S.sel=null;save();dlg().close();S.err=false;draw();refresh()}
    else if(d.found!=null)add(found[+d.found]);
    else if(d.rm!=null){if(!b.classList.contains('sure')){b.classList.add('sure');b.textContent='Tap to remove'}else{const i=+d.rm,cur=here();S.places=S.places.filter((_,k)=>k!=i);S.at=Math.max(0,S.places.indexOf(cur));save();dlg().innerHTML=sheet();draw();refresh()}}
    else if(d.do=='settings'){dlg().setAttribute('aria-label','Settings');dlg().innerHTML=sheet();dlg().showModal()}
    else if(d.do=='close')dlg().close();
    else if(d.do=='full'){S.full=!isFull();save();dlg().close();goFull(S.full,true)}
    else if(d.do=='locate')locate(b.parentElement.querySelector('.msg'));
    else if(d.do=='xl'){S.xl=!S.xl;save();dlg().close();draw()}
    else if(d.do=='share')share();
    else if(d.do=='refresh'){if(SNAP)toast('Live refresh works once the app has its own address');else refresh()}
  });
  if('serviceWorker' in navigator&&!SNAP&&location.protocol=='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
}
if(typeof document!='undefined'&&document.getElementById('app'))boot();
