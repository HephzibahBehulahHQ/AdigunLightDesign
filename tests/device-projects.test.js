import test from "node:test";
import assert from "node:assert/strict";
import {createDeviceProjectStore,deviceProjectKey} from "../src/cloud/device-projects.js";
import {createStudioMoodProject} from "../src/domain/studio-mood.js";
function fixture(fail=false){const data=new Map([["adigunlightdesign/saved-projects-v1",'{"privateLegacy":"untouched"}']]);const store=createDeviceProjectStore({read:key=>({ok:true,value:data.get(key)??null}),write:(key,value)=>{if(fail)return {ok:false};data.set(key,value);return {ok:true};}});return {store,data};}
test("device projects and drafts are scoped by stable user ID, with a separate guest namespace",()=>{
 const {store,data}=fixture(),project=createStudioMoodProject();project.name="A private study";
 assert.equal(store.replace("A",[{id:"saved-A",project}]),true);
 assert.equal(store.preserveDraft("A",project),true);
 assert.equal(store.list("A")[0].project.name,"A private study");
 assert.deepEqual(store.list("B"),[]);assert.deepEqual(store.list(null),[]);
 assert.equal(store.draft("B"),null);assert.equal(store.draft(null),null);
 assert.equal(store.draft("A").project.name,"A private study");
 assert.equal(data.get("adigunlightdesign/saved-projects-v1"),'{"privateLegacy":"untouched"}');
 assert.notEqual(store.currentGuestKey(),deviceProjectKey("guest"));
});
test("a failed durable write is not reported as saved and the old owner can recover the in-memory draft",()=>{
 const {store}=fixture(true),project=createStudioMoodProject();
 assert.equal(store.replace("A",[{id:"A",project}]),false);
 assert.equal(store.preserveDraft("A",project),false);
 assert.equal(store.draft("A").project.id,project.id);
 assert.equal(store.draft("B"),null);
 const copy=store.draft("A");copy.project.name="altered";assert.notEqual(store.draft("A").project.name,"altered");
});
test("saving named projects does not remove that owner's preserved draft",()=>{
 const {store}=fixture(),project=createStudioMoodProject();store.preserveDraft("A",project);
 store.replace("A",[{id:"one",project}]);assert.equal(store.draft("A").project.id,project.id);
 assert.throws(()=>deviceProjectKey(""));assert.throws(()=>deviceProjectKey({email:"not-an-identity"}));
});
test("legacy projects remain separate and are never silently assigned to a signed-in user",()=>{
 const {store,data}=fixture(),project=createStudioMoodProject();
 data.set("adigunlightdesign/saved-projects-v1",JSON.stringify({projects:[{id:"old",project}]}));
 assert.equal(store.legacy,undefined);assert.deepEqual(store.list("A"),[]);assert.deepEqual(store.list(null),[]);
 assert.equal(data.has(deviceProjectKey("A")),false);
});
test("first-account guest adoption never becomes another account's import or next guest's draft",()=>{
 const {store}=fixture(),project=createStudioMoodProject();project.name="Private guest continuity A";
 store.preserveDraft(null,project);store.bindGuestDraft("A",project);store.rotateGuest();
 assert.equal(store.draft(null),null);assert.equal(store.pendingGuestDraft("B"),null);
 assert.equal(store.pendingGuestDraft("A").project.name,project.name);
 store.replace("A",[{id:"A",project}]);store.rotateGuest();
 assert.deepEqual(store.list("B"),[]);assert.deepEqual(store.list(null),[]);
 assert.equal(store.list("A")[0].project.name,project.name);
});
test("reload and cloned sessionStorage never inherit a guest scope, even with reload-safe descriptors",()=>{
 const data=new Map(),sessionData=new Map();let sequence=0;
 const make=session=>createDeviceProjectStore({read:key=>({value:data.get(key)??null}),write:(key,value)=>{data.set(key,value);return {ok:true};},session:()=>({getItem:key=>session.get(key),setItem:(key,value)=>session.set(key,value)}),newId:()=>"fixture-continuity-token-"+(++sequence)});
 const a=make(sessionData),project=createStudioMoodProject();project.name="A private guest project";a.replace(null,[{id:"A",project}]);a.preserveDraft(null,project);a.allowGuestReload();
 const cloned=new Map(sessionData);cloned.set("adigunlightdesign/guest-continuity-v3",JSON.stringify({id:a.currentGuestKey().split("/").at(-1),state:"reload-safe"}));
 const b=make(cloned);assert.notEqual(b.currentGuestKey(),a.currentGuestKey());
 assert.equal(a.bindGuestDraft("verified-A",project),true);a.rotateGuest();
 assert.deepEqual(b.list(null),[]);assert.equal(b.draft(null),null);assert.equal(b.bindGuestDraft("verified-B",project),false);assert.equal(b.pendingGuestDraft("verified-B"),null);
 assert.equal(a.pendingGuestDraft("verified-A").project.name,project.name);
 const reloaded=make(sessionData);assert.deepEqual(reloaded.list(null),[]);assert.equal(reloaded.draft(null),null);assert(data.size>0,"old bytes are retained, not assigned to a new document");
});
test("shared claimed scope blocks cached draft reads and every guest mutation without rotating into a stale adoption",()=>{
 const data=new Map(),id="forced-shared-continuity-token-for-regression";let n=0;
 const options={read:key=>({value:data.get(key)??null}),write:(key,value)=>{data.set(key,value);return {ok:true};},session:()=>({setItem(){}}),newId:()=>n++<2?id:"claim-nonce-regression-"+n};
 const a=createDeviceProjectStore(options),b=createDeviceProjectStore(options),project=createStudioMoodProject();
 a.preserveDraft(null,project);b.preserveDraft(null,project);assert.equal(a.bindGuestDraft("A",project),true);
 assert.deepEqual(b.list(null),[]);assert.equal(b.draft(null),null);assert.equal(b.replace(null,[{id:"B",project}]),false);assert.equal(b.preserveDraft(null,project),false);assert.equal(b.bindGuestDraft("B",project),false);assert.equal(b.pendingGuestDraft("B"),null);
 assert.equal(a.pendingGuestDraft("A").project.id,project.id);
});
test("failed claim writes and unproven old pending imports never become adopted owner data",()=>{
 const data=new Map(),project=createStudioMoodProject();let fail=false;
 const store=createDeviceProjectStore({read:key=>({value:data.get(key)??null}),write:(key,value)=>{if(fail)return {ok:false};data.set(key,value);return {ok:true};}});
 store.preserveDraft(null,project);fail=true;assert.equal(store.bindGuestDraft("A",project),false);assert.equal(store.pendingGuestDraft("A"),null);
 data.set(deviceProjectKey("B"),JSON.stringify({pendingGuestDraft:{project,continuity:"old-unproven-continuity-token"}}));assert.equal(store.pendingGuestDraft("B"),null);
});
test("unreadable or corrupt shared claims hide cached guest data and adopted pending imports",()=>{
 const data=new Map(),project=createStudioMoodProject();let broken=false;
 const store=createDeviceProjectStore({read:key=>broken&&key.includes("guest-claim-v4")?{ok:false,value:null}:{ok:true,value:data.get(key)??null},write:(key,value)=>{data.set(key,value);return {ok:true};}});
 store.preserveDraft(null,project);assert.equal(store.bindGuestDraft("A",project),true);broken=true;
 assert.equal(store.draft(null),null);assert.deepEqual(store.list(null),[]);assert.equal(store.pendingGuestDraft("A"),null);assert.equal(store.replace(null,[]),false);assert.equal(store.preserveDraft(null,project),false);assert.equal(store.bindGuestDraft("B",project),false);
});
