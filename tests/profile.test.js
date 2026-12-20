import test from 'node:test';import assert from 'node:assert/strict';
import {profileValue,createProfileStore} from '../src/cloud/profile.js';
test('profile fields validate limits and forbid active image formats',()=>{
 assert.deepEqual(profileValue({displayName:'  Name  ',avatar:''}),{displayName:'Name',avatar:''});
 for(const value of [{displayName:'a'.repeat(121)},{avatar:'data:image/svg+xml;base64,AAAA'},{avatar:'javascript:alert(1)'},{avatar:'x'.repeat(350001)}])assert.throws(()=>profileValue(value),/profileInvalid/);
});
test('profile reads and writes bind the verified owner and preserve actual persisted values',async()=>{
 const calls=[];let stored=null;
 const query={select(){return this},eq(k,v){calls.push([k,v]);return this},maybeSingle:async()=>({data:stored,error:null}),upsert(row){calls.push(row);stored=row;return this},single:async()=>({data:stored,error:null})};
 const client={schema(name){assert.equal(name,'adigunlightdesign');return {from(table){assert.equal(table,'profiles');return query}}}};
 const profile=createProfileStore({client,withUser:fn=>fn('verified-owner-A')});
 assert.deepEqual(await profile.read(),{displayName:'',avatar:''});
 assert.deepEqual(await profile.save({displayName:'A',avatar:''}),{displayName:'A',avatar:''});
 assert.deepEqual(calls,[['user_id','verified-owner-A'],{user_id:'verified-owner-A',display_name:'A',avatar_data_url:''}]);
});
test('missing schema never claims a saved profile',async()=>{
 const q={select(){return this},eq(){return this},maybeSingle:async()=>({error:{code:'PGRST205'}})};
 const profile=createProfileStore({client:{schema:()=>({from:()=>q})},withUser:fn=>fn('A')});
 await assert.rejects(profile.read(),/profileUnavailable/);
});
