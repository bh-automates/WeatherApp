// opens the app at once from the copy on this device, then fetches the newest one for the next opening. Forecasts and warnings never come from here
const C='weather-v4',F=['index.html','manifest.webmanifest','icon-192.png','icon-32.png','tour-radar.webp'],BASE=new URL('./',location.href).pathname;
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(x=>new Request(x,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('weather-')&&x!=C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!='GET'||u.origin!=location.origin||!u.pathname.startsWith(BASE))return;
  const k=u.pathname.slice(BASE.length)||'index.html';if(!F.includes(k))return;
  e.respondWith((async()=>{const c=await caches.open(C),mine=await c.match(k),news=fetch(k,{cache:'no-cache'}).then(async r=>{if(r.ok)await c.put(k,r.clone());return r});if(!mine)return news;e.waitUntil(news.catch(()=>{}));return mine})())});
