const C='bahri-v12',F=["./", "index.html", "manifest.webmanifest", "apple-touch-icon.png", "icon-192.png", "icon-512.png", "fonts/plexar700.ttf", "fonts/ruqaa700.ttf", "fonts/plexar400.ttf", "img/cover.jpg", "img/qr.svg", "img/w/004.jpg", "img/w/011.jpg", "img/w/012.jpg", "img/w/013.jpg", "img/w/017.jpg", "img/w/019.jpg", "img/w/029.jpg", "img/w/035.jpg", "img/w/039.jpg", "img/w/041.jpg", "img/w/043.jpg", "img/w/051.jpg", "img/w/063.jpg", "img/w/065.jpg", "img/w/069.jpg", "img/w/077.jpg", "img/w/079.jpg", "img/w/081.jpg", "img/w/083.jpg", "img/w/085.jpg", "img/w/089.jpg", "img/w/091.jpg", "img/w/095.jpg", "img/w/097.jpg", "img/w/099.jpg", "img/w/103.jpg", "img/w/109.jpg", "img/w/115.jpg", "img/w/121.jpg", "img/w/129.jpg", "img/w/131.jpg", "img/w/141.jpg", "img/w/143.jpg", "img/w/153.jpg", "img/w/161.jpg", "img/w/163.jpg"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
// network first: always show the newest version when online, fall back to the saved copy offline
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).pathname.startsWith('/api/'))return;
  e.respondWith(fetch(e.request,{cache:'no-store'}).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r})
    .catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))));
});
