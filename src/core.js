// ---- meaning of the numbers: the bands from the original Excel dashboard ----
const TEMP=[[-99,'Subzero','#44546a'],[10.01,'Freezing','#4472c4'],[20.01,'Cold','#5b9bd5'],[30.01,'Chilly','#00a3dd'],[40.01,'Brisk','#92d050'],[50.01,'Refreshing','#00a14a'],[65.01,'Warmer','#ffc000'],[75.01,'Hot','#ed7d31'],[82.01,'Sweltering','#c00000'],[100,'Scorching','#7a0000']];
const band=t=>TEMP.reduce((a,b)=>t>=b[0]?b:a);
const inkOn=c=>['#92d050','#ffc000','#5b9bd5','#ed7d31'].includes(c)?'#1a1a1a':'#fff';
const rainLvl=p=>p>=60?3:p>=35?2:p>=10?1:0;
const skyLvl=s=>s>=75?3:s>=45?2:s>=25?1:0;
const SKY=['Clear','Open','Partly','Cloudy'];
const DEG={N:0,NNE:22.5,NE:45,ENE:67.5,E:90,ESE:112.5,SE:135,SSE:157.5,S:180,SSW:202.5,SW:225,WSW:247.5,W:270,WNW:292.5,NW:315,NNW:337.5};
const PER=[['Morning','6am-12pm',6,12],['Afternoon','12-8pm',12,20],['Evening','8pm-12am',20,24],['Overnight','12-6am',0,6]];
const DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
// a value weather.gov left out stays null and shows as a dash, never as zero
const some=f=>a=>{a=a.filter(x=>x!=null);return a.length?f(a):null},avg=some(a=>a.reduce((x,y)=>x+y,0)/a.length),max=some(a=>Math.max(...a)),min=some(a=>Math.min(...a));
const val=(v,u='')=>v==null?'–':v+u;
const hr=(h,s)=>((h%12)||12)+(s?(h<12?'a':'p'):(h<12?' AM':' PM'));
const mode=some(a=>{const c={};a.forEach(x=>c[x]=(c[x]||0)+1);return Object.keys(c).sort((x,y)=>c[y]-c[x])[0]});
const day=d=>{const x=new Date(d+'T12:00Z');return DOW[x.getUTCDay()]+' '+x.getUTCDate()};
const nextDate=d=>new Date(+new Date(d+'T12:00Z')+864e5).toISOString().slice(0,10);
function sun(date,lat,lon,off){ // sunrise and sunset in local decimal hours
  const r=Math.PI/180,n=Math.floor((new Date(date+'T12:00Z')-new Date(date.slice(0,4)+'-01-01T00:00Z'))/864e5)+1;
  const g=2*Math.PI/365*(n-1),eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g));
  const dec=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g);
  const ha=Math.acos(Math.cos(90.833*r)/(Math.cos(lat*r)*Math.cos(dec))-Math.tan(lat*r)*Math.tan(dec))/r;
  const noon=(720-4*lon-eq)/60+off;return [noon-ha/15,noon+ha/15];
}
const clock=x=>{let h=Math.floor(x),m=Math.round((x-h)*60);if(m==60){h++;m=0}return ((h%12)||12)+':'+String(m).padStart(2,'0')+(h<12?' AM':' PM')};
// the correction from the original Excel dashboard, hour by hour: 5% up, then clear sky, humid air and wind
const excel=x=>({...x,raw:x.t,t:Math.round(x.t*1.05+(x.sky!=null&&x.sky<40?3:0)+(x.hum>70?4:0)-(x.wind>7?3:0))});
function model(src,ms,xl){ // src: {hours,tz,lat,lon}; ms: the present moment; xl: use the Excel correction
  const z=zoned(src.tz),q=z(ms),nd=q.d,nh=q.h+q.m/60,all=xl?src.hours.map(excel):src.hours;
  let i0=all.findIndex(x=>x.ms+36e5>ms);if(i0<0)return null;
  const H=all.slice(i0),now=H[0],noon=Date.parse(nd+'T12:00Z'),lz=z(noon),off=lz.h+lz.m/60-12+(lz.d>nd?24:lz.d<nd?-24:0);
  const s=sun(nd,src.lat,src.lon,off),dates=[nd];while(dates.length<7)dates.push(nextDate(dates[dates.length-1]));
  const curP=nh<6?-1:nh<12?0:nh<20?1:2;
  const days=dates.map((d,k)=>{const a=all.filter(x=>x.d==d);if(!a.length)return null;const dy=a.filter(x=>x.h>=7&&x.h<20),nt=a.filter(x=>x.h>=20).concat(all.filter(x=>x.d==nextDate(d)&&x.h<7));
    const live=k?dy:dy.filter(x=>x.ms+36e5>ms),w=k?a:a.filter(x=>x.ms+36e5>ms),ww=w.length?w:a;
    return {d,snow:snowIn(w),hi:max(a.map(x=>x.t)),lo:min(a.map(x=>x.t)),dew:max(ww.map(x=>x.dew)),wind:max(ww.map(x=>x.wind)),gust:max(ww.map(x=>x.gust)),dir:mode(ww.map(x=>x.dir)),
      popD:live.length?max(live.map(x=>x.pop)):null,popN:nt.length?max(nt.map(x=>x.pop)):null,
      per:PER.map((p,pi)=>{const night=pi==3,dd=night?nextDate(d):d,q=all.filter(x=>x.d==dd&&x.h>=p[2]&&x.h<p[3]&&(k||pi!=curP||x.ms+36e5>ms)),past=k==0&&!night&&nh>=p[3];if(!q.length)return past?{past,empty:1}:null;
        return {past,t:Math.round(avg(q.map(x=>x.t))),wind:max(q.map(x=>x.wind)),dir:mode(q.map(x=>x.dir)),sky:avg(q.map(x=>x.sky)),pop:max(q.map(x=>x.pop)),night,dark:pi>1}})}});
  const n24=H.slice(0,24),pk=n24.reduce((a,b)=>b.pop>a.pop?b:a);
  const up=nh>=s[0]&&nh<s[1],kind=pk.kind||((pk.raw??pk.t)<=33?'snow':'rain'),at=pk===now?'this hour':'around '+hr(pk.h),K=kind[0].toUpperCase()+kind.slice(1);
  const say=pk.pop==null?'weather.gov gives no rain or snow chance right now.':pk.pop>=60?`${K} ${/s$/.test(kind)?'are':'is'} likely, ${pk.pop}% ${at}.`:pk.pop>=15?`${/^(8|11|18)/.test(pk.pop)?'An':'A'} ${pk.pop}% chance of ${kind} ${at}.`:`Dry for the next 24 hours.`;
  const hiH=n24.reduce((a,b)=>b.t>a.t?b:a),loH=n24.reduce((a,b)=>b.t<a.t?b:a);
  const fl=now.feels!=null&&Math.abs(now.feels-now.t)>=4?`, feels like ${now.feels}°`:'';
  return {src,xl:!!xl,H,n24,now,nd,nh,sun:s,days,curP,up,hiH,loH,line:`${band(now.t)[1]} now${fl}. ${say}`};
}
// inches of snow over some hours: a sum of what is given; null when weather.gov gives none of them, and 'part' when it stops partway
const snowIn=a=>{const g=a.filter(x=>x.snow!=null);return g.length?{v:g.reduce((s,x)=>s+x.snow,0),part:g.length<a.length}:null};
const inch=v=>v<.02?'0':v<.1?'trace':v>=9.95?String(Math.round(v)):String(+v.toFixed(1));
const flake=(z=14)=>`<svg class="fk" width="${z}" height="${z}" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.2v13.6M2.1 4.6l11.8 6.8M2.1 11.4l11.8-6.8M6.2 2.4 8 4l1.8-1.6M6.2 13.6 8 12l1.8 1.6M2.2 7l2.3-.8-.4-2.4M13.8 9l-2.3.8.4 2.4M2.2 9l2.3.8-.4 2.4M13.8 7l-2.3-.8.4-2.4"/></svg>`;
// ---- drawing ----
const P=(r,a)=>{const x=(a-90)*Math.PI/180;return [200+r*Math.cos(x),200+r*Math.sin(x)]};
const seg=(r0,r1,a0,a1)=>{const [a,b]=P(r1,a0),[c,d]=P(r1,a1),[e,f]=P(r0,a1),[g,h]=P(r0,a0);return `M${a.toFixed(1)} ${b.toFixed(1)}A${r1} ${r1} 0 0 1 ${c.toFixed(1)} ${d.toFixed(1)}L${e.toFixed(1)} ${f.toFixed(1)}A${r0} ${r0} 0 0 0 ${g.toFixed(1)} ${h.toFixed(1)}Z`};
const arrow=(x,y,dir,w,s=1)=>{if(!dir||w==null)return '';const k=`M0 5V-5M-3-1.8 0-5 3-1.8`;return `<g class="wi" transform="translate(${x} ${y}) rotate(${DEG[dir]+180}) scale(${s})">${w>8?`<path d="${k}" transform="translate(-2.6 0)"/><path d="${k}" transform="translate(2.6 0)"/>`:`<path d="${k}"/>`}</g>`};
const arrowI=(dir,w,s=16)=>!dir||w==null?'':`<svg class="ar" width="${s}" height="${s}" viewBox="-8 -8 16 16" role="img" aria-label="wind from ${dir}, ${w} mph">${arrow(0,0,dir,w)}</svg>`;
function skyI(s,night,z=20){if(s==null)return '';const l=skyLvl(s),cl='M6 17h10a3.6 3.6 0 0 0 .4-7.2A5.2 5.2 0 0 0 6.6 11 3.1 3.1 0 0 0 6 17Z';
  const sunp=night?'<path class="mo" d="M15.5 13.2A6 6 0 0 1 8.6 4.6a6 6 0 1 0 6.9 8.6Z"/>':'<g class="su"><circle cx="11" cy="11" r="4"/><path d="M11 3.2v2M11 16.8v2M3.2 11h2M16.8 11h2M5.5 5.5l1.4 1.4M15.1 15.1l1.4 1.4M16.5 5.5l-1.4 1.4M6.9 15.1l-1.4 1.4"/></g>';
  return `<svg class="sk" width="${z}" height="${z}" viewBox="0 0 22 22" role="img" aria-label="${SKY[l]} sky">${l==3?'':`<g transform="${l==2?'translate(4.5 -1.5) scale(.75)':l==1?'translate(1.5 0) scale(.9)':''}">${sunp}</g>`}${l>=2?`<path class="cl${l==3?' dk':''}" d="${cl}"/>`:l==1?`<path class="cl" transform="translate(7 9) scale(.6)" d="${cl}"/>`:''}</svg>`}
