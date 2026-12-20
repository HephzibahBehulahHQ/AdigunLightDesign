import {createProfileStore} from "./profile.js";
import {createCloudProjectStore} from "./projects.js";
export const sharedSupabaseUrl="https://fqcbfnktdvqojyezxeis.supabase.co";

export function createAccount({publishableKey="",clientFactory,fetchImpl=globalThis.fetch,documentImpl=globalThis.document}={}){
  if(publishableKey && !/^sb_publishable_[A-Za-z0-9_-]+$/.test(publishableKey))throw new Error("A frontend publishable key is required.");
  if(publishableKey && typeof clientFactory!=="function")throw new Error("An Auth client factory is required.");
  const logoutCookie="__Host-adigunlightdesign-local-logout";
  let locallySignedOut=false;
  const logoutBlocked=()=>{if(locallySignedOut)return true;try{return documentImpl?.cookie?.split(";").some(value=>value.trim()===logoutCookie+"=1") ?? false;}catch{return true;}};
  function markLogout(blocked){locallySignedOut=blocked;try{if(documentImpl)documentImpl.cookie=logoutCookie+"="+(blocked?"1":"")+"; Path=/; Secure; SameSite=Strict; Max-Age="+(blocked?31536000:0);}catch{/* Browser denial cannot prevent immediate in-memory revocation. */}}
  const listeners=new Set();let user=null,generation=0,disposed=false,pending=null,authRevision=0,restoring=null,restoreController=null,activeToken="",registeredTimer=null,registeredDeadline=0,sessionEnded=false;
  const client=publishableKey ? clientFactory(sharedSupabaseUrl,publishableKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}) : null;
  async function request(payload,signal){
    const response=await fetchImpl("/api/account",{
      method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},
      body:JSON.stringify(payload),signal:signal ?? AbortSignal.timeout(15000)
    });
    const result=await response.json().catch(()=>null);
    if(!response.ok || !result){const error=new Error({
      "invalid-product-credentials":"authSignInFailed",
      "invalid-or-expired-email-code":"authInvalidCode",
      "email-code-request-required":"authCodeRestart",
      "wait-and-retry":"authCodeWait",
      "product-account-not-authorized":"authProductNotAuthorized"
    }[result?.error] || "authUnavailable");
      if(Number.isSafeInteger(result?.retryAfterSeconds) && result.retryAfterSeconds>0 && result.retryAfterSeconds<=86400)error.retryAfterSeconds=result.retryAfterSeconds;
      throw error;
    }
    return result;
  }
  const emit=()=>{for(const listener of listeners)listener(user ? {...user} : null);};
  function verify(){
    if(!client || disposed)return Promise.resolve(null);
    if(logoutBlocked()){cancelRestoration();clearIdentity(true);return Promise.resolve(null);}
    if(pending)return pending;
    const version=generation;
    const operation=(async()=>{
    let identity=null;
    try{
      const {data,error}=await client.auth.getUser();
      if(!error && data?.user?.id && data.user.is_anonymous===false && version===generation){
        const result=await client.rpc("adigunlightdesign_has_verified_product_session");
        if(!result.error && result.data===true)identity=data.user;
      }
    }catch{ /* An unverifiable identity cannot unlock product data. */ }
    if(version!==generation || disposed)return null;
    const verified=identity ? {id:identity.id,is_anonymous:false,email:identity.email ?? ""} : null;
    if(JSON.stringify(verified)!==JSON.stringify(user)){user=verified;emit();}
    return user ? {...user} : null;
    })();pending=operation;
    void operation.finally(()=>{if(pending===operation)pending=null;});return operation;
  }
  function cancelRestoration(){authRevision++;restoreController?.abort();restoreController=null;restoring=null;}
  function clearIdentity(ended=false){
    clearTimeout(registeredTimer);registeredDeadline=0;activeToken="";sessionEnded=ended;
    generation++;pending=null;if(user){user=null;emit();}
  }
  function armSession(remainingMs,requestedAt,reset=false){
    if(!Number.isInteger(remainingMs)||remainingMs<=0||remainingMs>43200000)throw new Error("authUnavailable");
    const deadline=requestedAt+remainingMs;
    registeredDeadline=reset||!registeredDeadline?deadline:Math.min(registeredDeadline,deadline);
    sessionEnded=false;clearTimeout(registeredTimer);
    const expected=registeredDeadline;
    registeredTimer=setTimeout(()=>{if(registeredDeadline!==expected)return;cancelRestoration();clearIdentity(true);},Math.max(0,registeredDeadline-Date.now()));
    registeredTimer?.unref?.();
  }
  function restoreSession(){
    if(!client||disposed)return Promise.resolve(null);
    if(logoutBlocked()){cancelRestoration();clearIdentity(true);return Promise.resolve(null);}
    if(restoring)return restoring;
    const revision=authRevision,requestedAt=Date.now(),controller=new AbortController();restoreController=controller;
    const timer=setTimeout(()=>controller.abort(),15000);timer?.unref?.();
    const operation=(async()=>{
      try{
        const result=await request({step:"session"},controller.signal);
        if(disposed||revision!==authRevision)return null;
        if(result.step==="signed-out"){clearIdentity(Boolean(user||registeredDeadline));return null;}
        if(result.step!=="signed-in"||typeof result.session?.access_token!=="string"||typeof result.session?.refresh_token!=="string")throw new Error("authUnavailable");
        if(!Number.isInteger(result.remainingMs)||result.remainingMs<=0||result.remainingMs>43200000)throw new Error("authUnavailable");
        if(activeToken!==result.session.access_token){
          const installed=await client.auth.setSession(result.session);
          if(installed.error)throw new Error("authUnavailable");
          if(disposed||revision!==authRevision)return null;
          activeToken=result.session.access_token;
        }
        armSession(result.remainingMs,requestedAt);
        const identity=await verify();
        if(disposed||revision!==authRevision)return null;
        if(!identity){clearIdentity(true);return null;}
        return identity;
      }catch{if(!disposed&&revision===authRevision)clearIdentity(true);throw new Error("authUnavailable");}
      finally{clearTimeout(timer);if(restoreController===controller)restoreController=null;}
    })();restoring=operation;
    void operation.finally(()=>{if(restoring===operation)restoring=null;}).catch(()=>{});return operation;
  }
  async function requireIdentity(){
    let identity;try{identity=await restoreSession();}catch{ /* Unverified cloud access stays denied. */ }
    if(!identity)throw new Error("authRequired");return identity;
  }
  const subscription=client?.auth.onAuthStateChange((event,session)=>{
    if(disposed)return;
    generation++;pending=null;
    if(event==="SIGNED_OUT" || !session)clearIdentity(Boolean(user||registeredDeadline));
    else setTimeout(()=>{if(registeredDeadline>Date.now()&&activeToken)void verify();},0);
  }).data.subscription;
  async function withUser(operation){
    const expectedUser=user?.id;
    const identity=await requireIdentity();
    if(!expectedUser || identity.id!==expectedUser)throw new Error("cloudSessionChanged");
    const version=generation;
    const result=await operation(identity.id);
    if(disposed || generation!==version || user?.id!==identity.id)throw new Error("cloudSessionChanged");
    return result;
  }
  const projects=typeof client?.schema==="function"?createCloudProjectStore({client,withUser}):null;
  const profile=typeof client?.schema==="function"?createProfileStore({client,withUser}):null;
  return {
    projects,profile,
    get configured(){return client!==null;},
    get user(){return user ? {...user} : null;},
    get sessionEnded(){return sessionEnded;},
    restoreSession,
    subscribe(listener){listeners.add(listener);return ()=>listeners.delete(listener);},
    async begin(mode,email,password){
      if(!client || disposed)throw new Error("authUnavailable");
      cancelRestoration();
      const result=await request({step:"begin",mode,email:email.trim(),password});
      if(result.step!=="verify")throw new Error("authUnavailable");
    },
    async verifyCode(code){
      if(!client || disposed)throw new Error("authUnavailable");
      cancelRestoration();const revision=authRevision,requestedAt=Date.now();
      const result=await request({step:"verify",code:code.trim()});
      if(disposed||revision!==authRevision)throw new Error("authSignInFailed");
      if(result.step==="signed-in"){
        if(typeof result.session?.access_token!=="string" || typeof result.session?.refresh_token!=="string")throw new Error("authUnavailable");
        if(!Number.isInteger(result.remainingMs)||result.remainingMs<=0||result.remainingMs>43200000)throw new Error("authUnavailable");
        const session=await client.auth.setSession(result.session);
        if(disposed||revision!==authRevision)throw new Error("authSignInFailed");
        activeToken=result.session.access_token;
        if(session.error)throw new Error("authSignInFailed");
        markLogout(false);
        armSession(result.remainingMs,requestedAt,true);
        if(!await verify())throw new Error("authSignInFailed");
      }else if(result.step==="password-reset" && user){
        await this.signOut();
      }else if(result.step!=="registered" && result.step!=="password-reset")throw new Error("authUnavailable");
      return result.step;
    },
    async guestTrial(allowStart){
      const result=await request({step:"guest",allowStart});
      if(result.step!=="guest" || !Number.isInteger(result.remainingMs) || result.remainingMs<0 || result.remainingMs>240000)throw new Error("authUnavailable");
      return result.remainingMs;
    },
    async signOut(){
      if(!client || disposed)return;
      cancelRestoration();
      markLogout(true);clearIdentity(true);
      let failed=false;
      try{const result=await client.auth.signOut({scope:"local"});if(result.error)failed=true;}catch{failed=true;}
      try{const cleared=await request({step:"sign-out"});if(cleared.step!=="signed-out")failed=true;}catch{failed=true;}
      if(failed)throw new Error("authSignOutFailed");
    },
    requireUser:requireIdentity,
    dispose(){disposed=true;cancelRestoration();clearTimeout(registeredTimer);generation++;subscription?.unsubscribe();client?.auth.stopAutoRefresh();listeners.clear();user=null;}
  };
}
