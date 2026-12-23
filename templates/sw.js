const prefix='roof:'+self.registration.scope+':', version=prefix+'3';
const shell=['./','index.html','mobile.css','storage.js','editor.js','app.webmanifest','180.png','192.png','512.png'];
self.oninstall=e=>e.waitUntil(caches.open(version).then(c=>c.addAll(shell.map(x=>new Request(new URL(x,self.registration.scope),{cache:'reload'})))));
self.onactivate=e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==version)await caches.delete(k);
 await self.clients.claim()
})());
self.onfetch=e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
 e.respondWith(caches.open(version).then(async c=>await c.match(e.request,{ignoreSearch:true})||fetch(e.request)))
};
