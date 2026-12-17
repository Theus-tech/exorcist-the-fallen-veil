const scope=self.registration.scope
const key='exorcist:'+scope+':',version='c34b4219015c480c',cacheId=key+version
const files=['index.html','manifest.webmanifest','192.png','512.png'].map(f=>new URL(f,scope).href)
async function fill(){
 const c=await caches.open(cacheId)
 await c.addAll(files.map(url=>new Request(url,{cache:'reload'})))
}
self.addEventListener('install',event=>event.waitUntil(fill().then(()=>self.skipWaiting())))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(let name of await caches.keys())if(name.startsWith(key)&&name!==cacheId)await caches.delete(name)
 await self.clients.claim()
})()))
self.addEventListener('message',event=>{
 if(event.data!=='check'||!event.ports.length)return
 event.waitUntil((async()=>{
 let ok=false
 try{
 const c=await caches.open(cacheId)
 const complete=async()=>{const urls=new Set((await c.keys()).map(r=>r.url));return files.every(f=>urls.has(f))}
 if(!await complete())await fill()
 ok=await complete()
 }catch{}
 event.ports[0].postMessage({ok,version})
 })())
})
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET')return
 const url=new URL(req.url);url.search='';url.hash=''
 const dest=url.href===scope?files[0]:url.href
 if(!files.includes(dest))return
 event.respondWith((async()=>{
 let cache
 try{cache=await caches.open(cacheId);let hit=await cache.match(dest);if(hit)return hit}catch{}
 const res=await fetch(req)
 if(cache&&res.ok&&res.type==='basic')try{await cache.put(dest,res.clone())}catch{}
 return res
 })())
})
