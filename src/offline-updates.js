/** Upgrade safe landing tabs while leaving an opened Studio and its unsaved state alone. */
export async function registerOfflineUpdates({scope=window, serviceWorker=scope.navigator.serviceWorker, scriptUrl=import.meta.url, canReload=()=>false, beforeReload=()=>{}}={}) {
  let studioOpened=scope.location.hash==="#AdigunStudio";
  let previous=serviceWorker.controller;
  let registration;
  let lastCheck=0;
  const report=()=>serviceWorker.controller?.postMessage({type:"ALD_CLIENT_BUNDLE",url:scriptUrl});
  const route=()=>{if(scope.location.hash==="#AdigunStudio")studioOpened=true;};
  const changed=()=>{
    const controller=serviceWorker.controller;
    const replaced=Boolean(previous && controller && previous!==controller);
    previous=controller;
    report();
    if(replaced && !studioOpened && scope.location.hash!=="#AdigunStudio" && canReload()) {
      beforeReload();
      scope.location.reload();
    }
  };
  const focus=()=>{
    report();
    if(registration && Date.now()-lastCheck>60000){lastCheck=Date.now();void registration.update().catch(()=>{});}
  };
  scope.addEventListener("hashchange",route);
  scope.addEventListener("focus",focus);
  serviceWorker.addEventListener("controllerchange",changed);
  try {
    registration=await serviceWorker.register("./service-worker.js",{updateViaCache:"none"});
    lastCheck=Date.now();
    report();
    await registration.update().catch(()=>{});
  } catch { /* Offline access must not interrupt the current document. */ }
  return ()=>{scope.removeEventListener("hashchange",route);scope.removeEventListener("focus",focus);serviceWorker.removeEventListener("controllerchange",changed);};
}
