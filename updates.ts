export function watchUpdates(){
  const button=(id:string)=>document.getElementById(id) as HTMLButtonElement;
  const badge=button("release"),check=button("checkBuild"),reload=button("reloadBuild");
  const banner=button("upgrade"),status=document.getElementById("freshness")!;
  const build=Number(badge.dataset.build);
  document.getElementById("running")!.textContent="RIFT RIOT  /  Running v"+build;
  const sw=navigator.serviceWorker;
  let reg:ServiceWorkerRegistration|undefined;
  let applying=false,changed=false,busy=false,latest=0;
  function render(message:string,short:string){
    status.textContent=message;
    badge.textContent="v"+build+" · "+short;
  }
  function ready(){
    if(!changed&&(!reg?.waiting||!sw.controller))return false;
    banner.hidden=false;
    const title=latest>build?"v"+latest+" ready":"Update ready";
    banner.textContent=title+" • Restart";
    reload.textContent="Apply & reload";
    render(title+" • Restart to finish installing.","Restart");
    return true;
  }
  function observe(){
    const worker=reg?.installing;
    worker?.addEventListener("statechange",()=>{
      if(worker.state==="installed")setTimeout(ready,0);
      if(worker.state==="redundant"&&!ready())render("Download failed. Check again.","Retry");
    });
  }
  async function register(){
    if(!sw||reg)return;
    reg=await sw.register("/sw.js",{updateViaCache:"none"});
    reg.addEventListener("updatefound",observe);
    observe();ready();
  }
  function restart(){
    if(document.querySelector("main")?.hidden&&!confirm("Reload now? This interrupts your match and ends solo play."))return;
    if(reg?.waiting){
      applying=true;
      reg.waiting.postMessage("apply");
      setTimeout(()=>{if(applying){applying=false;render("Restart delayed. Tap reload again.","Retry")}},8000);
    }else if(latest>build&&navigator.onLine){location.replace("/?update="+Date.now()+location.hash)}else location.reload();
  }
  reload.onclick=banner.onclick=restart;
  sw?.addEventListener("controllerchange",()=>{
    if(applying){applying=false;location.reload();return}
    if(sw.controller){changed=true;ready()}
  });
  async function refresh(){
    if(busy)return;
    if(!navigator.onLine){if(sw&&!reg){reg=await sw.getRegistration().catch(()=>undefined);if(reg){reg.addEventListener("updatefound",observe);observe()}}if(!ready())render("Offline • Latest version unknown","Offline");return}
    busy=check.disabled=true;
    if(!ready())render("Checking for updates…","Checking");
    try{
      const res=await fetch("/?check="+Date.now(),{cache:"no-store",signal:AbortSignal.timeout(9000)});
      latest=Number((await res.text()).match(/data-build="(\d+)"/)?.[1]);
      if(!res.ok||!latest||latest<build)throw Error();
      if(sw){
        const existing=!!reg;
        await register();
        if(existing||latest>build)await reg?.update();
      }
      if(ready())return;
      if(latest===build)render("Up to date • Latest v"+latest,"Up to date");
      else if(reg?.installing)render("Downloading v"+latest+"…","Updating");
      else render("v"+latest+" available • Check again or reload.","v"+latest+" available");
    }catch{
      if(!ready())render(navigator.onLine?"Couldn’t verify the latest version. Try again.":"Offline • Latest version unknown",navigator.onLine?"Retry":"Offline");
    }finally{busy=check.disabled=false}
  }
  check.onclick=refresh;
  addEventListener("online",refresh);
  addEventListener("offline",()=>{if(!ready())render("Offline • Latest version unknown","Offline")});
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)void refresh()});
  void refresh();
}
