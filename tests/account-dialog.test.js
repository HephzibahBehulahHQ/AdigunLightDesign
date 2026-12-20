import test from "node:test";
import assert from "node:assert/strict";
import {openAccountDialog} from "../src/ui/account-dialog.js";
import {translate} from "../src/i18n.js";
function surface(){
  const handlers={},button={disabled:false},password={value:"test-only-password"},error={},signOut={};let focused=false;
  const form={elements:{email:{value:"test@example.invalid"},password},querySelectorAll:()=>[button]};
  const codeForm={elements:{code:{value:"12345678"}},querySelectorAll:()=>[button]};
  const dialog={innerHTML:"",querySelectorAll:()=>[],setAttribute(){},showModal(){},addEventListener:(event,handler)=>handlers[event]=handler,close(){this.closed=true;handlers.close();},remove(){this.removed=true;},querySelector(selector){if(selector==="[data-account-error]")return error;if(selector==="[data-account-code]")return this.innerHTML.includes("data-account-code")?codeForm:null;if(selector==="[data-account-signin]")return this.innerHTML.includes("data-account-signin")?form:null;return selector==="[data-account-signout]" && this.innerHTML.includes("data-account-signout")?signOut:null;}};
  return {documentRef:{createElement:()=>dialog,body:{append(){}},querySelector:()=>({focus(){focused=true;}})},dialog,form,codeForm,password,error,button,signOut,get focused(){return focused;}};
}
test("failed sign-in clears the password reports localized error and preserves the form",async()=>{
  const s=surface();openAccountDialog({account:{configured:true,user:null,begin:async()=>{throw new Error("authSignInFailed");}},t:key=>translate("de",key),documentRef:s.documentRef});
  await s.form.onsubmit({preventDefault(){}});assert.equal(s.password.value,"");assert.equal(s.button.disabled,false);assert.equal(s.error.textContent,translate("de","authSignInFailed"));assert.ok(!s.dialog.closed);
});
test("successful sign-in closes the panel returns focus and never renders the password",async()=>{
  const s=surface();let signedIn=false;openAccountDialog({account:{configured:true,user:null,begin:async(mode,email,password)=>{assert.equal(mode,"sign-in");assert.equal(email,"test@example.invalid");assert.equal(password,"test-only-password");},verifyCode:async code=>{assert.equal(code,"12345678");signedIn=true;return "signed-in";}},t:key=>translate("en",key),documentRef:s.documentRef});
  assert.ok(!s.dialog.innerHTML.includes("test-only-password"));await s.form.onsubmit({preventDefault(){}});assert.equal(signedIn,false);assert.match(s.dialog.innerHTML,/data-account-code/);await s.codeForm.onsubmit({preventDefault(){}});assert.equal(signedIn,true);assert.equal(s.password.value,"");assert.equal(s.dialog.closed,true);assert.equal(s.dialog.removed,true);assert.equal(s.focused,true);
});
test("closing and reopening the same account preserves its active code step without another email request",async()=>{
  const first=surface();let calls=0;
  const account={configured:true,user:null,begin:async()=>{calls++;}};
  openAccountDialog({account,t:key=>translate("en",key),documentRef:first.documentRef});
  await first.form.onsubmit({preventDefault(){}});
  first.dialog.close();
  const second=surface();openAccountDialog({account,t:key=>translate("en",key),documentRef:second.documentRef});
  assert.match(second.dialog.innerHTML,/data-account-code/);
  assert.equal(calls,1);
  assert.ok(!second.dialog.innerHTML.includes("test-only-password"));
});
test("a different account client does not inherit the previous code step",async()=>{
  const first=surface(),firstAccount={configured:true,user:null,begin:async()=>{}};
  openAccountDialog({account:firstAccount,t:key=>translate("en",key),documentRef:first.documentRef});
  await first.form.onsubmit({preventDefault(){}});first.dialog.close();
  const other=surface();openAccountDialog({account:{configured:true,user:null},t:key=>translate("en",key),documentRef:other.documentRef});
  assert.match(other.dialog.innerHTML,/data-account-signin/);
  assert.ok(!other.dialog.innerHTML.includes("data-account-code"));
});
test("duplicate form submissions share one active request instead of sending two codes",async()=>{
 const s=surface();let calls=0,release;
 const account={configured:true,user:null,begin:()=>{calls++;return new Promise(resolve=>{release=resolve;});}};
 openAccountDialog({account,t:key=>translate("en",key),documentRef:s.documentRef});
 const first=s.form.onsubmit({preventDefault(){}});
 await s.form.onsubmit({preventDefault(){}});assert.equal(calls,1);
 release();await first;assert.equal(s.password.value,"");
});
test("returning to the same user never installs an old profile response from a previous identity epoch",async()=>{
 const s=surface();let listener,resolveOld,reads=0,user={id:"A",email:"a@example.invalid"};const accepted=[];
 const account={configured:true,get user(){return user},subscribe(fn){listener=fn;return()=>{}},profile:{read(){reads++;return reads===1?new Promise(resolve=>{resolveOld=resolve;}):Promise.resolve({displayName:"Current A",avatar:""});}}};
 openAccountDialog({account,t:key=>translate("en",key),documentRef:s.documentRef,onProfileChange:value=>accepted.push(value.displayName)});
 user={id:"B",email:"b@example.invalid"};listener(user);
 user={id:"A",email:"a@example.invalid"};listener(user);
 resolveOld({displayName:"Stale A",avatar:""});
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(reads,3);assert.deepEqual(accepted,["Current A"]);assert.ok(!s.dialog.innerHTML.includes("Stale A"));assert.ok(s.dialog.innerHTML.includes("Current A"));
});
test("failed profile loading cannot enable a blank overwrite and offers an explicit retry",async()=>{
 const s=surface(),account={configured:true,user:{id:"A",email:"a@example.invalid"},profile:{read:async()=>{throw Error("cloudRequestFailed");}}};
 openAccountDialog({account,t:key=>translate("en",key),documentRef:s.documentRef});
 await new Promise(resolve=>setImmediate(resolve));
 assert.match(s.dialog.innerHTML,/name="displayName"[^>]+disabled/);assert.match(s.dialog.innerHTML,/data-profile-retry/);
 assert.equal(s.error.textContent,translate("en","cloudRequestFailed"));
});