function wheel(M,sel){
  const R={sky:[177,197],hour:[156,175],rain:[131,154],temp:[104,130],wind:[80,103]};let o='';
  const na=(M.nh-12)*15,[x1,y1]=P(199,na),[x2,y2]=P(79,na),hand=`<path class="hand" d="M${x1} ${y1}L${x2} ${y2}"/>`;
  for(let i=0;i<24;i++){const x=M.n24[i];if(!x)continue;const a=(x.h-12)*15,m=a+7.5,g=.55,lit=x.h+.5>=M.sun[0]&&x.h+.5<M.sun[1],b=band(x.t);
    const box=(r,k,fill)=>`<path ${fill?`fill="${fill}"`:`class="${k}"`} d="${seg(...r,a+g,a+15-g)}"/>`,halo=c=>i?'':`;paint-order:stroke;stroke:${c};stroke-width:5px;stroke-linejoin:round`;
    const t=(r,txt,c,f,bg,st='')=>{const [X,Y]=P(r,m);return `<text x="${X.toFixed(1)}" y="${(Y+f*.35).toFixed(1)}" class="${c}" font-size="${f}" style="${st}${halo(bg)}">${txt}</text>`};
    const rk='r'+rainLvl(x.pop),wk='wd'+(x.wind>=18?3:x.wind>=11?2:x.wind>=8?1:0),[X,Y]=P(187,m),[U,V]=P(96.5,m);
    o+=`<g class="hr${sel===i?' sel':''}" data-i="${i}">`+
     (x.sky==null?box(R.sky,'r0'):box(R.sky,'s'+skyLvl(x.sky)))+box(R.hour,lit?'day':'nite')+box(R.rain,x.pop>=10?rk:'r0')+box(R.temp,'',b[2])+box(R.wind,wk)+(i?'':hand)+
     `<g transform="translate(${(X-8).toFixed(1)} ${(Y-8).toFixed(1)})">${skyI(x.sky,!lit,16)}</g>`+t(165.5,hr(x.h,1),lit?'hd':'hn',12,lit?'var(--day)':'var(--nite)')+
     (x.pop>=10||x.pop==null?t(142.5,val(x.pop,'%'),'rt'+rainLvl(x.pop),11.5,`var(--${rk})`):'')+
     t(117,x.t+'°','tt',14,b[2],'font-weight:700;fill:'+inkOn(b[2]))+arrow(U.toFixed(1),V.toFixed(1),x.dir,x.wind,.72)+t(85.8,val(x.wind),'wt',10,['var(--soft)','var(--windbg)','color-mix(in srgb,var(--wind) 32%,var(--bg))','color-mix(in srgb,var(--wind) 55%,var(--bg))'][wk[2]])+
     `<path class="hit" d="${seg(80,198,a,a+15)}"/></g>`}
  const c=sel!=null?M.n24[sel]:M.now,b=band(c.t);
  o+=`<circle class="handb" cx="${x1}" cy="${y1}" r="4.5"/>`;
  const C=(y,s,t,k='',w=400)=>`<text x="200" y="${y}" font-size="${s}" font-weight="${w}" class="${k}">${t}</text>`,on=sel!=null;
  o+=C(149,14,on?`${day(c.d)}, ${hr(c.h)}`:`${day(M.nd)}, ${clock(M.nh)}`,'mid')+`<text x="204" y="201" font-size="58" font-weight="700" style="fill:var(--t${TEMP.indexOf(b)})">${c.t}°</text>`+C(222,18,b[1],'',700)+C(241,14,on?(c.feels!=null?`Feels like ${c.feels}°`:c.sky==null?'':`${SKY[skyLvl(c.sky)]} sky`):`High ${M.hiH.t}°, low ${M.loH.t}°`,'mid')+C(258,14,c.wind==null?'Wind –':`${c.dir||''} ${c.wind} mph`,'wtx',700);
  const nd=nextDate(M.nd);
  return `<svg class="wheel" viewBox="0 0 400 400" role="img" tabindex="0" aria-label="Next 24 hours on a 24-hour clock, noon at the top. Use the arrow keys to step through the hours.">${o}
   <text class="cor" x="4" y="14">Sunrise</text><text class="cob" x="4" y="31">${clock(M.sun[0])}</text><text class="cor e" x="396" y="14">Sunset</text><text class="cob e" x="396" y="31">${clock(M.sun[1])}</text>
   <text class="cor" x="4" y="380">After midnight</text><text class="cob" x="4" y="396">${day(nd)}</text><text class="cor e" x="396" y="380">Before midnight</text><text class="cob e" x="396" y="396">${day(M.nd)}</text></svg>`}
