// weeks whose highs land in chosen bands, a very cold week, and a way to press Share and see the picture. For look.html, not part of the app
const bands=L=>{const H=S.data[id(here())].hours,ds=[...new Set(H.map(x=>x.d))];ds.forEach((d,i)=>{const T=H.filter(x=>x.d==d),m=Math.max(...T.map(x=>x.t)),k=(L[i]??L[L.length-1])-m;T.forEach(x=>{x.t+=k;x.dew+=k-3})})};
const wkA=()=>bands([5,16,26,36,46]),wkB=()=>bands([58,71,80,92,103]),cold=()=>{S.data[id(here())].hours.forEach(x=>{x.t-=22;x.dew-=26})};
navigator.canShare=()=>true;navigator.share=async o=>{const u=URL.createObjectURL(o.files[0]);document.body.innerHTML='<img style="display:block;width:390px" src="'+u+'">';console.log(o.files[0].size)};
