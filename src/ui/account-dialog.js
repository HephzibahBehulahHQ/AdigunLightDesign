import {bindCloudProjects,cloudProjectsMarkup} from "./cloud-projects.js";
import {escapeHtml as esc} from "./html.js";

const flows=new WeakMap();
const activeDialogs=new WeakMap();

export function openAccountDialog({account,t,getProject,onOpen,onSave,beforeSignOut,onProfileChange,documentRef=document}){
  const existing=activeDialogs.get(account);
  if(existing?.open)return existing;
  const flow=flows.get(account) ?? {email:"",mode:"sign-in",waiting:false};
  flows.set(account,flow);
  const dialog=documentRef.createElement("dialog");
  activeDialogs.set(account,dialog);
  let closed=false,profileEpoch=0,retryTimer,view="profile",profileOwner=null,profileReady=false,profileAvailable=true,profileLoading=false,profileValue={displayName:"",avatar:""};
  dialog.setAttribute("data-account-dialog","");
  dialog.className="top-menu-dialog account-dialog";
  dialog.setAttribute("aria-label",t("accountTitle"));
  let {email,mode,waiting}=flow;
  const remember=()=>Object.assign(flow,{email,mode,waiting});

  function render(message=""){
    flow.message=message;
    remember();
    clearInterval(retryTimer);
    if(closed)return;
    const user=account.user;
    const cloud=Boolean(user && account.projects && getProject && onOpen);
    if(profileOwner!==user?.id){profileOwner=user?.id;profileReady=false;profileAvailable=true;profileValue={displayName:"",avatar:""};}
    if(user && account.profile && !profileReady && !profileLoading){
      profileLoading=true;const owner=user.id,epoch=profileEpoch;
      account.profile.read().then(value=>{if(closed || profileEpoch!==epoch || account.user?.id!==owner)return;profileValue=value;profileReady=true;onProfileChange?.(value,owner);render();}).catch(error=>{if(!closed && profileEpoch===epoch && account.user?.id===owner){profileReady=true;profileAvailable=false;render(t(error.message));}}).finally(()=>{if(profileEpoch===epoch){profileLoading=false;if(!closed && !profileReady && account.user)render();}});
    }
    const profileMarkup=account.profile?`<form data-account-profile>${profileValue.avatar?`<img class="account-avatar" src="${esc(profileValue.avatar)}" alt="${esc(t("profileImage"))}"/>`:""}<label>${t("profileName")}<input name="displayName" maxlength="120" value="${esc(profileValue.displayName)}" ${!profileReady || !profileAvailable?"disabled":""}/></label><label>${t("profileImage")}<input name="avatar" type="file" accept="image/png,image/jpeg,image/webp" ${!profileReady || !profileAvailable?"disabled":""}/></label><p>${t("profileImageLimit")}</p><button type="button" data-avatar-remove ${!profileReady || !profileAvailable?"disabled":""}>${t("profileRemoveImage")}</button><button ${!profileReady || !profileAvailable?"disabled":""}>${t("profileSave")}</button>${profileReady && !profileAvailable?`<button type="button" data-profile-retry>${t("profileRetry")}</button>`:""}</form>`:"";
    const signedIn=`<p>${esc(user?.email ?? "")}</p>${view==="projects"?`<button data-account-profile-view>${t("profileBack")}</button>`:profileMarkup}${cloud && view!=="projects"?`<button data-account-projects>${t("cloudProjects")}</button>`:""}<button data-account-signout>${t("authSignOut")}</button>`;
    const tabs=mode!=="reset-password" && !waiting ? `<div class="account-tabs"><button type="button" data-account-mode="sign-in" aria-pressed="${mode==="sign-in"}">${t("authSignIn")}</button><button type="button" data-account-mode="register" aria-pressed="${mode==="register"}">${t("authRegister")}</button></div>` : "";
    const credentials=waiting ? `<form data-account-code><label>${t("authCode")}<input name="code" type="text" inputmode="numeric" autocomplete="one-time-code" required pattern="[0-9]{6,10}" maxlength="10" /></label><button>${t("authVerifyCode")}</button><button type="button" data-account-restart>${t("authStartAgain")}</button></form>` : `<form data-account-signin><label>${t("authEmail")}<input name="email" type="email" autocomplete="username" required maxlength="254" value="${esc(email)}" /></label><label>${t(mode==="reset-password" ? "authNewPassword" : "authPassword")}<input name="password" type="password" autocomplete="${mode==="reset-password" || mode==="register" ? "new-password" : "current-password"}" required minlength="12" maxlength="256" /></label><button type="button" data-account-password aria-pressed="false">${t("authShowPassword")}</button>${mode==="reset-password" ? `<button value="reset-password">${t("authSendCode")}</button><button type="button" data-account-restart>${t("authBackToSignIn")}</button>` : `<button value="${mode}">${t(mode==="register" ? "authRegister" : "authSignIn")}</button><button type="button" data-account-reset>${t("authForgotPassword")}</button>`}</form>`;
    const feedback=()=>dialog.querySelector("[data-account-error]");
    const report=error=>{
      if(Number.isSafeInteger(error.retryAfterSeconds))flow.retryAt=Date.now()+error.retryAfterSeconds*1000;
      flow.message=t(error.message);feedback().textContent=flow.message;
      if(flow.retryAt>Date.now()){
        clearInterval(retryTimer);
        const tick=()=>{
          if(closed){clearInterval(retryTimer);return;}
          const seconds=Math.max(0,Math.ceil((flow.retryAt-Date.now())/1000));
          dialog.querySelectorAll("[data-account-signin] button[value]").forEach(button=>{button.disabled=seconds>0;});
          if(seconds)feedback().textContent=t("authRetrySeconds").replace("{seconds}",String(seconds));
          else {feedback().textContent=t("authRetryReady");clearInterval(retryTimer);}
        };tick();retryTimer=setInterval(tick,1000);retryTimer?.unref?.();
      }
    };
    dialog.innerHTML=`<form method="dialog"><button aria-label="${esc(t("close"))}" class="menu-dialog-close">×</button></form><p class="account-product-name">AdigunLightDesign</p><h2>${t("accountTitle")}</h2>${!account.configured ? `<p>${t("authUnavailable")}</p>` : user ? signedIn : tabs+credentials}${cloud && view==="projects" ? cloudProjectsMarkup(t) : ""}<p role="status" aria-live="polite" data-account-error></p>`;
    feedback().textContent=message;
    if(flow.retryAt>Date.now())report({message:"authCodeWait"});
    dialog.querySelectorAll("[data-account-mode]").forEach(button=>button.onclick=()=>{email=dialog.querySelector("[data-account-signin]")?.elements.email.value ?? email;mode=button.dataset.accountMode;render();});
    const visibility=dialog.querySelector("[data-account-password]");
    if(visibility)visibility.onclick=()=>{const password=dialog.querySelector("[name=password]");const shown=password.type==="password";password.type=shown?"text":"password";visibility.setAttribute("aria-pressed",String(shown));visibility.textContent=t(shown?"authHidePassword":"authShowPassword");};
    const restart=dialog.querySelector("[data-account-restart]");
    if(restart)restart.onclick=()=>{waiting=false;mode="sign-in";render();};
    const reset=dialog.querySelector("[data-account-reset]");
    if(reset)reset.onclick=()=>{email=dialog.querySelector("[data-account-signin]").elements.email.value;mode="reset-password";render();};
    const form=dialog.querySelector("[data-account-signin]");
    if(form)form.onsubmit=async event=>{
      event.preventDefault();
      if(flow.busy)return;
      flow.busy=true;
      dialog.querySelectorAll("button:not(.menu-dialog-close)").forEach(button=>{button.disabled=true;});
      const controls=form.querySelectorAll("button");
      controls.forEach(button=>{button.disabled=true;});
      email=form.elements.email.value;
      remember();
      mode=event.submitter?.value || mode;
      try{await account.begin(mode,email,form.elements.password.value);waiting=true;render(t("authCodeSent"));dialog.querySelector("[name=code]")?.focus();}
      catch(error){report(error);}
      finally{flow.busy=false;form.elements.password.value="";controls.forEach(button=>{button.disabled=Boolean(flow.retryAt>Date.now()&&button.value);});activeDialogs.get(account)?.refreshAccountFlow?.();}
    };
    const codeForm=dialog.querySelector("[data-account-code]");
    if(codeForm)codeForm.onsubmit=async event=>{
      event.preventDefault();
      if(flow.busy)return;
      flow.busy=true;
      dialog.querySelectorAll("button:not(.menu-dialog-close)").forEach(button=>{button.disabled=true;});
      const controls=codeForm.querySelectorAll("button");
      controls.forEach(button=>{button.disabled=true;});
      try{
        const result=await account.verifyCode(codeForm.elements.code.value);
        if(result==="signed-in"){waiting=false;mode="sign-in";email="";remember();if(!closed)dialog.close();return;}
        waiting=false;mode="sign-in";
        render(t(result==="registered" ? "authRegistered" : "authPasswordReset"));
      }catch(error){
        if(error.message==="authCodeRestart" || error.message==="authProductNotAuthorized"){
          waiting=false;mode="sign-in";render(t(error.message));
        }else report(error);
      }finally{flow.busy=false;codeForm.elements.code.value="";controls.forEach(button=>{button.disabled=false;});activeDialogs.get(account)?.refreshAccountFlow?.();}
    };
    const signOut=dialog.querySelector("[data-account-signout]");
    if(signOut)signOut.onclick=async()=>{
      signOut.disabled=true;
      try{if(beforeSignOut && !await beforeSignOut()){signOut.disabled=false;return;}await account.signOut();waiting=false;email="";mode="sign-in";remember();dialog.close();}
      catch(error){feedback().textContent=t(error.message);signOut.disabled=false;}
    };
    const projectsButton=dialog.querySelector("[data-account-projects]");
    if(projectsButton)projectsButton.onclick=()=>{view="projects";render();};
    const profileButton=dialog.querySelector("[data-account-profile-view]");
    if(profileButton)profileButton.onclick=()=>{view="profile";render();};
    const profileForm=dialog.querySelector("[data-account-profile]");
    if(profileForm){
      const retry=dialog.querySelector("[data-profile-retry]");if(retry)retry.onclick=()=>{profileReady=false;profileAvailable=true;render();};
      profileForm.elements.displayName.oninput=()=>{profileValue.displayName=profileForm.elements.displayName.value;};
      const image=profileForm.elements.avatar;
      image.onchange=async()=>{
        const owner=account.user?.id,epoch=profileEpoch,file=image.files?.[0];if(!file)return;
        if(!["image/png","image/jpeg","image/webp"].includes(file.type) || file.size>256000){feedback().textContent=t("profileInvalid");image.value="";return;}
        try{
          const bytes=new Uint8Array(await file.arrayBuffer());
          const valid=file.type==="image/png"?bytes.slice(0,8).join(",")==="137,80,78,71,13,10,26,10":file.type==="image/jpeg"?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:String.fromCharCode(...bytes.slice(0,4))==="RIFF"&&String.fromCharCode(...bytes.slice(8,12))==="WEBP";
          if(!valid)throw Error("profileInvalid");
          const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(Error("profileInvalid"));reader.onload=()=>resolve(reader.result);reader.readAsDataURL(file);});
          if(closed || profileEpoch!==epoch || account.user?.id!==owner)return;profileValue.avatar=data;render();
        }catch(error){if(!closed && profileEpoch===epoch && account.user?.id===owner)feedback().textContent=t(error.message);}
      };
      dialog.querySelector("[data-avatar-remove]").onclick=()=>{profileValue.avatar="";render();};
      profileForm.onsubmit=async event=>{
        event.preventDefault();const owner=account.user?.id,epoch=profileEpoch;
        profileForm.querySelectorAll("button").forEach(button=>{button.disabled=true;});
        try{const saved=await account.profile.save(profileValue);if(!closed && profileEpoch===epoch && account.user?.id===owner){profileValue=saved;onProfileChange?.(saved,owner);render(t("profileSaved"));}}
        catch(error){if(!closed && profileEpoch===epoch && account.user?.id===owner)render(t(error.message));}
      };
    }
    if(cloud && view==="projects")bindCloudProjects(dialog,{projects:account.projects,t,getProject,onOpen,onSave});
    if(flow.busy)dialog.querySelectorAll("button:not(.menu-dialog-close)").forEach(button=>{button.disabled=true;});
  }

  dialog.refreshAccountFlow=()=>{({email,mode,waiting}=flow);render(flow.message);};
  const unsubscribe=account.subscribe?.(()=>{profileEpoch++;profileLoading=false;waiting=false;email="";mode="sign-in";render();});
  render();
  documentRef.body.append(dialog);
  dialog.showModal();
  dialog.addEventListener("close",()=>{closed=true;const input=dialog.querySelector("[name=password]");if(input)input.value="";clearInterval(retryTimer);unsubscribe?.();remember();if(activeDialogs.get(account)===dialog)activeDialogs.delete(account);dialog.remove();documentRef.querySelector("#account-menu")?.focus();},{once:true});
  return dialog;
}
