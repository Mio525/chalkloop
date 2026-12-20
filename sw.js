const prefix='chalkloop:'+self.registration.scope+':',key=prefix+'646b4ab694221587'
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(["index.html","loop.svg","triangle.pdf","courtyard.png","assets/index-BLnzpUpS.css","assets/index-CxA6R72L.js"]))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==key)await caches.delete(k)
await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
const path=new URL(e.request.url).pathname
const root=new URL(self.registration.scope).pathname
const request=path===root||path===root+'index.html'?'index.html':e.request
e.respondWith(caches.open(key).then(async c=>await c.match(request,{ignoreVary:true})||fetch(e.request)))
})