function key(){return `<p class="key">Rings, outside in: sky, hour, <b class="kr">rain or snow %</b>, <b class="kt">temperature</b>, <b class="kw">wind mph</b>. Tap an hour for its details.</p>`}
const XL=M=>M.xl?' Temperatures include your Excel adjustment.':'';
const snowRow=s=>{const on=s&&s.v>=.02;return `<div class="snw${on?' on':''}">${on?flake(13)+inch(s.v)+(s.part?'+':'')+(s.v<.1?'':' in'):!s||s.part?'–':'0 in'}</div>`};
// with no snow in the amounts, one line says so and how far they reach, but only when it is cold enough to wonder
const noSnow=D=>{let k=0;while(k<D.length&&D[k].snow&&!D[k].snow.part)k++;return k&&min(D.map(x=>x.lo))<=40?`<p class="nosnow">${flake(14)}0 inches of snow expected ${k==1?'today':'through '+day(D[k-1].d)}</p>`:''};
function five(M){const D=M.days.slice(0,5).filter(Boolean),SN=D.some(x=>x.snow&&x.snow.v>=.02),ns=SN?'':noSnow(D),hi=max(D.map(x=>x.hi)),lo=min(D.map(x=>x.lo)),sp=Math.max(hi-lo,1);
  return `<section id="five"><h2>5 days</h2><div class="cols">${D.map((x,i)=>{const b=band(x.hi),h=58+Math.round((x.hi-lo)/sp*62);
   return `<div class="c"><b>${i?day(x.d):'Today'}</b><div class="barw"><div class="bar" style="height:${h}px;background:${b[2]};color:${inkOn(b[2])}"><strong>${x.hi}°</strong><span>${x.lo}°</span></div></div>
   <div class="rn"><i class="r${rainLvl(x.popD||0)}"><em>Day</em>${x.popD==null?'–':x.popD+'%'}</i><i class="r${rainLvl(x.popN||0)}"><em>Night</em>${x.popN==null?'–':x.popN+'%'}</i></div>${SN?snowRow(x.snow):''}
   <small>${arrowI(x.dir,x.wind,14)}${val(x.wind)}${x.gust>=x.wind+10&&x.gust>=20?`<u> to ${x.gust}</u>`:''}</small><small>Dew ${val(x.dew,'°')}</small></div>`}).join('')}</div>${ns}<p class="cap">Big number is the high, small is the low. Blue boxes are the highest chance of rain or snow.${SN?` Purple is inches of snow, midnight to midnight${D.some(x=>!x.snow||x.snow.part)?'. A dash or a plus means weather.gov hasn’t given the whole day yet':''}.`:''} Wind is in mph, with gusts after “to”. Today’s rain, wind and dew point count only the hours left.${XL(M)}</p></section>`}
