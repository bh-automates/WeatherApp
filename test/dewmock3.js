// third round for the dew point on the 5-day bars, all on the even pair: setDew(9 as picked | 1 dew's label and number toned | 2 both labels toned | 3 all four toned | 4 low in bold, labels toned | 5 low in bold, labels toned, the dew point half toned). Not part of the app
let DN=0;const five0=five.toString();let F69;
const toneTo=(a,b,k)=>{const y=rgb(b);return '#'+rgb(a).map((v,i)=>Math.round(v+(y[i]-v)*k).toString(16).padStart(2,'0')).join('')},tone=(ink,bg,k=.36,m=3.2)=>{while(k>0&&ratio(toneTo(ink,bg,k),bg)<m)k-=.01;return toneTo(ink,bg,k)};
{const f=five,dg=s=>s.replace('°','<b class="dg">°</b>');
 five=(M,u)=>{if(!DN)return f(M,u);F69=F69||(0,eval)('('+five0.replace('58+','69+')+')');const D=M.days.slice(0,5).filter(Boolean);let i=0;
 return F69(M,u).replace(/<small>Dew [^<]*<\/small>/g,'').replace('class="cols"',`class="cols dw dw${DN}"`).replace(/<span>([^<]*)<\/span><\/div><\/div>/g,(a,lo)=>{const x=D[i++],c=band(x.hi)[2],w=inkOn(c)=='#fff',h=deep(c),ink=w?'#ffffff':'#1a1a1a',q0=tone(ink,h),qh=tone(ink,h,.24,3.7),s=(on,q=q0)=>on?` style="color:${q}"`:'';
  return `<div class="lw ${w?'w':'k'}"><span><em${s([2,3,4,5].includes(DN))}>low</em><u${s(DN==3)}>${dg(lo)}</u></span><span class="dp"><em${s(DN!=9)}>dew</em><u${s([1,3,5].includes(DN),DN==5?qh:q0)}>${dg(dgs(x.dew))}</u></span></div></div></div>`})}}
document.getElementById('css').textContent+='.dw .barw{height:133px}.lw{display:grid;grid-template-columns:1fr 1fr;align-items:end}.bar .lw span{display:block;position:relative;font-size:16.5px;line-height:1;text-align:center}.lw u{text-decoration:none;white-space:nowrap}.lw em{display:block;font-style:normal;font-size:11px;line-height:1;margin-bottom:1px}.lw .dg{font-weight:inherit;margin-right:-.17em}.dw4 .lw span:first-child u,.dw5 .lw span:first-child u{font-weight:700}@media(max-width:379px){.bar .lw span{font-size:15px}.lw em{font-size:10.5px}}';
function setDew(n){DN=n;shown='';draw()}
const cold=()=>{S.data[id(here())].hours.forEach(x=>{x.t-=22;x.dew-=26})};
// five days whose highs land in five different color bands
const bands=L=>{const H=S.data[id(here())].hours,ds=[...new Set(H.map(x=>x.d))];ds.forEach((d,i)=>{const T=H.filter(x=>x.d==d),m=Math.max(...T.map(x=>x.t)),k=(L[i]??L[L.length-1])-m;T.forEach(x=>{x.t+=k;x.dew+=k-3})})};
const wkA=()=>bands([5,16,26,36,46]),wkB=()=>bands([58,71,80,92,103]);
const crop=()=>{const s=document.createElement('style');s.textContent='header,nav,#five~*,#five h2,.inf{display:none!important}main{padding-top:0!important}#five{padding-top:0!important;margin-top:-8px!important}';document.head.append(s)};crop();
navigator.canShare=()=>true;navigator.share=async o=>{const u=URL.createObjectURL(o.files[0]);document.body.innerHTML='<img style="display:block;width:390px" src="'+u+'">';console.log(o.files[0].size)};
