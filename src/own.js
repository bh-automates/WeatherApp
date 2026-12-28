// ---- sharing: the items themselves, packed into a link or a code. No places, and nothing kept anywhere else ----
const packOwn=L=>{const b=new TextEncoder().encode(JSON.stringify(L.map(([t,x])=>{const {k,...y}=x;return [t,y]})));let s='';b.forEach(c=>s+=String.fromCharCode(c));return 'W1'+btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
function unpackOwn(t){ // takes a whole link or just its code. Gives null for anything that isn't one
  t=String(t).slice(0,60000);const m=/(?:#add=|^\s*)(W1[A-Za-z0-9_-]+)\s*$/.exec(t.replace(/\s+/g,''));if(!m)return null;
  try{const s=atob(m[1].slice(2).replace(/-/g,'+').replace(/_/g,'/')),a=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(s,c=>c.charCodeAt(0))));if(!Array.isArray(a))return null;
    const L=a.slice(0,2*MAXOWN).map(e=>{if(!Array.isArray(e))return null;const t=e[0]==='job'?'job':e[0]==='act'?'act':'',x=t&&cleanItem(e[1],t=='job');return x&&[t,x]}).filter(Boolean);return L.length?L:null}catch{return null}}
