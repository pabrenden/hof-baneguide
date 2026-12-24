// Øk versjonsnummeret hver gang du legger ut en endring, ellers ser folk den gamle utgaven.
const V='hof-v4',FILER=['./','index.html','3d.html','stil.css','app.js','innhold.js','golfspill.html','golfspill.js','golfspill.css','bane3d.js','vendor/peerjs.min.js','bane.json','manifest.webmanifest','vendor/three.min.js','vendor/OrbitControls.js','vendor/familjen.woff2','ikoner/192.png','ikoner/180.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILER.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('hof-')&&n!=V).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!='GET'||!e.request.url.startsWith(self.registration.scope))return;e.respondWith(caches.open(V).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
