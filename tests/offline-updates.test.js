import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerOfflineUpdates} from '../src/offline-updates.js';
function context(hash='') {
  const scope=new EventTarget();let reloads=0,updates=0;const messages=[];
  scope.location={hash,reload(){reloads++;}};
  const serviceWorker=new EventTarget();
  const controller=()=>({postMessage:message=>messages.push(message)});
  serviceWorker.controller=controller();
  serviceWorker.register=async()=>({update:async()=>{updates++;}});
  return {scope,serviceWorker,messages,controller,get reloads(){return reloads;},get updates(){return updates;}};
}
test('safe landing refreshes once after controller replacement and remembers the exercise first',async()=>{
  const c=context();let remembered=0;
  await registerOfflineUpdates({...c,scriptUrl:'https://test/assets/current.js',canReload:()=>true,beforeReload:()=>remembered++});
  c.serviceWorker.controller=c.controller();c.serviceWorker.dispatchEvent(new Event('controllerchange'));
  c.serviceWorker.dispatchEvent(new Event('controllerchange'));
  assert.equal(c.reloads,1);assert.equal(remembered,1);
  assert(c.messages.some(message=>message.type==='ALD_CLIENT_BUNDLE'));
});
test('an opened Studio stays intact even after returning to the landing',async()=>{
  const c=context();await registerOfflineUpdates({...c,canReload:()=>true});
  c.scope.location.hash='#AdigunStudio';c.scope.dispatchEvent(new Event('hashchange'));
  c.scope.location.hash='';c.scope.dispatchEvent(new Event('hashchange'));
  c.serviceWorker.controller=c.controller();c.serviceWorker.dispatchEvent(new Event('controllerchange'));
  assert.equal(c.reloads,0);
});
test('dirty work and a direct Studio entry never reload automatically',async()=>{
  for(const [hash,allowed] of [['',false],['#AdigunStudio',true]]) {
    const c=context(hash);await registerOfflineUpdates({...c,canReload:()=>allowed});
    c.serviceWorker.controller=c.controller();c.serviceWorker.dispatchEvent(new Event('controllerchange'));
    assert.equal(c.reloads,0);
  }
});
test('first installation does not refresh; focus checks are bounded and listeners clean up',async()=>{
  const c=context();c.serviceWorker.controller=null;
  const cleanup=await registerOfflineUpdates({...c,canReload:()=>true});
  c.serviceWorker.controller=c.controller();c.serviceWorker.dispatchEvent(new Event('controllerchange'));
  c.scope.dispatchEvent(new Event('focus'));c.scope.dispatchEvent(new Event('focus'));
  assert.equal(c.reloads,0);assert.equal(c.updates,1);
  cleanup();c.serviceWorker.controller=c.controller();c.serviceWorker.dispatchEvent(new Event('controllerchange'));
  assert.equal(c.reloads,0);
});
