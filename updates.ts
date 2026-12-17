export async function watchUpdates(){
  const button=document.getElementById("upgrade")!;
  const registration=await navigator.serviceWorker.register("/sw.js",{updateViaCache:"none"});
  let applying=false;
  function show(){
    if(!registration.waiting || !navigator.serviceWorker.controller)return;
    button.hidden=false;
    button.onclick=()=>{
      if(document.querySelector("main")?.hidden)return;
      applying=true;
      if(registration.waiting)registration.waiting.postMessage("apply");
      else location.reload();
    };
  }
  function monitor(){registration.installing?.addEventListener("statechange",show)}
  registration.addEventListener("updatefound",monitor);
  monitor();show();
  navigator.serviceWorker.addEventListener("controllerchange",()=>{
    if(applying)location.reload();
    else if(navigator.serviceWorker.controller) {
      button.hidden=false;button.onclick=()=>location.reload();
    }
  });
  document.addEventListener("visibilitychange",()=>{
    if(!document.hidden && navigator.onLine)registration.update().catch(()=>{});
  });
}
