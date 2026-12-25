// Øk versjonsnummeret når du legger ut en endring, så den også blir med i utgaven som virker uten nett.
const V='hof-v10',FILER=['./','index.html','guide.html','3d.html','stil.css','app.js','innhold.js','golfspill.html','golfspill.js','golfspill.css','nett.js','regler.js','bane3d.js','bane.json','manifest.webmanifest','vendor/qrcode.js','vendor/three.min.js','vendor/OrbitControls.js','vendor/familjen.woff2','ikoner/192.png','ikoner/logo.png','ikoner/180.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILER.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('hof-')&&n!=V).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
// Med nett: hent alltid siste utgave, men vent høyst tre sekunder. Uten nett: bruk den lagrede.
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!='GET'||!q.url.startsWith(self.registration.scope))return;const lagret=()=>caches.open(V).then(c=>c.match(q,{ignoreSearch:true}));
  if(/\/(vendor|ikoner)\//.test(q.url)){e.respondWith(lagret().then(r=>r||fetch(q)));return}
  e.respondWith(new Promise((ok,feil)=>{let ferdig=false;const bruk=r=>{if(r&&!ferdig){ferdig=true;ok(r)}return!!r},t=setTimeout(()=>lagret().then(bruk),3000);
    fetch(q.url.split('#')[0],{cache:'no-cache',credentials:'same-origin'}).then(r=>{clearTimeout(t);if(r.ok){const k=r.clone();caches.open(V).then(c=>c.put(q.url.split(/[?#]/)[0],k)).catch(()=>{});bruk(r)}else lagret().then(l=>bruk(l||r))}).catch(x=>{clearTimeout(t);lagret().then(l=>bruk(l)||feil(x))})}))});
// Trykk på et varsel: hent fram spillet, eller åpne det
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{const c=l.find(x=>!/guide|3d\.html/.test(x.url))||l[0];return c?c.focus():self.clients.openWindow('./')}))});
