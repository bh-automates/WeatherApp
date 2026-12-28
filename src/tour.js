// installing: Chrome and Edge hand over their own question to show on a tap. Elsewhere the steps are said in words
let ask=null;
if(window.addEventListener){addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e});
addEventListener('appinstalled',()=>{ask=null;toast('Installed. Open it from its own icon.')})}
const installed=()=>navigator.standalone===true||!isFull()&&['fullscreen','standalone','minimal-ui'].some(m=>matchMedia(`(display-mode:${m})`).matches);
async function install(m){
  if(ask){const a=ask;ask=null;try{await a.prompt()}catch{}return}
  const u=navigator.userAgent;m.textContent=/iPhone|iPad|iPod/.test(u)||/Macintosh/.test(u)&&navigator.maxTouchPoints>1?'Tap Share, then Add to Home Screen.':/Android/.test(u)?'Open your browser’s menu, then tap Add to Home screen.':'In Chrome or Edge, open the menu and look for Install. In Chrome it is under Cast, save, and share.';
}
