const prefix='twenty-billion-lego-'
const cacheName=prefix+'607b1dda69ed'
const files=["./","index.html","game.css","game.js","lilita.woff2","nunito.woff2","icon-180.png","icon-192.png","icon-512.png","maskable.png","manifest.webmanifest","warehouse.jpg"]
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(files.map(path=>new Request(path,{cache:'reload'})))).then(()=>self.skipWaiting()))
})
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(prefix)&&key!==cacheName).map(key=>caches.delete(key)))).then(()=>self.clients.claim()))
})
self.addEventListener('fetch',event=>{
  const req=event.request
  if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return
  event.respondWith(caches.open(cacheName).then(async cache=>
    (await cache.match(req,{ignoreSearch:true}))||fetch(req)))
})
