// drafts of the 7-day shapes, drawn over the built app: setSev(0 now | 1 softer, toned down | 2 a line that blends from band to band | 3 a soft fill that blends from band to band). Not part of the app
let VN=0,VON=false;
// a temperature's color: its band's own, blending into the next one from 2.5 degrees before the line between them to 2.5 after
const blend=t=>{const i=TEMP.indexOf(band(t)),c=k=>tint(TEMP[k]),R=2.5,up=TEMP[i+1],dn=TEMP[i];if(up&&up[0]-t<R)return `color-mix(in oklab,${c(i+1)} ${Math.round(50-(up[0]-t)/R*50)}%,${c(i)})`;if(i&&t-dn[0]<R)return `color-mix(in oklab,${c(i-1)} ${Math.round(50-(t-dn[0])/R*50)}%,${c(i)})`;return c(i)};
{const h0=hump,s0=seven;let id=0;
 hump=(p,lo,sp)=>{if(!VON||!VN||VN==1)return h0(p,lo,sp);const n=p.ln.length-1,L=p.ln.map((v,i)=>v==null?null:[i/n*100,Math.max(2,Math.min(100,100-(v-lo)/sp*100)),v]).filter(Boolean);if(L.length<2)return h0(p,lo,sp);const f=v=>v.toFixed(1),g='vg'+(++id),ln=L.map(q=>f(q[0])+' '+f(q[1])).join('L');
  const S=[];L.forEach((q,i)=>{const nx=L[i+1];for(let k=0;k<(nx?4:1);k++)S.push([q[0]+(nx?(nx[0]-q[0])*k/4:0),q[2]+(nx?(nx[2]-q[2])*k/4:0)])});
  return `<svg class="shp v${VN}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100" y2="0">${S.map(q=>`<stop offset="${f(q[0])}%" style="stop-color:${blend(q[1])}"/>`).join('')}</linearGradient>${VN==3?`<path d="M${f(L[0][0])} 100L${ln}L${f(L[L.length-1][0])} 100Z" style="fill:url(#${g})"/>`:''}<path class="vl" d="M${ln}" style="stroke:url(#${g})"/></svg>`};
 seven=(M,G)=>{VON=true;try{const o=s0(M,G);return VN==1?o.replace('id="seven"','id="seven" class="v1"'):o}finally{VON=false}};}
{const st=document.createElement('style');st.textContent=`#seven.v1 .shp path{fill:color-mix(in oklab,var(--sc) 74%,var(--mid));opacity:.1}.shp.v2 path,.shp .vl{fill:none!important;stroke-width:4;vector-effect:non-scaling-stroke;opacity:.42}.shp.v3 .vl{display:none}.shp.v3 path{opacity:.13}`;document.head.append(st)}
// only the table, with rows as tall as on a real phone, so four drafts fit in one picture
function setSev(n,k=1){VN=n;if(k){const e=document.createElement('style');e.textContent='header,nav,#heat{display:none!important}#seven .grid tbody tr{height:56px!important}#seven .grid{height:auto!important}main{padding-bottom:0!important}';document.head.append(e)}shown='';draw()}
// a made-up week that cools from warm to chilly, through five or so of the bands
const cool=()=>S.data[id(here())].hours.forEach((x,i)=>x.t+=Math.round(13-i*.2));
