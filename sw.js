/* Keeps the app working with no internet.
   Change CACHE (for example to dukaan-saathi-v3) whenever you upload a new index.html. */
const CACHE='dukaan-saathi-v6';
const FILES=['./','./index.html','./manifest.json','./icon-192.png','./icon-512.png','./cloud.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET'||new URL(req.url).origin!==location.origin||new URL(req.url).pathname.startsWith('/api/'))return;
  const isPage=req.mode==='navigate'||req.destination==='document'||/\.html$|\/$/.test(new URL(req.url).pathname);
  if(isPage){
    /* open pages from the network first, so a new version shows up on the next open; use the saved copy when offline */
    e.respondWith(fetch(req).then(res=>{if(res&&res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy))}return res}).catch(()=>caches.match(req).then(h=>h||caches.match('./index.html'))));
    return;
  }
  e.respondWith(caches.match(req).then(h=>h||fetch(req).then(res=>{if(res&&res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy))}return res})));
});
