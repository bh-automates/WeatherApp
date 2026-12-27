// drafts of the 5-day bars, drawn over the built app: setBars(0 now | 1 tops shaped by the day | 2 the day inside a straight bar | 3 colors from the low up to the high | 4 shaped tops, colored hour by hour). Not part of the app
let BN=0;
{const f0=five;
 five=(M,u)=>{const o=f0(M,u);if(!BN)return o;const T=document.createElement('div');T.innerHTML=o;const D=M.days.slice(0,5).filter(Boolean),hi=max(D.map(x=>x.hi)),lo=min(D.map(x=>x.lo)),sp=Math.max(hi-lo,1),Y=t=>58+(t-lo)/sp*62;
  T.querySelectorAll('.barw').forEach((w,i)=>{const x=D[i],b=w.querySelector('.bar'),c=band(x.hi)[2],ink=inkOn(c),L=[];x.per.forEach((p,j)=>p&&p.ln&&p.ln.forEach((v,k)=>{const h=M.parts[j][2]+k+(j==3?24:0);if(v!=null&&!L.some(q=>q[0]==h))L.push([h,v])}));if(L.length<3)return;
   L.sort((a,b)=>a[0]-b[0]);const a=L[0][0],z=L[L.length-1][0],P=L.map(([h,v])=>[(h-a)/(z-a)*100,122-Math.max(56,Math.min(120,Y(Math.min(v,x.hi))))]),line=P.map(p=>p.map(n=>n.toFixed(1)).join(' ')).join('L'),d=`M0 122L${line}L100 122Z`;
   const svg=(fill,extra='',st='')=>`<svg class="bv${BN}" viewBox="0 0 100 122" preserveAspectRatio="none" aria-hidden="true">${extra}<path d="${d}" fill="${fill}" style="${st}"/></svg>`;
   if(BN==1||BN==4){const g=`<linearGradient id="bg${i}">${L.map(([h,v])=>`<stop offset="${((h-a)/(z-a)*100).toFixed(1)}%" stop-color="${band(v)[2]}"/>`).join('')}</linearGradient>`;
    w.insertAdjacentHTML('afterbegin',BN==1?svg(c):svg(`url(#bg${i})`,g));b.style.cssText=`height:58px;background:none;color:${ink}`;w.classList.add('bw1')}
   if(BN==2){w.classList.add('bw2');const h=parseInt(b.style.height);b.style.background=c;b.insertAdjacentHTML('afterbegin',`<svg class="bv2" viewBox="0 ${122-h} 100 ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="${ink=='#fff'?'#000':'#fff'}" opacity="${ink=='#fff'?.2:.34}"/></svg>`)}
   if(BN==3){const s=[],n=8;for(let k=0;k<=n;k++)s.push(band(x.lo+(x.hi-x.lo)*k/n)[2]);b.style.background=`linear-gradient(to top,${s.join(',')})`}
  });return T.innerHTML};}
{const st=document.createElement('style');st.textContent=`.barw{position:relative}.bw1 .bv1,.bw1 .bv4{position:absolute;inset:0;width:100%;height:122px}.bw1 .bar{position:relative}.bw2 .bar{position:relative;overflow:hidden}.bw2 .bar>*{position:relative}.bw2 .bv2{position:absolute!important;inset:0;width:100%;height:100%}`;document.head.append(st)}
function setBars(n){BN=n;shown='';draw()}
