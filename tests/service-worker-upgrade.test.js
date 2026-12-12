import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const code=await readFile(new URL('../src/service-worker.js',import.meta.url),'utf8');
function worker() {
  const events=new Map(),stores=new Map();let clients=[{id:'landing'},{id:'older-studio'}],claimed=0,skipped=0;
  function cache(name){if(!stores.has(name))stores.set(name,new Map());const map=stores.get(name);return{addAll:async requests=>{for(const r of requests)map.set(r.url,new Response('current'));},match:async key=>map.get(typeof key==='string'?key:key.url)?.clone()};}
  stores.set('adigunlightdesign:/:previous',new Map([['https://test/assets/old.js',new Response('old-native-chunk')]]));
  stores.set('unrelated-app',new Map());
  const self={adigunOfflineRelease:{id:'current',files:['index.html','assets/current.js']},registration:{scope:'https://test/'},skipWaiting:async()=>{skipped++;},clients:{claim:async()=>{claimed++;},matchAll:async()=>clients},addEventListener:(name,fn)=>events.set(name,fn)};
  vm.runInNewContext(code,{self,URL,Request,Set,caches:{open:async name=>cache(name),keys:async()=>[...stores.keys()],delete:async name=>stores.delete(name)},fetch:async()=>new Response('network',{status:404})});
  async function send(name,extra={}){const pending=[];let response;events.get(name)({...extra,waitUntil:p=>pending.push(p),respondWith:p=>{response=p;}});await Promise.all(pending);return response?await response:undefined;}
  return {stores,send,set clients(value){clients=value;},get skipped(){return skipped;},get claimed(){return claimed;}};
}
test('a completely cached release activates without waiting for older tabs to close',async()=>{
  const w=worker();await w.send('install');await w.send('activate');assert.equal(w.skipped,1);assert.equal(w.claimed,1);
  const html=await w.send('fetch',{request:{url:'https://test/',method:'GET',mode:'navigate'}});assert.equal(await html.text(),'current');
});
test('older Studio chunks survive until all remaining clients acknowledge the current bundle',async()=>{
  const w=worker();await w.send('install');
  await w.send('message',{source:{id:'landing'},data:{type:'ALD_CLIENT_BUNDLE',url:'https://test/assets/current.js'}});
  assert(w.stores.has('adigunlightdesign:/:previous'));
  const old=await w.send('fetch',{request:new Request('https://test/assets/old.js')});assert.equal(await old.text(),'old-native-chunk');
  await w.send('message',{source:{id:'older-studio'},data:{type:'ALD_CLIENT_BUNDLE',url:'https://test/assets/old.js'}});
  assert(w.stores.has('adigunlightdesign:/:previous'));
  w.clients=[{id:'landing'}];await w.send('message',{source:{id:'landing'},data:{type:'ALD_CLIENT_BUNDLE',url:'https://test/assets/current.js'}});
  assert(!w.stores.has('adigunlightdesign:/:previous'));assert(w.stores.has('unrelated-app'));
});
test('account requests and public metadata are never served from offline asset caches',async()=>{
  const w=worker();await w.send('install');
  for(const path of ['/api/account','/.well-known/hb-product.json'])assert.equal(await w.send('fetch',{request:new Request('https://test'+path)}),undefined);
});
