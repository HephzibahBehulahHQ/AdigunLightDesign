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
 assert.notEqual(deviceProjectKey(null),deviceProjectKey("guest"));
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
 assert.equal(store.legacy().length,1);assert.deepEqual(store.list("A"),[]);assert.deepEqual(store.list(null),[]);
 assert.equal(data.has(deviceProjectKey("A")),false);
});