function cell(p){if(!p)return '<td class="none">–</td>';if(p.empty)return '<td class="none past">Past</td>';return `<td class="${p.night?'ov':''}${p.past?' past':''}"><div><b style="color:var(--t${TEMP.indexOf(band(p.t))})">${p.t}°</b>${arrowI(p.dir,p.wind,16)}</div><div>${skyI(p.sky,p.dark,20)}<i class="r${rainLvl(p.pop)}">${val(p.pop,"%")}</i></div></td>`}
function seven(M){return `<section id="seven"><h2>7 days by time of day</h2><table class="grid"><thead><tr><th><span class="vh">Day</span></th>${PER.map((p,i)=>`<th scope="col" class="${i==M.curP?'cur':''}">${p[0]}<small>${p[1]}</small></th>`).join('')}</tr></thead><tbody>${M.days.map((d,i)=>d?`<tr><th scope="row">${i?day(d.d).replace(' ',' <br>'):'Today'}</th>${d.per.map(cell).join('')}</tr>`:'').join('')}</tbody></table><p class="cap">Average temperature, strongest wind and highest chance of rain or snow in each part of the day. The part under way counts only the hours left. Two arrows mean wind over 8 mph.${XL(M)}${M.days.some(d=>!d||d.per.some(x=>!x))?' A dash fills in at weather.gov’s next update.':''}</p></section>`}
function today(M){const d=M.days[0];return `<section id="today"><h2>Today</h2><div class="big4">${PER.map((p,i)=>{const x=d.per[i];if(!x)return '';const n=`<span class="nm">${p[0]}<small>${x.past?'Earlier today':i==M.curP?'Now to '+hr(p[3]%24).replace(' ','').toLowerCase():p[1]}</small></span>`;
  return x.empty?`<div class="p past">${n}<span class="gone">Already over</span></div>`:`<div class="p${i==M.curP?' now':''}${x.past?' past':''}">${n}<span class="T" style="color:var(--t${TEMP.indexOf(band(x.t))})">${x.t}°</span><span class="m"><span>${skyI(x.sky,x.dark,24)}${x.sky==null?'–':SKY[skyLvl(x.sky)]}</span><span>${arrowI(x.dir,x.wind,16)}${x.dir||''} ${val(x.wind)}</span></span><i class="r${rainLvl(x.pop)}">${val(x.pop,"%")}</i></div>`}).join('')}</div></section>`}
