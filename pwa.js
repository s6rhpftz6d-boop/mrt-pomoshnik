"use strict";
if("serviceWorker" in navigator){
 let controlled=Boolean(navigator.serviceWorker.controller),reloading=false;
 navigator.serviceWorker.addEventListener("controllerchange",()=>{
   if(controlled&&!reloading){reloading=true;location.reload();}
   controlled=true;
 });
 window.addEventListener("load",()=>{
   navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).then(reg=>{
     reg.update().catch(()=>{});
     document.addEventListener("visibilitychange",()=>{
       if(document.visibilityState==="visible")reg.update().catch(()=>{});
     });
   }).catch(()=>{});
 });
}
