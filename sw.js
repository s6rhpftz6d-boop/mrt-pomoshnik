"use strict";
const scope=self.registration.scope;
const prefix="mrt-helper:"+scope+":";
const CACHE=prefix+"4.1";
const assets=["./","./index.html","./app.js","./practice.js","./lesson-widgets.js","./trainer.html","./trainer.js","./mri-model.js","./brain-slice.js","./pwa.js","./manifest.webmanifest","./icon.svg"];
const urls=new Set(assets.map(path=>new URL(path,scope).href));
self.addEventListener("install",event=>{
 event.waitUntil(caches.open(CACHE).then(c=>c.addAll(assets)).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE&&(k.startsWith(prefix)||["mrt-helper-v2","mrt-pomoshnik-v3-1-cache-3"].includes(k))).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch",event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=="GET"||!urls.has(u.href))return;
 event.respondWith(caches.open(CACHE).then(async cache=>{
   const hit=await cache.match(req);
   if(hit)return hit;
   const response=await fetch(req);
   if(response.ok&&response.type==="basic")await cache.put(req,response.clone());
   return response;
 }));
});