function curve(M,t,ks,unit,lab,W=360,Hh=84){const H=M.H.slice(0,48),main=ks[0][0],all=ks.flatMap(k=>H.map(x=>x[k[0]]));if(max(H.map(x=>x[main]))==null)return '';let lo=unit=='%'?0:min(all),hi=unit=='%'?100:max(all);if(unit==' mph')lo=0;const X=i=>i/Math.max(H.length-1,1)*W,Y=v=>10+(1-(v-lo)/((hi-lo)||1))*(Hh-14);
  const runs=k=>{const r=[];let c=null;H.forEach((x,i)=>{if(x[k]==null)c=null;else{if(!c)r.push(c=[]);c.push([X(i),Y(x[k])])}});return r},ln=r=>'M'+r.map(p=>p.map(n=>n.toFixed(1)).join(' ')).join('L');
  let ax='';H.forEach((x,i)=>{if(x.h%12==0&&i>2&&i<46)ax+=`<path class="gl" d="M${X(i)} 6V${Hh}"/><text x="${X(i)}" y="${Hh+14}">${x.h?'Noon':day(x.d)}</text>`});
  const pk=H.reduce((a,b,i)=>b[main]!=null&&(H[a][main]==null||b[main]>H[a][main])?i:a,0),lx=Math.min(Math.max(X(pk),30),W-30);
  return `<div class="cv"><h3>${t}<span>${lab}</span></h3><svg viewBox="0 0 ${W} ${Hh+18}" role="img" aria-label="${t}, next 48 hours">${ax}${runs(main).map(r=>`<path class="${ks[0][1]} ar0" d="${ln(r)}L${r[r.length-1][0].toFixed(1)} ${Hh}L${r[0][0].toFixed(1)} ${Hh}Z"/>`).join('')}${ks.map(k=>runs(k[0]).map(r=>`<path class="${k[1]} li" d="${ln(r)}"/>`).join('')).reverse().join('')}<text class="pk" x="${lx}" y="${Math.max(Y(H[pk][main])-4,10)}">${H[pk][main]}${unit}</text></svg></div>`}
