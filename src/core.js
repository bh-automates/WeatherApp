// ---- meaning of the numbers: the default temperature bands, until someone sets their own ----
const BASE=[[-99,'Subzero','#44546a'],[10.01,'Freezing','#4472c4'],[20.01,'Cold','#5b9bd5'],[30.01,'Chilly','#00a3dd'],[40.01,'Brisk','#92d050'],[50.01,'Refreshing','#00a14a'],[65.01,'Warmer','#ffc000'],[75.01,'Hot','#ed7d31'],[82.01,'Sweltering','#c00000'],[100,'Scorching','#7a0000']];
let TEMP=BASE,DARK=false,CELS=false;
// Celsius is only for showing: the forecast, 'feels like', bands and colors all stay in Fahrenheit. weather.gov's temperatures are whole Fahrenheit degrees, so nothing is lost
const toC=f=>(f-32)/1.8,dg=f=>CELS?Math.round(toC(f))+0:Math.round(f),dgs=(f,u='°')=>f==null?'–':dg(f)+u,DC=()=>CELS?'°C':'°';
// the lowest whole Fahrenheit degree that shows as this number, so a band starts just where its number first shows
const undg=v=>{if(!CELS)return v;let f=Math.floor((v-.5)*1.8+32)-1;while(Math.round(toC(f))<v)f++;return f};
const band=t=>TEMP.reduce((a,b)=>t>=b[0]?b:a);
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),lum=c=>rgb(c).map(v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0),ratio=(a,b)=>{const x=lum(a)+.05,y=lum(b)+.05;return x>y?x/y:y/x};
const own=c=>BASE.findIndex(b=>b[2]==c);
const inkOn=c=>own(c)<0?(ratio(c,'#1a1a1a')>=ratio(c,'#ffffff')?'#1a1a1a':'#fff'):['#92d050','#ffc000','#5b9bd5','#ed7d31'].includes(c)?'#1a1a1a':'#fff';
// a deeper shade of a band's color, for the hill inside its bar: clearly apart from the color, and dark enough for white numbers. With dark numbers a color too dark to deepen gets a lighter hill instead
const mix=(c,to,k)=>'#'+rgb(c).map(v=>Math.round(v+(to-v)*k).toString(16).padStart(2,'0')).join('');
function deep(c){const ink=inkOn(c)=='#fff'?'#ffffff':'#1a1a1a',go=to=>{let o=c;for(let k=.01;k<=.6;k+=.01){o=mix(c,to,k);if(ratio(o,c)>=1.27&&(ink=='#1a1a1a'||ratio(o,ink)>=4.5))break}return o},d=go(0);return ink=='#1a1a1a'&&ratio(d,ink)<4.5?go(255):d}
// quieter ink for what comes second inside a bar: mixed toward the bar's color by k, or by less where it would stop being easy to read (m: the least contrast)
const quiet=(ink,bg,k,m)=>{const to=rgb(bg),at=k=>'#'+rgb(ink).map((v,i)=>Math.round(v+(to[i]-v)*k).toString(16).padStart(2,'0')).join('');while(k>.005&&ratio(at(k),bg)<m)k-=.01;return at(Math.max(k,0))};
// the foot of a bar: the low in bold, and the day's highest dew point beside it, softer, each under a quiet label. The degree sign hangs a little, so the labels sit over the digits
const foot=(x,c)=>{const ink=inkOn(c)=='#fff'?'#ffffff':'#1a1a1a',bg=deep(c),l=`style="color:${quiet(ink,bg,.36,3.7)}"`;return `<div class="lw"><span><em ${l}>low</em><b>${dgs(x.lo)}</b></span><span style="color:${quiet(ink,bg,.24,4.1)}"><em ${l}>dew</em><b>${dgs(x.dew)}</b></span></div>`};
// a band's color as text on the page: a color someone picked is darkened or lightened until it can be read
function tint(b){const i=own(b[2]);if(i>=0)return `var(--t${i})`;const to=DARK?255:0;for(let k=0;k<1;k+=.05){const c=mix(b[2],to,k);if(ratio(c,DARK?'#1d2024':'#f3f4f5')>=4.5)return c}return DARK?'#ffffff':'#000000'}
// bands someone changed: whole degrees, lowest first, plain words. Anything odd in the saved copy is ignored
function cleanBands(a){if(!Array.isArray(a)||a.length<2||a.length>12)return null;const o=a.map((b,i)=>Array.isArray(b)?[i?Math.round(+b[0]):-99,String(b[1]).replace(/[<>&"]/g,'').trim().slice(0,14),String(b[2]).toLowerCase()]:[]);
  return o.every((b,i)=>b[1]&&/^#[0-9a-f]{6}$/.test(b[2])&&Number.isFinite(b[0])&&(!i||b[0]>o[i-1][0]))?o:null}
const wholeBands=()=>TEMP.map((b,i)=>[i?Math.ceil(b[0]):-99,b[1],b[2]]);
const rainLvl=p=>p>=60?3:p>=35?2:p>=10?1:0;
// ---- wind and cloud bands: four steps each, and the number where the second, third and fourth start. The defaults, until someone sets their own.
// Wind in mph: the wind ring of the clock darkens with each step, and two arrows show over the first number. Cloud in percent of the sky: the cloud ring, every sky icon and its word ----
const WIND0=[8,11,18],SKY0=[25,45,75];
let WINDB=WIND0,SKYB=SKY0;
const stepOf=(B,v)=>v>=B[2]?3:v>=B[1]?2:v>=B[0]?1:0,windLvl=w=>stepOf(WINDB,w),skyLvl=s=>stepOf(SKYB,s);
// a saved set of starts is kept only as three whole numbers that rise, from 1 to hi
const cleanStarts=(a,hi)=>Array.isArray(a)&&a.length==3&&a.every((v,i)=>Number.isInteger(v)&&v>=1&&v<=hi&&(!i||v>a[i-1]))?a.slice():null;
const SKY=['Clear','Open','Partly','Cloudy'];
const DEG={N:0,NNE:22.5,NE:45,ENE:67.5,E:90,ESE:112.5,SE:135,SSE:157.5,S:180,SSW:202.5,SW:225,WSW:247.5,W:270,WNW:292.5,NW:315,NNW:337.5};
// the four parts of a day. The afternoon ends with the season, by the month: 6 PM from September to February, 7 PM from March to May, 8 PM from June to August. The first two show their high, the last two their low
const AFTEND=[18,19,20,18];
const partsFor=d=>{const e=AFTEND[Math.floor(d.slice(5,7)%12/3)],h=e-12;return [['Morning','6am-12pm',6,12,'high'],['Afternoon',`12-${h}pm`,12,e,'high'],['Evening',`${h}pm-12am`,e,24,'low'],['Overnight','12-6am',0,6,'low']]};
const DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
// a value weather.gov left out stays null and shows as a dash, never as zero
const some=f=>a=>{a=a.filter(x=>x!=null);return a.length?f(a):null},avg=some(a=>a.reduce((x,y)=>x+y,0)/a.length),max=some(a=>Math.max(...a)),min=some(a=>Math.min(...a));
const val=(v,u='')=>v==null?'–':v+u;
const hr=(h,s)=>((h%12)||12)+(s?(h<12?'a':'p'):(h<12?' AM':' PM'));
const mode=some(a=>{const c={};a.forEach(x=>c[x]=(c[x]||0)+1);return Object.keys(c).sort((x,y)=>c[y]-c[x])[0]});
const day=d=>{const x=new Date(d+'T12:00Z');return DOW[x.getUTCDay()]+' '+x.getUTCDate()};
const Cap1=w=>w[0].toUpperCase()+w.slice(1);
const nextDate=d=>new Date(+new Date(d+'T12:00Z')+864e5).toISOString().slice(0,10);
function sun(date,lat,lon,off){ // sunrise and sunset in local decimal hours
  const r=Math.PI/180,n=Math.floor((new Date(date+'T12:00Z')-new Date(date.slice(0,4)+'-01-01T00:00Z'))/864e5)+1;
  const g=2*Math.PI/365*(n-1),eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g));
  const dec=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g);
  const ha=Math.acos(Math.cos(90.833*r)/(Math.cos(lat*r)*Math.cos(dec))-Math.tan(lat*r)*Math.tan(dec))/r;
  const noon=(720-4*lon-eq)/60+off;return [noon-ha/15,noon+ha/15];
}
const clock=x=>{if(!isFinite(x))return '–';let h=Math.floor(x),m=Math.round((x-h)*60);if(m==60){h++;m=0}return ((h%12)||12)+':'+String(m).padStart(2,'0')+(h<12?' AM':' PM')};
// humidity in percent from the dew point and the temperature
const humAt=(dew,t)=>{const e=f=>{const c=(f-32)/1.8;return Math.exp(17.625*c/(243.04+c))};return Math.min(100,100*e(dew)/e(t))};
// ---- feels like. The temperature shown is always weather.gov's own; only 'feels like' is worked out here ----
// wind chill, as in the chart: the National Weather Service gives it up to 50 degrees and for wind over 3 mph
const chill=(t,v)=>v>3&&t<=50?Math.min(t,35.74+.6215*t-35.75*v**.16+.4275*t*v**.16):t;
// the National Weather Service's heat index, the way its Weather Prediction Center works it out. rh is humidity in percent
function heatIndex(t,rh){const e=(t+.5*(t+61+(t-68)*1.2+rh*.094))/2;if(e<80)return e;
  let h=-42.379+2.04901523*t+10.14333127*rh-.22475541*t*rh-.00683783*t*t-.05481717*rh*rh+.00122874*t*t*rh+.00085282*t*rh*rh-.00000199*t*t*rh*rh;
  if(rh<13&&t<=112)h-=(13-rh)/4*Math.sqrt((17-Math.abs(t-95))/17);if(rh>85&&t<=87)h+=(rh-85)/10*(87-t)/5;return h}
// no jumps: the chart up to 50, easing to 3 off by 80; daytime sun grows from 32 to 50; humidity grows from 50 and is the heat index from 80. up: is the sun up
// wx is the wind before rounding: weather.gov's lightest steps are 2.3 and 3.45 mph, either side of the 3 mph where wind chill starts
const feelsRaw=(x,up)=>{const t=x.t,v=x.wx??x.wind,k=Math.max(0,Math.min(1,(80-t)/30)),d=v==null?0:50-chill(50,v),end=x.wind>7?3:0;
    const wind=t<=50?t-chill(t,v):end+(d-end)*k,sun=up&&t>32&&x.sky!=null?5*(1-x.sky/100)*Math.min(1,(t-32)/18):0,damp=x.hum==null||t<=50?0:t<80?(heatIndex(80,x.hum)-80)*(1-k):heatIndex(t,x.hum)-t;return t-wind+sun+damp};
const feelsLike=(x,up)=>x.t==null?null:Math.round(feelsRaw(x,up));
// ---- UV index: its levels, a small tag, and a day's highest. A day counts only when the forecast covers its strong hours ----
const UVB=[[0,'Low','No protection needed for most','#cfe9c0','#1c2b14'],[3,'Moderate','Sunscreen and some shade','#ffc62e','#2b2000'],[6,'High','Sunscreen, a hat and shade','#ff9640','#2b1500'],[8,'Very high','Skin burns fast. Keep to the shade','#d13a30','#fff'],[11,'Extreme','Skin burns in minutes. Stay in the shade','#8f48bd','#fff']],uvB=v=>UVB.reduce((a,b)=>Math.round(v)>=b[0]?b:a);
const uvTag=v=>{const b=uvB(v);return `<span class="uvt" style="background:${b[3]};color:${b[4]}">UV ${Math.round(v)}</span>`};
const uvOf=a=>{const L=a.filter(x=>x.uv!=null);return !L.length||a.some(x=>x.uv==null&&x.h>=9&&x.h<16)?null:max(L.map(x=>x.uv))};
function model(src,ms,amt={rain:1,snow:1},air,obs){ // src: {hours,tz,lat,lon}; ms: the present moment; amt: which amounts to show; air: the air quality numbers, if they came; obs: the temperature right now from the stations near by, measured or worked out, if there is one
  const z=zoned(src.tz),q=z(ms),nd=q.d,nh=q.h+q.m/60,noon=Date.parse(nd+'T12:00Z'),lz=z(noon),off=lz.h+lz.m/60-12+(lz.d>nd?24:lz.d<nd?-24:0),s=sun(nd,src.lat,src.lon,off);
  const all=src.hours.map(x=>({...x,gov:x.feels,feels:feelsLike(x,x.h+.5>=s[0]&&x.h+.5<s[1]),fx:feelsRaw(x,x.h+.5>=s[0]&&x.h+.5<s[1]),air:air?air.v[Math.round((x.ms-air.t)/36e5)]??null:null,uv:air&&air.uv?air.uv[Math.round((x.ms-air.t)/36e5)]??null:null}));
  let i0=all.findIndex(x=>x.ms+36e5>ms);if(i0<0)return null;
  const H=all.slice(i0),now=H[0],dates=[nd];while(dates.length<7)dates.push(nextDate(dates[dates.length-1]));
  const P=partsFor(nd),curP=nh<6?-1:nh<12?0:nh<P[1][3]?1:2;
  const days=dates.map((d,k)=>{const a=all.filter(x=>x.d==d);if(!a.length)return null;const dy=a.filter(x=>x.h>=7&&x.h<20),nt=a.filter(x=>x.h>=20).concat(all.filter(x=>x.d==nextDate(d)&&x.h<7));
    const live=k?dy:dy.filter(x=>x.ms+36e5>ms),w=k?a:a.filter(x=>x.ms+36e5>ms),ww=w.length?w:a;
    return {d,snow:sumIn(w,'snow'),rain:sumIn(w,'rain'),hi:max(a.map(x=>x.t).concat(!k&&src.seen?src.seen.hi:[])),lo:min(a.map(x=>x.t).concat(!k&&src.seen?src.seen.lo:[])),dew:max(ww.map(x=>x.dew)),wind:max(ww.map(x=>x.wind)),gust:max(ww.map(x=>x.gust)),dir:mode(ww.map(x=>x.dir)),
      uv:uvOf(k?a:w),popD:live.length?max(live.map(x=>x.pop)):null,popN:nt.length?max(nt.map(x=>x.pop)):null,skyD:live.length?avg(live.map(x=>x.sky)):null,skyN:nt.length?avg(nt.map(x=>x.sky)):null,
      per:P.map((p,pi)=>{const night=pi==3,dd=night?nextDate(d):d,q=all.filter(x=>x.d==dd&&x.h>=p[2]&&x.h<p[3]&&(k||pi!=curP||x.ms+36e5>ms)),past=k==0&&!night&&nh>=p[3];if(!q.length)return past?{past,empty:1}:null;
        const tx=(p[4]=='high'?max:min)(q.map(x=>x.t)),top=q.find(x=>x.t===tx),nx=all[all.indexOf(q[q.length-1])+1],hs=Array.from({length:p[3]-p[2]},(_,i)=>all.find(x=>x.d==dd&&x.h==p[2]+i));return {past,t:tx==null?null:Math.round(tx),tx,at:tx==null?null:top.h,ln:[...hs,nx].map(x=>x?x.t:null),wind:max(q.map(x=>x.wind)),dir:mode(q.map(x=>x.dir)),sky:avg(q.map(x=>x.sky)),pop:max(q.map(x=>x.pop)),rain:sumIn(q,'rain'),snow:sumIn(q,'snow'),uv:night?null:max(q.map(x=>x.uv)),night,dark:pi>1}})}});
  const n24=H.slice(0,24),pk=n24.reduce((a,b)=>b.pop>a.pop?b:a);
  const up=nh>=s[0]&&nh<s[1],kind=pk.kind||(pk.t<=33?'snow':'rain'),at=pk===now?'this hour':'around '+hr(pk.h),K=kind[0].toUpperCase()+kind.slice(1);
  const say=pk.pop==null?'weather.gov gives no rain or snow chance right now.':pk.pop>=60?`${K} ${/s$/.test(kind)?'are':'is'} likely, ${pk.pop}% ${at}.`:pk.pop>=15?`${/^(8|11|18)/.test(pk.pop)?'An':'A'} ${pk.pop}% chance of ${kind} ${at}.`:`Dry for the next 24 hours.`;
  const hiH=n24.reduce((a,b)=>b.t>a.t?b:a),loH=n24.reduce((a,b)=>b.t<a.t?b:a);
  // right now: the temperature from the stations takes the forecast's place, and 'feels like' follows it. One that is 25 degrees off the forecast is more likely a broken thermometer
  if(obs&&Math.abs(obs.t-now.t)>25)obs=null;const cur=obs?{...now,t:obs.t,hum:now.dew==null?now.hum:humAt(now.dew,obs.t)}:now;if(obs){const u=now.h+.5>=s[0]&&now.h+.5<s[1];cur.feels=feelsLike(cur,u);cur.fx=feelsRaw(cur,u)}
  const fl=cur.feels!=null&&Math.abs(cur.feels-cur.t)>=3?`, feels like ${dgs(cur.fx,DC())}`:'';
  return {src,amt,parts:P,H,n24,now,cur,obs:obs||null,nd,nh,sun:s,days,curP,up,hiH,loH,line:`${band(cur.t)[1]} now${fl}. ${say}`};
}
// inches of rain or snow over some hours: a sum of what is given; null when weather.gov gives none of them, and 'part' when it stops partway
const sumIn=(a,k)=>{const g=a.filter(x=>x[k]!=null);return g.length?{v:g.reduce((s,x)=>s+x[k],0),part:g.length<a.length}:null};
const inch=v=>v<.02?'0':v<.1?'trace':v>=9.95?String(Math.round(v)):String(+v.toFixed(1));
const winch=v=>v<.005?'0':v<.995?String(+v.toFixed(2)):String(+v.toFixed(1));
const drop=(z=14)=>`<svg class="dp" width="${z}" height="${z}" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.6C10.4 5 12.6 7.5 12.6 10.100a4.6 4.6 0 0 1-9.2 0C3.4 7.5 5.6 5 8 1.600Z"/></svg>`;
const flake=(z=14)=>`<svg class="fk" width="${z}" height="${z}" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.2v13.6M2.1 4.6l11.8 6.8M2.1 11.4l11.8-6.8M6.2 2.4 8 4l1.8-1.6M6.2 13.6 8 12l1.8 1.6M2.2 7l2.3-.8-.4-2.4M13.8 9l-2.3.8.4 2.4M2.2 9l2.3.8-.4 2.4M13.8 7l-2.3-.8.4-2.4"/></svg>`;
// ---- drawing ----
// every section that folds, on every page: its title, a short word on what is inside while it is closed, and the same arrow. SHUT lists the closed ones
let SHUT=[];
const foldSec=(k,t,body,sum='')=>{const open=!SHUT.includes(k);return `<div class="fs${open?'':' shut'}"><h3><button data-fold="${k}" aria-expanded="${open}">${t}${!open&&sum?`<span>${sum}</span>`:''}<i></i></button></h3>${open?`<div class="fb">${body}</div>`:''}</div>`};
// how each kind of amount is written and drawn. 'min' is the least that counts as any at all
const AMT={rain:{min:.005,say:winch,ic:drop,name:'Rain',row:'rnw',box:'rbk',txt:'kr'},snow:{min:.02,say:inch,ic:flake,name:'Snow',row:'snw',box:'sbk',txt:'ks'}},KINDS=['rain','snow'];
const P=(r,a)=>{const x=(a-90)*Math.PI/180;return [200+r*Math.cos(x),200+r*Math.sin(x)]};
const seg=(r0,r1,a0,a1)=>{const [a,b]=P(r1,a0),[c,d]=P(r1,a1),[e,f]=P(r0,a1),[g,h]=P(r0,a0);return `M${a.toFixed(1)} ${b.toFixed(1)}A${r1} ${r1} 0 0 1 ${c.toFixed(1)} ${d.toFixed(1)}L${e.toFixed(1)} ${f.toFixed(1)}A${r0} ${r0} 0 0 0 ${g.toFixed(1)} ${h.toFixed(1)}Z`};
const arrow=(x,y,dir,w,s=1)=>{if(!dir||w==null)return '';const k=`M0 5V-5M-3-1.8 0-5 3-1.8`;return `<g class="wi" transform="translate(${x} ${y}) rotate(${DEG[dir]+180}) scale(${s})">${w>WINDB[0]?`<path d="${k}" transform="translate(-2.6 0)"/><path d="${k}" transform="translate(2.6 0)"/>`:`<path d="${k}"/>`}</g>`};
const arrowI=(dir,w,s=16)=>!dir||w==null?'':`<svg class="ar" width="${s}" height="${s}" viewBox="-8 -8 16 16" role="img" aria-label="wind from ${dir}, ${w} mph">${arrow(0,0,dir,w)}</svg>`;
function skyI(s,night,z=20){if(s==null)return '';const l=skyLvl(s),cl='M6 17h10a3.6 3.6 0 0 0 .4-7.2A5.2 5.2 0 0 0 6.6 11 3.1 3.1 0 0 0 6 17Z';
  const sunp=night?'<path class="mo" d="M15.5 13.2A6 6 0 0 1 8.6 4.6a6 6 0 1 0 6.9 8.6Z"/>':'<g class="su"><circle cx="11" cy="11" r="4"/><path d="M11 3.2v2M11 16.8v2M3.2 11h2M16.8 11h2M5.5 5.5l1.4 1.4M15.1 15.1l1.4 1.4M16.5 5.5l-1.4 1.4M6.9 15.1l-1.4 1.4"/></g>';
  return `<svg class="sk" width="${z}" height="${z}" viewBox="0 0 22 22" role="img" aria-label="${SKY[l]} sky">${l==3?'':`<g transform="${l==2?'translate(4.5 -1.5) scale(.75)':l==1?'translate(1.5 0) scale(.9)':''}">${sunp}</g>`}${l>=2?`<path class="cl${l==3?' dk':''}" d="${cl}"/>`:l==1?`<path class="cl" transform="translate(7 9) scale(.6)" d="${cl}"/>`:''}</svg>`}
function wheel(M,sel){
  const OUT=203.5; // just outside the rings: the dot at the end of the hand, and the line that runs from it to midnight
  const R={sky:[177,197],hour:[156,175],rain:[131,154],temp:[104,130],wind:[80,103]};let o='';
  const na=(M.nh-12)*15,[x1,y1]=P(OUT,na),[x2,y2]=P(79,na),hand=`<path class="hand" d="M${x1} ${y1}L${x2} ${y2}"/>`;
  for(let i=0;i<24;i++){const x=M.n24[i];if(!x)continue;const a=(x.h-12)*15,m=a+7.5,g=.55,lit=x.h+.5>=M.sun[0]&&x.h+.5<M.sun[1],b=band(x.t);
    const box=(r,k,fill)=>`<path ${fill?`fill="${fill}"`:`class="${k}"`} d="${seg(...r,a+g,a+15-g)}"/>`,halo=c=>i?'':`;paint-order:stroke;stroke:${c};stroke-width:5px;stroke-linejoin:round`;
    const t=(r,txt,c,f,bg,st='')=>{const [X,Y]=P(r,m);return `<text x="${X.toFixed(1)}" y="${(Y+f*.35).toFixed(1)}" class="${c}" font-size="${f}" style="${st}${halo(bg)}">${txt}</text>`};
    const rk='r'+rainLvl(x.pop),wk='wd'+windLvl(x.wind),[X,Y]=P(187,m),[U,V]=P(96.5,m);
    o+=`<g class="hr${sel===i?' sel':''}" data-i="${i}">`+
     (x.sky==null?box(R.sky,'r0'):box(R.sky,'s'+skyLvl(x.sky)))+(lit&&x.uv>=2.5?box(R.hour,'',uvB(x.uv)[3]):box(R.hour,lit?'day':'nite'))+box(R.rain,x.pop>=10?rk:'r0')+box(R.temp,'',b[2])+box(R.wind,wk)+(i?'':hand)+
     `<g transform="translate(${(X-8).toFixed(1)} ${(Y-8).toFixed(1)})">${skyI(x.sky,!lit,16)}</g>`+(lit&&x.uv>=2.5?t(165.5,hr(x.h,1),'hu',12,uvB(x.uv)[3],'fill:'+uvB(x.uv)[4]):t(165.5,hr(x.h,1),lit?'hd':'hn',12,lit?'var(--day)':'var(--nite)'))+
     (x.pop>=10||x.pop==null?t(142.5,val(x.pop,'%'),'rt'+rainLvl(x.pop),11.5,`var(--${rk})`):'')+
     t(117,dgs(x.t),'tt',14,b[2],'font-weight:700;fill:'+inkOn(b[2]))+arrow(U.toFixed(1),V.toFixed(1),x.dir,x.wind,.72)+t(85.8,val(x.wind),'wt',10,['var(--soft)','var(--windbg)','color-mix(in srgb,var(--wind) 32%,var(--bg))','color-mix(in srgb,var(--wind) 55%,var(--bg))'][wk[2]])+
     `<path class="hit" d="${seg(80,198,a,a+15)}"/></g>`}
  const c=sel!=null?M.n24[sel]:M.cur,b=band(c.t);
  const [ux,uy]=P(OUT,Math.max(na,-179.7)); // at midnight itself a full circle would start where it ends, and not draw
  o+=`<path class="until" d="M${ux.toFixed(1)} ${uy.toFixed(1)}A${OUT} ${OUT} 0 ${na<0?1:0} 1 200 ${200+OUT}v-6"/>`;
  o+=`<circle class="handb" cx="${x1}" cy="${y1}" r="4.5"/>`;
  const C=(y,s,t,k='',w=400)=>`<text x="200" y="${y}" font-size="${s}" font-weight="${w}" class="${k}">${t}</text>`,on=sel!=null;
  if(!on||c.was!=null)o+=C(134,11.5,on?`Adjusted from ${dgs(c.was)}`:M.obs?M.obs.est?'Estimated':'Measured':'Forecast','mid');
  o+=C(149,14,on?`${day(c.d)}, ${hr(c.h)}`:`${day(M.nd)}, ${clock(M.nh)}`,'mid')+`<text x="${CELS?200:204}" y="201" font-size="58" font-weight="700" style="fill:${tint(b)}">${dgs(c.t)}${CELS?'<tspan font-size="26">C</tspan>':''}</text>`+C(222,18,b[1],'',700)+C(241,14,on?(c.feels!=null?c.uv>=.5?`Feels ${dgs(c.fx)}, UV ${Math.round(c.uv)}`:`Feels like ${dgs(c.fx)}`:c.sky==null?'':`${SKY[skyLvl(c.sky)]} sky`):`High ${dgs(Math.max(M.hiH.t,M.cur.t))}, low ${dgs(Math.min(M.loH.t,M.cur.t))}`,'mid')+C(258,14,c.wind==null?'Wind –':`${c.dir||''} ${c.wind} mph`,'wtx',700);
  const nd=nextDate(M.nd);
  return `<svg class="wheel" viewBox="-7 -7 414 422" role="img" tabindex="0" aria-label="Next 24 hours on a 24-hour clock, noon at the top. Use the arrow keys to step through the hours.">${o}
   <text class="cor" x="-3" y="10">Sunrise</text><text class="cob" x="-3" y="27">${clock(M.sun[0])}</text><text class="cor e" x="403" y="10">Sunset</text><text class="cob e" x="403" y="27">${clock(M.sun[1])}</text>
   <text class="cob" x="-3" y="396">${day(nd)}</text><text class="cor" x="-3" y="411">After Midnight Until Now</text><text class="cob e" x="403" y="396">${day(M.nd)}</text><text class="cor e" x="403" y="411">Now Until Midnight</text></svg>`}
const key=M=>`Rings, outside in: sky, hour, <b class="kr">rain or snow %</b>, <b class="kt">temperature</b>, <b class="kw">wind mph</b>. ${M&&M.H.some(x=>x.uv!=null)?`</p><p>The hour ring also shows the sun’s strength. Night is gray, and pale yellow is daylight with low UV. It turns gold at UV 3, orange at 6, red at 8 and purple at 11. `:''}Tap an hour for its details.`;
const amtRow=(k,s)=>{const A=AMT[k],on=s&&s.v>=A.min,t=on&&A.say(s.v);return `<div class="${A.row}${on?' on':''}">${on?A.ic(13)+t+(s.part?'+':'')+(t=='trace'?'':' in'):!s||s.part?'–':'0 in'}</div>`};
// when nothing is coming, one line says so and how far the amounts reach. Snow is only named when it is cold enough to wonder
const noAmt=(D,ks)=>{const cold=min(D.map(x=>x.lo))<=40,L=ks.filter(k=>D[0][k]&&!D[0][k].part&&(k=='rain'||cold));if(!L.length)return '';let n=0;while(n<D.length&&L.every(k=>D[n][k]&&!D[n][k].part))n++;
  return `<p class="nosnow">${AMT[L[L.length-1]].ic(14)}0 inches of ${L.join(' or ')} expected ${n==1?'today':'through '+day(D[n-1].d)}</p>`};
// a day as a hill inside its bar, midnight to midnight, on the bars' own scale: its top is the bar's top (the high) and its foot the day's low. up(t): how many pixels tall a temperature is
// Hours come in whole degrees, so the steps are softened first. An hour nobody has, like the early ones on a place just added, stays level with the first that is known
function hill(M,x,up,h,fill){const L=Array(25).fill(null);(M.src.early||[]).forEach(([k,t])=>{if(x.d==M.nd)L[k]=t});M.src.hours.forEach(q=>{if(q.t==null)return;if(q.d==x.d)L[q.h]=q.t;else if(q.h==0&&q.d==nextDate(x.d))L[24]=q.t});
  const K=L.map((t,k)=>t==null?null:[k,t]).filter(Boolean);if(K.length<3)return '';let V=K.map(q=>q[1]);for(let r=0;r<2;r++)V=V.map((v,i)=>((V[i-1]??v)+2*v+(V[i+1]??v))/4);
  const a=min(V),w=max(V)-a,y=v=>h-up(w<.01?x.hi:x.lo+(v-a)/w*(x.hi-x.lo)),P=K.map(([k],i)=>[k/24*100,y(V[i])]),z=P[P.length-1];if(P[0][0]>0)P.unshift([0,P[0][1]]);if(z[0]<100)P.push([100,z[1]]);
  return `<svg class="hil" viewBox="0 0 100 ${h}" preserveAspectRatio="none" aria-hidden="true"><path fill="${fill}" d="M0 ${h}L${P.map(q=>q.map(n=>n.toFixed(1)).join(' ')).join('L')}L100 ${h}Z"/></svg>`}
// the sky of a day and of its night, as two icons under Day and Night: the average cloud cover of the same hours as the chance of rain above them
const skyPair=x=>{const one=(s,night)=>s==null?'<span class="none">–</span>':skyI(s,night,22);return `<div class="sky2">${one(x.skyD,false)}${one(x.skyN,true)}</div>`};
function five(M,under=''){ // under: what goes right below the days
  const D=M.days.slice(0,5).filter(Boolean),want=KINDS.filter(k=>M.amt[k]),K=want.filter(k=>D.some(x=>x[k]&&x[k].v>=AMT[k].min)),ns=K.length?'':noAmt(D,want),hi=max(D.map(x=>x.hi)),lo=min(D.map(x=>x.lo)),sp=Math.max(hi-lo,1),sun=D.some(x=>x.uv!=null);
  return `<section id="five"><h2>5 days</h2><div class="cols">${D.map((x,i)=>{const b=band(x.hi),up=t=>69+(t-lo)/sp*62,h=Math.round(up(x.hi));
   return `<div class="c"><b>${i?day(x.d):'Today'}</b><div class="barw"><div class="bar" style="height:${h}px;background:${b[2]};color:${inkOn(b[2])}">${hill(M,x,up,h,deep(b[2]))}<strong>${dgs(x.hi)}</strong>${foot(x,b[2])}</div></div>${sun?x.uv==null?'<span class="uvt no">–</span>':uvTag(x.uv):''}
   <div class="rn"><i class="r${rainLvl(x.popD||0)}"><em>Day</em>${x.popD==null?'–':x.popD+'%'}</i><i class="r${rainLvl(x.popN||0)}"><em>Night</em>${x.popN==null?'–':x.popN+'%'}</i></div>${K.map(k=>amtRow(k,x[k])).join('')}${skyPair(x)}
   <small>${arrowI(x.dir,x.wind,14)}${val(x.wind)}${x.gust>=x.wind+10&&x.gust>=20?`<u> to ${x.gust}</u>`:''}</small></div>`}).join('')}</div>${under}${ns}</section>`}
// how the hours of a part run, as a soft shape behind its number: up for a warm-up, down for a cool-down. The part under way keeps its whole shape, the hours gone by included, so a day has no step in it. lo and sp: the bottom of the picture and how many degrees tall it is
const swing=d=>{const a=d.per.flatMap(p=>p&&p.ln||[]),l=min(a);return l==null?[null,null]:[l,max(a)-l]};
// a temperature's color for that shape: its band's own, blending into the next band from 2.5 degrees before the line between the two to 2.5 after it
function blend(t){const i=TEMP.indexOf(band(t)),up=TEMP[i+1],a=up?up[0]-t:9,b=i?t-TEMP[i][0]:9,j=a<=b?i+1:i-1,k=Math.min(a,b);return k<2.45?[tint(TEMP[i]),tint(TEMP[j]),Math.round(50-k*20)]:[tint(TEMP[i])]}
// id: a name for the shape's gradient, its own on the page and the same at every drawing
function hump(p,lo,sp,id){const n=p.ln.length-1,L=p.ln.map((v,i)=>v==null?null:[n?i/n*100:0,Math.max(2,Math.min(100,100-(v-lo)/sp*100)),v]).filter(Boolean);if(!L.length)return '';if(L.length<2)L.push([100,L[0][1],L[0][2]]);const f=v=>v.toFixed(1),S=[];
  // colors four times an hour, so a fast change still blends; the ones that repeat both neighbors are left out
  L.forEach((q,i)=>{const r=L[i+1];for(let k=0;k<(r?4:1);k++)S.push([((q[0]+(r?(r[0]-q[0])*k/4:0))/100).toFixed(3),blend(q[2]+(r?(r[2]-q[2])*k/4:0)).join()])});
  const G=S.filter((q,i)=>!i||i==S.length-1||q[1]!=S[i-1][1]||q[1]!=S[i+1][1]).map(([x,c])=>{const [a,b,k]=c.split(',');return `<stop offset="${x}" style="--a:${a}${b?`;--b:${b};--k:${k}%" class="bl`:''}"/>`}).join('');
  return `<svg class="shp" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M${f(L[0][0])} 100L${L.map(q=>f(q[0])+' '+f(q[1])).join('L')}L${f(L[L.length-1][0])} 100Z" fill="url(#${id})"/><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100" y2="0">${G}</linearGradient></svg>`}
function cell(p,lo,sp,id){if(!p)return '<td class="none">–</td>';if(p.empty)return '<td class="none past">Past</td>';return `<td class="hs${p.night?' ov':''}${p.past?' past':''}">${hump(p,lo,sp,id)}<div><b style="color:${tint(band(p.t))}">${dgs(p.tx)}</b>${arrowI(p.dir,p.wind,16)}</div><div>${skyI(p.sky,p.dark,20)}<i class="r${rainLvl(p.pop)}">${val(p.pop,"%")}</i></div></td>`}
function seven(M,G){ // G: what is good to do each day, a last column when it is given
  // one scale for the whole week: the warmest hour of all the days stands highest and the coldest lowest, so the days can be compared, and no shape reaches the edge of its row
  const S=M.days.filter(Boolean).map(swing).filter(x=>x[1]!=null),wl=min(S.map(x=>x[0]))||0,wd=Math.max(8,(max(S.map(x=>x[0]+x[1]))||0)-wl);
  return `<section id="seven"><h2>7 days by time of day</h2><table class="grid${G?' gA':''}"><thead><tr><th><span class="vh">Day</span></th>${M.parts.map((p,i)=>`<th scope="col" class="${i==M.curP?'cur':''}">${p[0]}<small><b>${Cap1(p[4])}</b> ${p[1]}</small></th>`).join('')}${G?'<th scope="col" class="gh">Good<small>to do</small></th>':''}</tr></thead><tbody>${M.days.map((d,i)=>d?`<tr><th scope="row">${i?day(d.d).replace(' ',' <br>'):'Today'}${d.uv==null?'':`<span class="dUV">${uvTag(d.uv)}</span>`}</th>${d.per.map((p,j)=>cell(p,wl-wd*.14,wd*1.24,`gw${i}${j}`)).join('')}${G?G[i]:''}</tr>`:'').join('')}</tbody></table></section>`}
// four small heatmaps under the 7 days, side by side: a day in each row, its four parts across, stronger in color the higher it is within the whole week. No numbers in the boxes: a tap tells them
// key, name, unit, its value in a part of a day, and the least that counts as a full color, so a dry or calm week stays pale
const HMAP=[['ht','Temperature','degrees',x=>x.tx??null],['hc','Cloud cover','percent',x=>x.sky??null,10],['hp','Rain or snow','percent',x=>x.pop??null,10],['hw','Wind','mph',x=>x.wind??null,5]];
function heat(M){
  const D=M.days.map((d,i)=>[i?day(d?d.d:M.nd):'Today',d]).filter(x=>x[1]);
  const tell=(i,j)=>{const p=D[i][1].per[j],n=`${D[i][0]}, ${M.parts[j][0].toLowerCase()}`;if(!p||p.empty)return `${n}: ${p?'already over':'no forecast yet'}`;return `${n}: ${[p.tx==null?'':M.parts[j][4]+' '+dgs(p.tx),p.sky==null?'':Math.round(p.sky)+'% cloud',p.pop==null?'':p.pop+'% chance of rain or snow',p.wind==null?'':`wind up to ${p.wind} mph`].filter(Boolean).join(', ')}`};
  const map=([cl,name,unit,of,least])=>{
    const V=D.map(([,d])=>d.per.map(p=>!p||p.empty?null:of(p))),A=V.flat().filter(v=>v!=null);if(!A.length)return '';
    const hi=Math.max(...A),lo=Math.min(...A),T=!least,at=v=>T?hi-lo<1?.5:.07+.93*(v-lo)/(hi-lo):v<.5?0:.07+.93*v/Math.max(hi,least),say=v=>T?dgs(v).replace('°',''):Math.round(v);
    const box=(v,i,j)=>`<i${v==null?' class="hn"':` style="--a:${at(v).toFixed(2)}"`} data-hb="${i*4+j}" data-say="${tell(i,j)}"></i>`;
    return `<div class="hm ${cl}" role="img" aria-label="${name} by part of the day over 7 days, ${T?`${say(lo)} to ${say(hi)} degrees`:`up to ${say(hi)} ${unit}`}"><h4>${name}</h4>${V.map((r,i)=>r.map((v,j)=>box(v,i,j)).join('')).join('')}</div>`};
  const o=HMAP.map(map).join('');return o&&`<section class="hms" id="heat"><h3 class="hmt">Heatmaps</h3><div class="hm3"><div class="hd"><h4></h4>${D.map(x=>`<b>${x[0].split(' ')[0]}</b>`).join('')}</div>${o}</div></section>`}
// inches under the percent in one of today's blocks, only for the kinds that are switched on and on the way
const blockAmt=(M,x)=>KINDS.filter(k=>M.amt[k]&&x[k]&&x[k].v>=AMT[k].min).map(k=>{const t=AMT[k].say(x[k].v);return `<small>${AMT[k].ic(12)}<span class="vh">${AMT[k].name} </span>${t}${x[k].part?'+':''}${t=='trace'?'':' in'}</small>`}).join('');
function today(M){const d=M.days[0],[lo,w]=swing(d),sp=Math.max(8,w||0);return `<section id="today"><h2>Today</h2><div class="big4">${M.parts.map((p,i)=>{const x=d.per[i];if(!x)return '';const n=`<span class="nm">${p[0]}<small>${x.past?'Earlier today':i==M.curP?'Now to '+hr(p[3]%24).replace(' ','').toLowerCase():p[1]}</small></span>`;
  return x.empty?`<div class="p past">${n}<span class="gone">Already over</span></div>`:`<div class="p${i==M.curP?' now':''}${x.past?' past':''}">${hump(x,lo-sp*.15,sp*1.3,'gt'+i)}${n}<span class="T">${dgs(x.tx)}${x.at==null?'':`<small>${p[4]}<u>, ${hr(x.at)}</u></small>`}</span><span class="m"><span>${skyI(x.sky,x.dark,24)}${x.sky==null?'–':SKY[skyLvl(x.sky)]}</span><span>${arrowI(x.dir,x.wind,16)}${x.dir||''} ${val(x.wind)}</span>${!x.past&&x.uv>=.5?uvTag(x.uv):''}</span><i class="r${rainLvl(x.pop)}">${val(x.pop,"%")}${x.past?'':blockAmt(M,x)}</i></div>`}).join('')}</div></section>`}
// how far the curves and the rain and snow bars look ahead, in hours
const HRS=96;
function curve(M,t,ks,unit,lab,W=360,Hh=84){const H=M.H.slice(0,HRS),main=ks[0][0],all=ks.flatMap(k=>H.map(x=>x[k[0]]));if(max(H.map(x=>x[main]))==null)return '';let lo=unit=='%'?0:min(all),hi=unit=='%'?100:max(all);if(unit==' mph')lo=0;const X=i=>i/Math.max(H.length-1,1)*W,up=Hh<50?14:22,Y=v=>up+(1-(v-lo)/((hi-lo)||1))*(Hh-up-4);
  const runs=k=>{const r=[];let c=null;H.forEach((x,i)=>{if(x[k]==null)c=null;else{if(!c)r.push(c=[]);c.push([X(i),Y(x[k])])}});return r},ln=r=>'M'+r.map(p=>p.map(n=>n.toFixed(1)).join(' ')).join('L');
  let ax='';H.forEach((x,i)=>{if(x.h%12==0&&i>3&&i<HRS-3)ax+=`<path class="gl" d="M${X(i)} 6V${Hh}"/><text x="${X(i)}" y="${Hh+14}">${x.h?'Noon':day(x.d)}</text>`});
  const pk=H.reduce((a,b,i)=>b[main]!=null&&(H[a][main]==null||b[main]>H[a][main])?i:a,0),lx=Math.min(Math.max(X(pk),30),W-30);
  return `<div class="cv"><h3>${t}<span>${lab}</span></h3><svg viewBox="0 0 ${W} ${Hh+18}" role="img" aria-label="${t}, next ${HRS} hours">${ax}${runs(main).map(r=>`<path class="${ks[0][1]} ar0" d="${ln(r)}L${r[r.length-1][0].toFixed(1)} ${Hh}L${r[0][0].toFixed(1)} ${Hh}Z"/>`).join('')}${ks.map(k=>runs(k[0]).map(r=>`<path class="${k[1]} li" d="${ln(r)}"/>`).join('')).reverse().join('')}<text class="pk" x="${lx}" y="${Y(H[pk][main])-6}">${unit=='°'?dgs(H[pk][main]):H[pk][main]+unit}</text></svg></div>`}
function amtBars(M,k,W=360,Hh=84){
  const A=AMT[k],bk=k[0]+'b',H=M.H.slice(0,HRS),B=[];H.forEach((x,i)=>{if(x[k]==null)return;const l=B[B.length-1];if(l&&l.id===x[bk]&&l.b==i)l.v+=x[k],l.b=i+1;else B.push({id:x[bk],a:i,b:i+1,v:x[k]})});
  const tot=B.reduce((s,b)=>s+b.v,0),T=A.say(tot);if(tot<A.min)return '';const more=H.some(x=>x[k]==null)?'+':'';const X=i=>i/Math.max(H.length-1,1)*W,kn=H.reduce((a,x,i)=>x[k]==null?a:i+1,0),xk=kn<H.length?X(kn):W,top=Math.max(...B.map(b=>b.v),k=='snow'?1:.1);
  let ax='';H.forEach((x,i)=>{if(x.h%12==0&&i>3&&i<HRS-3)ax+=`<path class="gl" d="M${X(i)} 6V${Hh}"/><text x="${X(i)}" y="${Hh+14}">${x.h?'Noon':day(x.d)}</text>`});
  return `<div class="cv"><h3>${A.name}<span><b class="${A.txt}">${T}${more} ${T=='trace'?'of snow':T=='1'?'inch':'inches'}</b> in all</span></h3><svg viewBox="0 0 ${W} ${Hh+18}" role="img" aria-label="${A.name}, next ${HRS} hours: ${T} inches in all${more?`, not all given yet`:``}">${ax}<path class="gl" d="M0 ${Hh}H${xk.toFixed(1)}"/>${W-xk<12?'':`<rect class="nay" x="${xk.toFixed(1)}" y="6" width="${(W-xk).toFixed(1)}" height="${Hh-6}" rx="4"/>${W-xk<80?'':`<text x="${((xk+W)/2).toFixed(1)}" y="${(Hh/2+8).toFixed(1)}">Not given yet</text>`}`}${B.filter(b=>b.v>=A.min).map(b=>{const x0=X(b.a)+1,x1=Math.min(X(b.b),W)-1,h=Math.max(b.v/top*(Hh-20),2);return `<rect class="${A.box}" x="${x0.toFixed(1)}" y="${(Hh-h).toFixed(1)}" width="${(x1-x0).toFixed(1)}" height="${h.toFixed(1)}" rx="2"/>${x1-x0<(k=='rain'?17:13)?'':`<text class="pk bv" x="${Math.min(Math.max((x0+x1)/2,12),W-12).toFixed(1)}" y="${(Hh-h-4).toFixed(1)}">${x1-x0<26?A.say(b.v).replace(/^0\./,'.'):A.say(b.v)}</text>`}`}).join('')}</svg></div>`}
const CHARTS=['temp','amt','pop','wind','uv','air','press'];
// the charts in groups that fold: key, title, its charts. A closed one says what is ahead, in bold when it stands out
const GRP=[['gtemp','Temperature',['temp']],['gwet','Rain and snow',['amt','pop']],['gwind','Wind',['wind']],['gsun','UV and air',['uv','air']],['gpress','Air pressure',['press']]];
const SKYK=['kc','km','ks'],GSHUT=['gwind','gsun','gpress'];
function grpSum(M,g,ids){
  const H=M.H.slice(0,HRS),top=f=>H.reduce((a,x)=>f(x)!=null&&(!a||f(x)>f(a))?x:a,null),dw=x=>x.d==M.nd?'today':day(x.d).slice(0,3),big=(t,on)=>on?`<b>${t}</b>`:t,NA='no answer right now';
  if(g=='gtemp'){const T=H.map(x=>x.t).filter(v=>v!=null);return T.length?`${dgs(Math.min(...T)).replace('°','')} to ${dgs(Math.max(...T))}`:''}
  if(g=='gwet'){const p=top(x=>x.pop),k=['snow','rain'].find(k=>{const z=M.amt[k]&&sumIn(H,k);return z&&z.v>=AMT[k].min});if(k){const z=sumIn(H,k),n=AMT[k].say(z.v),w=top(x=>x[k]);return big(`${n=='trace'?'a trace':n+(z.part?'+':'')+' in'} of ${k} ${dw(w)}`,k=='snow'&&z.v>=1||p&&p.pop>=50)}return !p?'':p.pop>=15?big(`${p.pop}% ${dw(p)}`,p.pop>=50):'dry'}
  if(g=='gwind'){const f=x=>x.wind==null?null:Math.max(x.wind,x.gust??x.wind),w=top(f);return w?big(`${w.gust>w.wind?'gusts to':'up to'} ${f(w)}${w.gust>w.wind?'':' mph'} ${dw(w)}`,f(w)>=35):''}
  if(g=='gsun'){const u=ids.includes('uv')&&top(x=>x.uv),a=ids.includes('air')&&top(x=>x.air),o=[u&&(u.uv<2.5?'UV low':big(`UV ${Math.round(u.uv)} ${dw(u)}`,u.uv>=7.5)),a&&big(`air ${Math.round(a.air)} ${dw(a)}`,a.air>100)].filter(Boolean).join(', ');return o||NA}
  const z=pressOf(M);if(!z||z.F.length<6)return NA;const V=H.map((x,i)=>[x,i?z.at(x.ms):z.now[1]]).filter(p=>p[1]!=null),lo=V.reduce((a,b)=>b[1]<a[1]?b:a),hi=V.reduce((a,b)=>b[1]>a[1]?b:a),dn=z.now[1]-lo[1],up=hi[1]-z.now[1];return Math.max(dn,up)<4?'steady':dn>=up?`lowest ${dw(lo[0])}`:`highest ${dw(hi[0])}`}
function curves(M,W,Hh,Hs,ids=CHARTS,folds=0){const am=ids.includes('amt')?KINDS.filter(k=>M.amt[k]).map(k=>amtBars(M,k,W,Hs||Hh)).join(''):'',z=[W,am&&Hs||Hh],C={air:()=>airCurve(M,...z),uv:()=>uvCurve(M,...z),amt:()=>am,pop:()=>curve(M,'Rain, snow and cloud',[['pop','kr'],['sky','kc']],'%','<b class="kr">rain or snow</b>, <b class="kc">cloud</b>',...z),temp:()=>curve(M,'Temperature',[['t','kt'],['dew','kd']],'°','<b class="kt">temperature</b>, <b class="kd">dew point</b>',...z),wind:()=>windCurve(M,...z),press:()=>pressCurve(M,...z)};let o='';
  if(!folds)o=ids.map(k=>C[k]()).join('');
  else for(let i=0;i<ids.length;){const g=GRP.find(g=>g[2].includes(ids[i])),r=[];while(i<ids.length&&g[2].includes(ids[i]))r.push(ids[i++]);let b=r.map(k=>C[k]()).join('');if(!b)continue;
    const t=g[0]=='gsun'&&r.length<2?(r[0]=='uv'?'UV index':'Air quality'):g[1];if(b.split('<h3>').length==2)b=b.replace(`<h3>${t}<span>`,'<h3><span>');o+=foldSec(g[0],t,b,grpSum(M,g[0],r))}
  return o&&`<section id="ahead"><h2>Next ${HRS} hours</h2>${o}</section>`}
