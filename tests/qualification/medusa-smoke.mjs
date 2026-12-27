import EmbeddedPostgres from 'embedded-postgres';
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFile, rm, mkdir, writeFile, mkdtemp } from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createMedusaClient} from '../../assets/medusa-store.mjs';
import { resolve } from 'node:path';
const cwd=resolve('../../medusa-backend');
const generated=()=>randomBytes(32).toString('hex');
const password=generated(), jwt=generated(), cookie=generated();
const port=55439, apiPort=19001, db='dercole_qa';
const pg=new EmbeddedPostgres({databaseDir:resolve('postgres-qa-'+Date.now()),user:'qa',password,port,persistent:false,autoRehydrateSymlinks:true,postgresFlags:['-h','127.0.0.1','-k',''],onLog:m=>{if(/FATAL|ERROR|ready to accept/i.test(String(m))) console.log(String(m).slice(0,1000))},onError:e=>console.error('postgres error',String(e))});
const keepAlive=setInterval(()=>{},1000);let server;const redact=s=>String(s||'').replaceAll(password,'[redacted]').replaceAll(jwt,'[redacted]').replaceAll(cookie,'[redacted]');
const configHome=await mkdtemp(resolve('qa-config-'));
await mkdir(resolve(configHome,'medusa'),{mode:0o700});
await writeFile(resolve(configHome,'medusa/config.json'),JSON.stringify({telemetry:{enabled:false}}),{mode:0o600});
const env={...process.env,REDIS_URL:"",DATABASE_URL:'postgres://qa:'+password+'@127.0.0.1:'+port+'/'+db,STORE_CORS:'http://127.0.0.1:4173',ADMIN_CORS:'http://127.0.0.1:'+apiPort,AUTH_CORS:'http://127.0.0.1:4173,http://127.0.0.1:'+apiPort,JWT_SECRET:jwt,COOKIE_SECRET:cookie,STRIPE_MODE:'disabled',MEDUSA_RUNTIME_PROFILE:'isolated-qa',XDG_CONFIG_HOME:configHome,MEDUSA_DISABLE_TELEMETRY:'true',MEDUSA_TELEMETRY_HOST:'http://127.0.0.1:1',QA_EXPORT_PATH:resolve('commerce-qa-'+generated()+'.json'),PORT:String(apiPort),HOST:'127.0.0.1',NODE_ENV:'development'};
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
  run(['exec','./src/scripts/seed-isolated-qa.ts']);
  run(['exec','./src/scripts/setup-artwork-content.ts']);
  run(['build']);
  const buildDir=resolve(cwd,'.medusa/server');
  server=spawn(process.execPath,[cli,'start','--port',String(apiPort),'--host','127.0.0.1'],{cwd:buildDir,env:{...env,NODE_ENV:'production'},stdio:['ignore','pipe','pipe']});
  let logs='';server.stdout.on('data',d=>logs+=redact(d));server.stderr.on('data',d=>logs+=redact(d));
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
  api.logout();
  await assert.rejects(api.listCustomerOrders(),e=>e.code==='authentication_required');
  await api.login(other.email,other.password);
  assert.equal((await api.listCustomerOrders()).length,0);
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
}catch(e){console.error(redact(e?.message||e||'unknown failure'));process.exitCode=1}
finally{await rm(env.QA_EXPORT_PATH,{force:true});clearInterval(keepAlive);if(server&&server.exitCode===null){server.kill('SIGTERM');await new Promise(r=>server.once('exit',r));}try{await pg.stop()}catch{}await rm(configHome,{recursive:true,force:true})}
