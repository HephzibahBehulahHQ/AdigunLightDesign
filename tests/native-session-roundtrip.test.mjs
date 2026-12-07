import {test,mock} from 'node:test';
import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
import {createAccount} from '../src/cloud/account.js';
import worker from '../cloudflare/account.mjs';

// Native Worker + pinned SDK integration; all provider traffic stays in this fixture.
test('native memory-only SDK restores through the product cookie, refreshes before SDK margin, and retains cloud guards',async()=>{
 let now=1800000000000,member=true,rotation=0,workerRefreshes=0,sdkRefreshes=0,dataRequests=0,providerCalls=0,workerCalls=0,sessionSequence=0,delayProbe=false,releaseProbe,probeSignal;
 const clock=mock.method(Date,'now',()=>now),jar=new Map(),accounts=[];
 const origin='https://lighting.synthetic.invalid';
 const env={SUPABASE_URL:'https://synthetic.supabase.invalid',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fixture',ACCOUNT_SECRET:'fixture-encryption-key',ACCOUNT_RPC_PROOF:'fixture-worker-proof',ACCOUNT_LIMITER:{limit:async()=>({success:true})}};
 const user={id:'00000000-0000-4000-8000-000000000001',email:'designer@synthetic.invalid',email_confirmed_at:'2026-12-01',is_anonymous:false,aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
 const encode=value=>Buffer.from(JSON.stringify(value)).toString('base64url');
 const mint=()=>({access_token:encode({alg:'HS256',typ:'JWT'})+'.'+encode({sub:user.id,email:user.email,role:'authenticated',aud:'authenticated',is_anonymous:false,session_id:'00000000-0000-4000-8000-'+String(sessionSequence).padStart(12,'0'),jti:String(rotation),iat:Math.floor(now/1000),exp:Math.floor(now/1000)+3600})+'.'+Buffer.alloc(32).toString('base64url'),refresh_token:'fixture-refresh-'+rotation,token_type:'bearer',expires_in:3600,expires_at:Math.floor(now/1000)+3600,user});
 let session=mint();
 const intercepted=mock.method(globalThis,'fetch',async(input,init={})=>{
  const url=new URL(typeof input==='string'?input:input.url??input),headers=new Headers(init.headers);providerCalls++;if(!headers.get('X-Client-Info'))workerCalls++;
  assert.equal(url.hostname,'synthetic.supabase.invalid','real provider/network access prohibited');
  if(url.pathname==='/auth/v1/otp')return Response.json({});
  if(url.pathname==='/auth/v1/verify'){sessionSequence++;session=mint();return Response.json(session);}
  if(url.pathname==='/auth/v1/token'){
   assert.equal(url.searchParams.get('grant_type'),'refresh_token');
   if(headers.get('X-Client-Info'))sdkRefreshes++;else workerRefreshes++;
   assert.equal(JSON.parse(init.body).refresh_token,session.refresh_token);rotation++;session=mint();return Response.json(session);
  }
  if(url.pathname==='/auth/v1/user')return Response.json(user);
  if(url.pathname==='/rest/v1/rpc/adigunlightdesign_has_verified_product_session'){
   assert.deepEqual(JSON.parse(init.body),{});
   const token=headers.get('Authorization')?.slice(7);const claims=JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString());
   if(claims.exp*1000<=now)return Response.json({}, {status:401});
   return Response.json(member);
  }
  if(url.pathname.startsWith('/rest/v1/rpc/adigunlightdesign_'))return Response.json(true);
  if(url.pathname==='/rest/v1/projects'){dataRequests++;assert.equal(headers.get('Accept-Profile'),'adigunlightdesign');return Response.json([]);}
  throw Error('Unsupported synthetic endpoint');
 });
 function account(){const value=createAccount({publishableKey:env.SUPABASE_PUBLISHABLE_KEY,clientFactory:(_url,key,options)=>{assert.equal(options.auth.persistSession,false);assert.equal(options.auth.autoRefreshToken,false);return createClient(env.SUPABASE_URL,key,options);},fetchImpl:async(_url,init)=>{
  if(delayProbe&&JSON.parse(init.body).step==='session'){delayProbe=false;probeSignal=init.signal;return await new Promise(resolve=>{releaseProbe=()=>resolve(Response.json({step:'signed-out'}));});}
  const response=await worker.fetch(new Request(origin+'/api/account',{method:'POST',headers:{Origin:origin,Cookie:[...jar.values()].join('; '),'Content-Type':'application/json'},body:init.body}),env);
  for(const cookie of response.headers.getSetCookie()){const pair=cookie.split(';')[0],name=pair.split('=')[0];if(pair.endsWith('='))jar.delete(name);else jar.set(name,pair);}
  return response;
 }});accounts.push(value);return value;}
 try{
  const first=account();assert.equal(await first.guestTrial(true),240000);
  await first.begin('sign-in',user.email,'Synthetic product password123');assert.equal(await first.verifyCode('123456'),'signed-in');assert.equal((await first.requireUser()).id,user.id);
  first.dispose();const restored=account();assert.equal((await restored.requireUser()).id,user.id,'recreated native SDK must restore the verified product identity');
  const durable=jar.get('__Host-adigunlightdesign-session');const at=durable.indexOf('=')+1;const changed=durable.slice(0,at)+(durable[at]==='A'?'B':'A')+durable.slice(at+1);const callsBefore=workerCalls;
  for(const [cookie,secret]of[[changed,env.ACCOUNT_SECRET],[durable,'different-product-key']]){
   const response=await worker.fetch(new Request(origin+'/api/account',{method:'POST',headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify({step:'session'})}),{...env,ACCOUNT_SECRET:secret});assert.deepEqual(await response.json(),{step:'signed-out'});
  }
  assert.equal(workerCalls,callsBefore,'tampered/wrong-key cookies fail before Worker provider calls');
  delayProbe=true;const stale=restored.restoreSession();assert.equal(typeof releaseProbe,'function');
  await restored.begin('sign-in',user.email,'Synthetic product password123');await restored.verifyCode('123456');assert.equal(probeSignal.aborted,true,'fresh auth aborts the older browser request');
  assert.equal((await restored.requireUser()).id,user.id,'new protected actions do not wait on stale restoration');releaseProbe();assert.equal(await stale,null);assert.equal(restored.user.id,user.id,'late response cannot erase newer verified identity');
  assert.deepEqual(await restored.projects.list(),[]);assert.equal(dataRequests,1);
  now+=3510000;assert.equal((await restored.requireUser()).id,user.id);assert.equal(workerRefreshes,1,'Worker refreshes before native ninety-second margin');assert.equal(sdkRefreshes,0,'no competing SDK refresh rotates the cookie token');
  assert.equal(await restored.guestTrial(true),0,'registered restoration cannot reset original four-minute lease');
  member=false;await assert.rejects(restored.projects.list(),/authRequired/);assert.equal(dataRequests,1,'revocation blocks native cloud data requests');assert.equal(restored.user,null);
  member=true;await restored.begin('sign-in',user.email,'Synthetic product password123');await restored.verifyCode('123456');
  const before=workerRefreshes;now+=43200000;await assert.rejects(restored.requireUser(),/authRequired/);assert.equal(workerRefreshes,before,'expired absolute session must not refresh');assert.equal(await restored.guestTrial(true),0);assert.ok(providerCalls>workerCalls,'real native SDK identity and scoped data calls ran');
 }finally{for(const value of accounts)value.dispose();intercepted.mock.restore();clock.mock.restore();}
});
