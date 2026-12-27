// drafts of the 5-day bars, drawn over the built app: setBars(0 now | 1 tops shaped by the day | 2 the day as a hill inside a straight bar | 3 shaped tops, colored by height). Not part of the app
let BN=0;
{const f0=five;
 five=(M,u)=>{const o=f0(M,u);if(!BN)return o;const T=document.createElement('div');T.innerHTML=o;const D=M.days.slice(0,5).filter(Boolean),hi=max(D.map(x=>x.hi)),lo=min(D.map(x=>x.lo)),sp=Math.max(hi-lo,1),Y=t=>58+(t-lo)/sp*62;
  T.querySelectorAll('.barw').forEach((w,i)=>{const x=D[i],b=w.querySelector('.bar'),c=band(x.hi)[2],ink=inkOn(c),all=M.src.hours,k0=all.findIndex(h=>h.d==x.d&&h.t!=null);if(k0<0)return;
   const L=[];for(let k=k0;k<all.length;k++){if(all[k].d!=x.d){if(all[k].t!=null)L.push([24,all[k].t]);break}if(all[k].t!=null)L.push([all[k].h,all[k].t])}if(L.length<3)return;
   // hourly readings come in whole degrees: soften the steps, then keep the top at the day's high and the bottom at its low
   let V=L.map(q=>q[1]);for(let r=0;r<2;r++)V=V.map((v,j)=>((V[j-1]??v)+2*v+(V[j+1]??v))/4);const a=Math.min(...V),z=Math.max(...V),W=V.map(v=>z-a<.5?x.hi:x.lo+(v-a)/(z-a)*(x.hi-x.lo));
   const P=L.map(([h],j)=>[h/24*100,122-Y(W[j])]);if(P[0][0]>0)P.unshift([0,P[0][1]]);if(P[P.length-1][0]<100)P.push([100,P[P.length-1][1]]);let s;
   s='M'+P.map(p=>p.map(n=>n.toFixed(1)).join(' ')).join('L');const d=s+'L100 122L0 122Z';
   if(BN==2){const h=parseInt(b.style.height);w.classList.add('bw2');b.insertAdjacentHTML('afterbegin',`<svg class="bv2" viewBox="0 ${122-h} 100 ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="${ink=='#fff'?'#000':'#fff'}" opacity="${ink=='#fff'?.16:.3}"/></svg>`);return}
   let fill=c,g='',nk=ink;if(BN==3){const st=[];let last=null;for(let t=Math.floor(lo)-1;t<=Math.ceil(hi)+1;t++){const bc=band(t)[2],y=Math.min(1,Math.max(0,Y(t)/122));if(bc!=last){if(last)st.push([Math.max(0,y-.02),last]);st.push([last?Math.min(1,y+.02):0,bc]);last=bc}}g=`<linearGradient id="bg${i}" gradientUnits="userSpaceOnUse" x1="0" y1="122" x2="0" y2="0">${st.map(q=>`<stop offset="${q[0].toFixed(3)}" stop-color="${q[1]}"/>`).join('')}</linearGradient>`;fill=`url(#bg${i})`;nk=inkOn(band(lo)[2])}
   w.classList.add('bw1');w.insertAdjacentHTML('afterbegin',`<svg class="bv1" viewBox="0 0 100 122" preserveAspectRatio="none" aria-hidden="true">${g}<path d="${d}" fill="${fill}"/></svg>`);b.style.cssText=`height:58px;background:none;color:${nk}`;
  });return T.innerHTML};}
{const st=document.createElement('style');st.textContent=`.barw{position:relative}.bw1 .bv1{position:absolute;inset:0;width:100%;height:122px}.bw1 .bar{position:relative}.bw2 .bar{position:relative;overflow:hidden}.bw2 .bar>*{position:relative}.bw2 .bv2{position:absolute!important;inset:0;width:100%;height:100%}`;document.head.append(st)}
function setBars(n){BN=n;shown='';draw()}
