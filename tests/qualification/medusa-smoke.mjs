import EmbeddedPostgres from 'embedded-postgres';
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes, createHmac } from 'node:crypto';
import { readFile, rm, mkdir, writeFile, mkdtemp } from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createMedusaClient} from '../../assets/medusa-store.mjs';
import { resolve } from 'node:path';
const cwd=resolve('../../medusa-backend');
const generated=()=>randomBytes(32).toString('hex');
const shopifySecret=generated(),editorPassword=generated(),password=generated(), jwt=generated(), cookie=generated();
const port=55439, apiPort=19001, db='dercole_qa';
const databaseDir=resolve('postgres-qa-'+generated());
const pg=new EmbeddedPostgres({databaseDir,user:'qa',password,port,persistent:false,autoRehydrateSymlinks:true,postgresFlags:['-h','127.0.0.1','-k',''],onLog:m=>{if(/FATAL|ERROR|ready to accept/i.test(String(m))) console.log(String(m).slice(0,1000))},onError:e=>console.error('postgres error',String(e))});
const keepAlive=setInterval(()=>{},1000);let server;const redact=s=>String(s||'').replaceAll(shopifySecret,'[redacted]').replaceAll(editorPassword,'[redacted]').replaceAll(password,'[redacted]').replaceAll(jwt,'[redacted]').replaceAll(cookie,'[redacted]');
const configHome=await mkdtemp(resolve('qa-config-'));
await mkdir(resolve(configHome,'medusa'),{mode:0o700});
await writeFile(resolve(configHome,'medusa/config.json'),JSON.stringify({telemetry:{enabled:false}}),{mode:0o600});
const env={...process.env,SHOPIFY_ORDER_SYNC:'enabled',SHOPIFY_ORDER_SHOP:'qa-fixture.myshopify.com',SHOPIFY_ORDER_WEBHOOK_SECRET:shopifySecret,REDIS_URL:"",DATABASE_URL:'postgres://qa:'+password+'@127.0.0.1:'+port+'/'+db,STORE_CORS:'http://127.0.0.1:4173',ADMIN_CORS:'http://127.0.0.1:'+apiPort,AUTH_CORS:'http://127.0.0.1:4173,http://127.0.0.1:'+apiPort,JWT_SECRET:jwt,COOKIE_SECRET:cookie,STRIPE_MODE:'disabled',MEDUSA_RUNTIME_PROFILE:'isolated-qa',XDG_CONFIG_HOME:configHome,MEDUSA_DISABLE_TELEMETRY:'true',MEDUSA_TELEMETRY_HOST:'http://127.0.0.1:1',QA_EXPORT_PATH:resolve('commerce-qa-'+generated()+'.json'),PORT:String(apiPort),HOST:'127.0.0.1',NODE_ENV:'development'};
const cli=resolve(cwd,'node_modules/@medusajs/cli/cli.js');
function run(args){
  const r=spawnSync(process.execPath,[cli,...args],{cwd,env,encoding:'utf8',timeout:240000,maxBuffer:20*1024*1024});
  console.log(args.join(' '),'exit',r.status);
  if(r.status!==0){console.error(redact((r.stdout||'')+'\n'+(r.stderr||'')).slice(-7000));throw Error('CLI failure')}
  console.log(redact(r.stdout).split('\n').filter(l=>/migrat|build|success|complete/i.test(l)).slice(-8).join('\n'));
}
try{
  const privacy=spawnSync(process.execPath,['-e',`const t=require('@medusajs/telemetry');if(t.flush || new t.Telemeter().isTrackingEnabled())process.exit(1)`],{env,cwd});
  assert.equal(privacy.status,0,'Medusa telemetry must be disabled before starting QA');
  console.log('Medusa telemetry disabled');
  console.log('Initializing isolated PostgreSQL');await pg.initialise();console.log('Initialized');await pg.start();console.log('Started');await pg.createDatabase(db);console.log('Real PostgreSQL started on isolated loopback');
  run(['db:migrate']);
  env.QA_EDITOR_PASSWORD=editorPassword;
  try {run(['exec','./src/scripts/seed-isolated-qa.ts'])} finally {delete env.QA_EDITOR_PASSWORD}

  run(['exec','./src/scripts/setup-artwork-content.ts']);
  run(['build']);
  const buildDir=resolve(cwd,'.medusa/server');
  server=spawn(process.execPath,[cli,'start','--port',String(apiPort),'--host','127.0.0.1'],{cwd:buildDir,env:{...env,NODE_ENV:'production'},stdio:['ignore','pipe','pipe']});
  let logs='';server.stdout.on('data',d=>logs=(logs+redact(d)).slice(-16000));server.stderr.on('data',d=>logs=(logs+redact(d)).slice(-16000));
  let response;for(let i=0;i<60;i++){try{response=await fetch('http://127.0.0.1:'+apiPort+'/health');if(response.ok)break}catch{}if(server.exitCode!==null)break;await new Promise(r=>setTimeout(r,1000))}
  if(!response?.ok){console.error(logs.slice(-5000));throw Error('Backend health failed')}
  console.log('Medusa real health HTTP',response.status);
  const deny=await fetch('http://127.0.0.1:'+apiPort+'/admin/products');console.log('Unauthenticated admin HTTP',deny.status);
  if(![401,403].includes(deny.status))throw Error('Unexpected public admin');
  const store=await fetch('http://127.0.0.1:'+apiPort+'/store/products');console.log('Store without publishable key HTTP',store.status);
  if(store.ok)throw Error('Unexpected store access without key');
  console.log('Isolated runtime smoke PASS');
  const config=JSON.parse(await readFile(env.QA_EXPORT_PATH,'utf8'));
  const api=createMedusaClient(config,(url,init)=>fetch(url,{...init,headers:{...init.headers,connection:'close'}}));
  assert.equal(config.medusa.baseUrl,'http://127.0.0.1:'+apiPort);
  const contentUrl=config.medusa.baseUrl+'/store/artwork-content';
  const secured=await fetch(config.medusa.baseUrl+'/admin/artwork-content');
  assert.ok([401,403].includes(secured.status));
  const content=await fetch(contentUrl,{headers:{'x-publishable-api-key':config.medusa.publishableKey}});
  assert.equal(content.status,200);
  const records=await content.json();
  assert.equal(Object.keys(records).length,8);
  assert.deepEqual(records.q1,{reviews:[]});
  console.log('Private media administration and public catalog projection PASS');
  const editorUrl=config.medusa.baseUrl+'/admin/artwork-content';
  const signIn=await fetch(config.medusa.baseUrl+'/auth/user/emailpass',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({email:'editor@example.invalid',password:editorPassword})
  });
  assert.equal(signIn.status,200);
  const auth={Authorization:'Bearer '+(await signIn.json()).token,'Content-Type':'application/json'};
  const getEditor=async()=>{const r=await fetch(editorUrl,{headers:auth});assert.equal(r.status,200);return r.json()};
  const getPublic=async()=>{const r=await fetch(contentUrl,{headers:{'x-publishable-api-key':config.medusa.publishableKey}});assert.equal(r.status,200);return r.json()};
  const save=(content,revision=0,confirmed=true)=>fetch(editorUrl,{method:'POST',headers:auth,body:JSON.stringify({artwork:'q1',revision,content,confirmed})});
  const fixture={instagram:'https://www.instagram.com/reel/FixtureCode/',youtube:'https://youtu.be/FixtureCode',tiktok:'https://www.tiktok.com/@fixture/video/1234567890123456789',reviews:[{author:'Test',text:'Local fixture',rating:5,lang:'it'}]};
  assert.equal((await getEditor()).rows.length,8);
  assert.equal((await save(fixture,0,false)).status,400);
  assert.equal((await save({...fixture,youtube:'https://example.invalid/video'})).status,400);
  const writes=await Promise.all([save(fixture),save({...fixture,reviews:[]})]);
  assert.deepEqual(writes.map(r=>r.status).sort(),[200,409]);
  const winner=await writes.find(r=>r.status===200).json();
  assert.equal(winner.revision,1);
  assert.deepEqual((await getPublic()).q1,winner.content);
  assert.deepEqual((await getEditor()).rows.find(r=>r.artwork==='q1').content,winner.content);
  assert.equal((await save(fixture,1)).status,200);
  assert.deepEqual((await getPublic()).q1,fixture);
  assert.equal((await save({reviews:[]},2)).status,200);
  assert.deepEqual((await getPublic()).q1,{instagram:'',youtube:'',tiktok:'',reviews:[]});
  console.log('Authenticated editor, conflict handling, review publication and withdrawal PASS');
  const shopifyUrl=config.medusa.baseUrl+'/webhooks/shopify-orders';
  const shopifyAdmin=config.medusa.baseUrl+'/admin/shopify-orders';
  assert.ok([401,403].includes((await fetch(shopifyAdmin)).status));
  const orderFixture={admin_graphql_api_id:'gid://shopify/Order/101',updated_at:'2026-12-01T10:00:00Z',cancelled_at:null,test:false,financial_status:'paid',fulfillment_status:null,line_items:[{sku:'DE-Q-1690',quantity:1,current_quantity:1}],email:'private@example.invalid'};
  const deliver=(payload,valid=true,domain='qa-fixture.myshopify.com')=>{
    const body=JSON.stringify(payload,null,2);
    const signature=createHmac('sha256',shopifySecret).update(valid?body:body+' ').digest('base64');
    return fetch(shopifyUrl,{method:'POST',headers:{'Content-Type':'application/json','x-shopify-hmac-sha256':signature,'x-shopify-shop-domain':domain,'x-shopify-topic':'orders/updated'},body});
  };
  assert.equal((await deliver(orderFixture,false)).status,401);
  assert.equal((await deliver(orderFixture,true,'other.myshopify.com')).status,401);
  const deliveries=await Promise.all([deliver(orderFixture),deliver(orderFixture)]);
  assert.deepEqual(deliveries.map(r=>r.status),[200,200]);
  const readAudit=async()=>{const r=await fetch(shopifyAdmin,{headers:auth});assert.equal(r.status,200);return r.json()};
  let audit=await readAudit();assert.equal(audit.rows.length,1);assert.equal(audit.rows[0].conflict,false);
  assert.ok(!JSON.stringify(audit).includes('private@example.invalid'));
  assert.equal((await deliver({...orderFixture,updated_at:'2026-11-30T10:00:00Z',financial_status:'pending'})).status,200);
  assert.equal((await readAudit()).rows[0].snapshot.financial,'paid');
  assert.equal((await deliver({...orderFixture,financial_status:'refunded'})).status,200);
  assert.equal((await readAudit()).rows[0].conflict,true);
  assert.equal((await deliver({...orderFixture,updated_at:'2026-12-02T10:00:00Z',cancelled_at:'2026-12-02T10:00:00Z'})).status,200);
  audit=await readAudit();assert.equal(audit.rows[0].snapshot.cancelled,true);assert.equal(audit.rows[0].conflict,false);
  console.log('Shopify raw HMAC, merchant restriction, concurrent delivery, stale/conflict handling and private audit PASS');
  const reviewUrl=config.medusa.baseUrl+'/admin/artwork-reviews';
  assert.ok([401,403].includes((await fetch(reviewUrl)).status));
  const queue=await fetch(reviewUrl,{headers:auth});
  assert.equal(queue.status,200);assert.deepEqual((await queue.json()).rows,[]);
  async function createCustomer(email) {
    const password=generated();
    const post=async(path,body,token)=>{
      const headers={'Content-Type':'application/json','x-publishable-api-key':config.medusa.publishableKey};
      if(token)headers.Authorization='Bearer '+token;
      const r=await fetch(config.medusa.baseUrl+path,{method:'POST',headers,body:JSON.stringify(body),redirect:'error'});
      if(!r.ok)throw Error('Local customer setup failed '+path+' '+r.status);
      return r.json();
    };
    const identity=await post('/auth/customer/emailpass/register',{email,password});
    assert.ok(identity.token);
    const {customer}=await post('/store/customers',{email,first_name:'QA',last_name:'Fixture'},identity.token);
    assert.ok(customer.id);
    return {email,password};
  }
  const owner=await createCustomer('qa@example.invalid');
  const other=await createCustomer('qa-other@example.invalid');
  await api.login(owner.email,owner.password);
  assert.equal((await api.listCustomerOrders()).length,0);
  console.log('Customer registration and login PASS');
  const a=await api.createCart();
  const bad=await fetch(config.medusa.baseUrl+'/store/carts/'+a.id+'/line-items',{method:'POST',headers:{'Content-Type':'application/json','x-publishable-api-key':config.medusa.publishableKey},body:JSON.stringify({variant_id:config.medusa.variants.q1,quantity:2})});
  console.log('Unique artwork quantity two rejected HTTP',bad.status);
  assert.equal(bad.status,400);
  let cart=await api.addArtwork(a.id,'q1');
  assert.equal(cart.items.length,1);console.log('Real add to cart',cart.items.length);
  const duplicate=await api.addArtwork(a.id,'q1');assert.equal(duplicate.items[0].quantity,1);
  cart=await api.updateAddress(a.id,'qa@example.invalid',{first_name:'QA',last_name:'Fixture',address_1:'QA address',city:'QA city',postal_code:'00000',country_code:'it'});
  const options=await api.shippingOptions(a.id);assert.ok(options.length);console.log('Real shipping options',options.length);
  cart=await api.chooseShipping(a.id,options[0].id);
  await api.prepareManualPayment(a.id);
  const order=await api.completeManualOrder(a.id);assert.ok(order.id);console.log('Real isolated order created (manual, no charge):',order.id);
  const history=await api.listCustomerOrders();
  assert.equal(history.length,1);
  assert.equal(history[0].id,order.id);
  assert.deepEqual((await api.reviewChoices(order.id)).choices,[]);
  await assert.rejects(api.submitReview(order.id,"q1",{author:"QA",text:"Fixture review",lang:"en",rating:5}),e=>e.status===403);

  api.logout();
  await assert.rejects(api.listCustomerOrders(),e=>e.code==='authentication_required');
  await api.login(other.email,other.password);
  assert.equal((await api.listCustomerOrders()).length,0);
  assert.deepEqual((await api.reviewChoices(order.id)).choices,[]);
  await assert.rejects(api.submitReview(order.id,"q1",{author:"QA",text:"Fixture review",lang:"en",rating:5}),e=>e.status===403);
  api.logout();
  console.log('Order ownership, logout and customer separation PASS');
  const b=await api.createCart();await assert.rejects(api.addArtwork(b.id,'q1'),e=>e.code==='request_failed'&&[400,409,422].includes(e.status));
  console.log('Second purchase of sole stock rejected');
  env.QA_ORDER_ID=order.id;
  run(['exec','./src/scripts/cancel-isolated-qa.ts']);
  await api.login(owner.email,owner.password);
  const canceled=await api.listCustomerOrders();
  assert.equal(canceled.find(item=>item.id===order.id)?.status,'canceled');
  api.logout();
  console.log('Canceled order visible to customer PASS');
  const restored=await api.addArtwork(b.id,'q1');
  assert.equal(restored.items.length,1);
  console.log('Checkout, reservation, cancellation and stock release PASS');
  run(['exec','./src/scripts/seed-review-isolated-qa.ts']);
  await api.login(owner.email,owner.password);
  const completed=(await api.listCustomerOrders()).find(v=>v.status==="completed");
  assert.ok(completed);
  const choices=(await api.reviewChoices(completed.id)).choices;
  assert.deepEqual(choices.map(v=>v.artwork).sort(),["q1","q2"]);
  const review={author:"QA",text:"Isolated review fixture",lang:"en",rating:5};
  await assert.rejects(api.submitReview(completed.id,"m1",review),e=>e.status===403);
  assert.equal((await api.submitReview(completed.id,"q1",review)).status,"pending");
  await assert.rejects(api.submitReview(completed.id,"q1",review),e=>e.status===409);
  await api.submitReview(completed.id,"q2",review);
  assert.equal((await getPublic()).q1.reviews.length,0);
  const pending=(await (await fetch(reviewUrl,{headers:auth})).json()).rows;
  assert.equal(pending.length,2);
  assert.ok(pending.every(row=>!row.customer_id&&!row.order_id));
  const moderate=(id,action)=>fetch(reviewUrl,{method:"POST",headers:auth,body:JSON.stringify({id,action})});
  assert.equal((await moderate(pending.find(v=>v.artwork==="q1").id,"approve")).status,200);
  assert.equal((await moderate(pending.find(v=>v.artwork==="q2").id,"reject")).status,200);
  assert.deepEqual((await getPublic()).q1.reviews,[review]);
  assert.equal((await getPublic()).q2.reviews.length,0);
  assert.equal((await moderate(pending.find(v=>v.artwork==="q1").id,"approve")).status,409);
  assert.equal((await api.reviewChoices(completed.id)).choices.length,0);
  api.logout();
  console.log("Customer review consent, eligibility, duplicate prevention, moderation and public projection PASS");

}catch(e){console.error(redact(e?.message||e||'unknown failure'));process.exitCode=1}
finally{await rm(env.QA_EXPORT_PATH,{force:true});clearInterval(keepAlive);if(server&&server.exitCode===null){server.kill('SIGTERM');await new Promise(r=>server.once('exit',r));}try{await pg.stop();await rm(databaseDir,{recursive:true,force:true})}catch{}await rm(configHome,{recursive:true,force:true})}
