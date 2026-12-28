// drafts of the dew point on the 5-day bars, drawn over the built app: setDew(0 now | 1 low and dew labeled | 2 only dew labeled | 3 an outlined drop | 4 no dew). Not part of the app
let DN=0;const five0=five.toString();
{const f=five;five=(M,u)=>{if(!DN)return f(M,u);const g=DWF[DN]||(DWF[DN]=(0,eval)('('+five0.replace('58+',({1:69,2:65}[DN]||58)+'+')+')')),D=M.days.slice(0,5).filter(Boolean);let i=0,j=0;
 return g(M,u).replace(/<small>Dew [^<]*<\/small>/g,'').replace('class="cols"',`class="cols dw${DN}"`).replace(/<span>([^<]*)<\/span><\/div><\/div>/g,(a,lo)=>{const d=dgs(D[i++].dew);return DN==4?a:`<div class="lw"><span>${DN==1?'<em>low</em>':''}${lo}</span><span class="dp">${DN==3?'<svg viewBox="0 0 12 16" aria-hidden="true"><path d="M6 1.6C8 4.800 10.400 7.300 10.400 10a4.400 4.400 0 0 1-8.800 0C1.600 7.300 4 4.800 6 1.600Z"/></svg>':'<em>dew</em>'}${d}</span></div></div></div>`})}}
const DWF={};
document.getElementById('css').textContent+='.dw1 .barw{height:133px}.dw2 .barw{height:129px}.lw{display:flex;justify-content:center;gap:8px;align-items:flex-end}.lw span{display:block;line-height:1}.lw em{display:block;font-style:normal;font-size:11px;line-height:1;margin-bottom:1px}.bar .lw .dp{font-size:13.5px}.lw .dp em{margin-bottom:4.5px}.dw2 .lw .dp em{margin-bottom:1px}.dw3 .lw{align-items:baseline;gap:5px}.dw3 .dp svg{width:8px;height:11px;margin-right:2px;vertical-align:-1px;fill:none;stroke:currentColor;stroke-width:1.7}';
function setDew(n){DN=n;shown='';draw()}
const cold=()=>{S.data[id(here())].hours.forEach(x=>{x.t-=22;x.dew-=26})};
const crop=()=>{const s=document.createElement('style');s.textContent='header,nav,#five~*{display:none!important}main{padding-top:0!important}#five{padding-top:10px!important}';document.head.append(s)};crop();
navigator.canShare=()=>true;navigator.share=async o=>{const u=URL.createObjectURL(o.files[0]);document.body.innerHTML='<img style="display:block;width:390px" src="'+u+'">';console.log(o.files[0].size)};