function snow48(M,W=360,Hh=84){
  const H=M.H.slice(0,48),B=[];H.forEach((x,i)=>{if(x.snow==null)return;const l=B[B.length-1];if(l&&l.sb===x.sb&&l.b==i)l.v+=x.snow,l.b=i+1;else B.push({sb:x.sb,a:i,b:i+1,v:x.snow})});
  const tot=B.reduce((s,b)=>s+b.v,0);if(tot<.02)return '';const more=H.some(x=>x.snow==null)?'+':'';const X=i=>i/Math.max(H.length-1,1)*W,top=Math.max(...B.map(b=>b.v),1);
  let ax='';H.forEach((x,i)=>{if(x.h%12==0&&i>2&&i<46)ax+=`<path class="gl" d="M${X(i)} 6V${Hh}"/><text x="${X(i)}" y="${Hh+14}">${x.h?'Noon':day(x.d)}</text>`});
  return `<div class="cv"><h3>Snow<span><b class="ks">${inch(tot)}${more} ${tot<.1?'of snow':inch(tot)=='1'?'inch':'inches'}</b> in all</span></h3><svg viewBox="0 0 ${W} ${Hh+18}" role="img" aria-label="Snow, next 48 hours: ${inch(tot)} inches in all">${ax}<path class="gl" d="M0 ${Hh}H${W}"/>${B.filter(b=>b.v>=.02).map(b=>{const x0=X(b.a)+1,x1=Math.min(X(b.b),W)-1,h=Math.max(b.v/top*(Hh-20),2);return `<rect class="sbk" x="${x0.toFixed(1)}" y="${(Hh-h).toFixed(1)}" width="${(x1-x0).toFixed(1)}" height="${h.toFixed(1)}" rx="2"/>${x1-x0<13?'':`<text class="pk" x="${Math.min(Math.max((x0+x1)/2,10),W-10).toFixed(1)}" y="${(Hh-h-4).toFixed(1)}">${inch(b.v)}</text>`}`}).join('')}</svg></div>`}
function curves(M,W,Hh,Hs){const sn=snow48(M,W,Hs||Hh),z=[W,sn&&Hs||Hh];return `<section id="hours48"><h2>Next 48 hours</h2>${sn}${curve(M,'Rain, snow and cloud',[['pop','kr'],['sky','kc']],'%','<b class="kr">rain or snow</b>, <b class="kc">cloud</b>',...z)}${curve(M,'Temperature',[['t','kt'],['dew','kd']],'°','<b class="kt">temperature</b>, <b class="kd">dew point</b>',...z)}${curve(M,'Wind',[['wind','kw']],' mph','<b class="kw">speed</b>',...z)}</section>`}
