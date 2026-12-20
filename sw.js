const prefix='chalkloop:'+self.registration.scope+':',key=prefix+'5660c4539dad804d'
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(["index.html","loop.svg","triangle.pdf","assets/index-D3WqlO1u.css","assets/index-HJIF2ak2.js"]))))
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