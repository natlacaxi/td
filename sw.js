const C='talcodnw-v3',F=['./','index.html','css/style.css','js/app.js','js/realtime.js','manifest.webmanifest','icons/favicon-32.png','icons/icon-192.png','icons/icon-512.png','icons/badge-96.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||(u.origin!==location.origin&&u.host!=='www.gstatic.com'))return;
e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request)))});
// Clic sur une notification : ramène l'app au premier plan et prévient la page (Ouvrir / Refuser)
self.addEventListener('notificationclick',e=>{e.notification.close();const a=e.action||'open',tag=e.notification.tag;
e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{const c=l.find(x=>x.url.startsWith(self.registration.scope))||l[0];
if(c){c.postMessage({t:'notif',a,tag});return c.focus().catch(()=>{})}return clients.openWindow('./')}))});
