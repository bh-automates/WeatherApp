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
const actI=(a,z=24)=>`<svg class="aci" width="${z}" height="${z}" viewBox="0 0 24 24" aria-hidden="true">${a.i}</svg>`;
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
