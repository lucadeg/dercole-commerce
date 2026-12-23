import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {createMedusaClient, validateConfig, normalizeSelection, checkoutUrl} from "../assets/medusa-store.mjs";
const config={provider:"medusa",medusa:{baseUrl:"https://medusa.example.invalid",publishableKey:"pk_public_fixture",regionId:"reg_fixture",salesChannelId:"sc_fixture",manualPayments:true,variants:{q1:"variant_fixture_1",m1:"variant_fixture_2"}}};
const fixtureCart={id:"cart_fixture",region_id:"reg_fixture",currency_code:"eur",email:"fixture@example.invalid",shipping_address:{country_code:"it"},shipping_methods:[{id:"sm_fixture"}],items:[],total:4800};
const response=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json"}});
function fixture(handler){
 const calls=[];
 const api=createMedusaClient(config,async(url,request)=>{
   const call={path:new URL(url).pathname+new URL(url).search,method:request.method,body:request.body?JSON.parse(request.body):undefined,headers:request.headers,redirect:request.redirect};
   calls.push(call);
   assert.equal(call.headers["x-publishable-api-key"],"pk_public_fixture");
   assert.equal(call.redirect,"error");
   return handler(call);
 });
 return {api,calls};
}
test("reject disabled, insecure, secret keys and duplicate variant mappings",()=>{
 for(const bad of [{provider:"reservation"},{...config,medusa:{...config.medusa,baseUrl:"http://example.invalid"}},{...config,medusa:{...config.medusa,publishableKey:"sk_not_a_public_key"}},{...config,medusa:{...config.medusa,variants:{q1:"variant_a",m1:"variant_a"}}}]) assert.throws(()=>validateConfig(bad));
});
test("selection accepts only known artwork IDs and deduplicates unique pieces",()=>{
 assert.deepEqual(normalizeSelection(["q1","q1","m1"]),["q1","m1"]);
 assert.throws(()=>normalizeSelection(["unknown"]));
 assert.equal(new URL(checkoutUrl(["q1"],"fr","https://example.invalid/checkout.html")).searchParams.get("items"),"q1");
 assert.throws(()=>checkoutUrl(["q1"],"fr","javascript:alert(1)"));
});
test("cart creation sends region and sales channel, never client prices",async()=>{
 const {api,calls}=fixture(()=>response({cart:fixtureCart}));
 assert.equal((await api.createCart()).id,"cart_fixture");
 assert.deepEqual(calls[0].body,{region_id:"reg_fixture",sales_channel_id:"sc_fixture"});
});
test("artwork mapped to real variant, already present is not duplicated",async()=>{
 let cart={...fixtureCart};
 const {api,calls}=fixture(c=>{
   if(c.method==="GET")return response({cart});
   assert.deepEqual(c.body,{variant_id:"variant_fixture_1",quantity:1});
   cart={...cart,items:[{id:"item_fixture",variant_id:"variant_fixture_1",quantity:1}]};
   return response({cart});
 });
 await api.addArtwork("cart_fixture","q1");await api.addArtwork("cart_fixture","q1");
 assert.equal(calls.filter(c=>c.method==="POST").length,1);
 await assert.rejects(api.addArtwork("cart_fixture","o2"),/unmapped_artwork/);
 await assert.rejects(api.updateLine("cart_fixture","item_fixture",2),/Unique artwork quantity/);
});
test("remove reads back server cart instead of updating client totals",async()=>{
 const {api,calls}=fixture(c=>c.method==="DELETE"?response({deleted:true}):response({cart:fixtureCart}));
 assert.equal((await api.removeLine("cart_fixture","item_fixture")).items.length,0);
 assert.deepEqual(calls.map(c=>c.method),["DELETE","GET"]);
});
test("address only sends whitelisted fields, including matching billing",async()=>{
 const {api,calls}=fixture(()=>response({cart:fixtureCart}));
 await api.updateAddress("cart_fixture","fixture@example.invalid",{first_name:"Test",last_name:"Fixture",address_1:"Fixture Street",city:"Fixture City",postal_code:"00000",country_code:"it",admin:true});
 assert.equal(calls[0].body.shipping_address.admin,undefined);
 assert.deepEqual(calls[0].body.shipping_address,calls[0].body.billing_address);
});
test("calculated shipping price and chosen option are server values",async()=>{
 const {api,calls}=fixture(c=>{
   if(c.path.includes("/calculate"))return response({shipping_option:{id:"so_calc",amount:25,price_type:"calculated"}});
   if(c.path.includes("?cart_id="))return response({shipping_options:[{id:"so_calc",price_type:"calculated"}]});
   return response({cart:fixtureCart});
 });
 assert.equal((await api.shippingOptions("cart_fixture"))[0].amount,25);
 await assert.rejects(api.chooseShipping("cart_fixture","so_wrong"),/invalid_shipping_option/);
 await api.chooseShipping("cart_fixture","so_calc");
 assert.deepEqual(calls.at(-1).body,{option_id:"so_calc"});
});
test("payment requires enabled backend manual provider and complete cart",async()=>{
 const cart={...fixtureCart,items:[{variant_id:"variant_fixture_1",quantity:1}]};
 const {api,calls}=fixture(c=>{
   if(c.path.includes("payment-providers"))return response({payment_providers:[{id:"pp_system_default"}]});
   if(c.path==="/store/payment-collections")return response({payment_collection:{id:"pay_fixture"}});
   if(c.path.includes("payment-sessions"))return response({payment_collection:{id:"pay_fixture"}});
   return response({cart});
 });
 await api.prepareManualPayment("cart_fixture");
 assert.deepEqual(calls.find(c=>c.path.endsWith("payment-sessions")).body,{provider_id:"pp_system_default"});
 const disabled=createMedusaClient({...config,medusa:{...config.medusa,manualPayments:false}},()=>{throw Error("unexpected request")});
 await assert.rejects(disabled.prepareManualPayment("cart_fixture"),/manual_unavailable/);
});
test("completion never treats a cart or error response as a confirmed order",async()=>{
 const {api,calls}=fixture(()=>response({type:"cart",cart:fixtureCart,error:{message:"payment failed"}}));
 await assert.rejects(api.completeManualOrder("cart_fixture"),/order_not_confirmed/);
 assert.equal(calls.length,1);
 const success=fixture(()=>response({type:"order",order:{id:"order_fixture",display_id:7}}));
 assert.equal((await success.api.completeManualOrder("cart_fixture")).id,"order_fixture");
});
test("customer orders require in-memory authentication and clear on logout",async()=>{
 const {api,calls}=fixture(c=>c.path.startsWith("/auth")?response({token:"jwt_fixture"}):response({orders:[{id:"order_fixture"}]}));
 await assert.rejects(api.listCustomerOrders(),/authentication_required/);
 await api.login("fixture@example.invalid","test-fixture-password");
 assert.equal((await api.listCustomerOrders())[0].id,"order_fixture");
 assert.equal(calls.at(-1).headers.Authorization,"Bearer jwt_fixture");
 api.logout();await assert.rejects(api.listCustomerOrders(),/authentication_required/);
});
test("theme and checkout have 40 real dictionaries, every referenced key populated",()=>{
 const root=new URL("../",import.meta.url);
 const directory=new URL("shopify-theme/locales/",root);
 const files=fs.readdirSync(directory).filter(name=>name.endsWith(".json"));
 assert.equal(files.length,40);
 const defaultDict=JSON.parse(fs.readFileSync(new URL("en.default.json",directory),"utf8")).commerce;
 for(const file of files){
   const dict=JSON.parse(fs.readFileSync(new URL(file,directory),"utf8")).commerce;
   assert.deepEqual(Object.keys(dict).sort(),Object.keys(defaultDict).sort());
   for(const value of Object.values(dict))assert.ok(typeof value==="string"&&value.trim());
 }
 const window={};new Function("window",fs.readFileSync(new URL("assets/commerce-locales.js",root),"utf8"))(window);
 const all=window.DERCOLE_COMMERCE_LOCALES;
 assert.equal(Object.keys(all).length,40);
 const pages=["checkout.html","account.html"];
 const keys=pages.flatMap(page=>[...fs.readFileSync(new URL(page,root),"utf8").matchAll(/data-label="([^"]+)"/g)].map(m=>m[1]));
 for(const [language,labels] of Object.entries(all))for(const key of keys)assert.ok(labels[key],language+"/"+key);
});
test("source fails closed, no fake order or fabricated customer login",()=>{
 const root=new URL("../",import.meta.url);
 const index=fs.readFileSync(new URL("index.html",root),"utf8");
 const react=fs.readFileSync(new URL("ecommerce-app/src/App.tsx",root),"utf8");
 assert.ok(!react.includes("Ordine demo inviato"));
 assert.ok(!react.includes("demo@dercole"));
 assert.ok(!index.includes("currentUser = { name: email"));
 assert.ok(index.includes("validateConfig(config)"));
 assert.ok(fs.readFileSync(new URL("assets/commerce-config.js",root),"utf8").includes('provider: "reservation"'));
});

test("Stripe is explicitly sandbox-only and cannot coexist with manual payment",()=>{
  const stripe={...config,medusa:{...config.medusa,manualPayments:false,stripeTestPublishableKey:"pk_test_fixture"}};
  assert.equal(validateConfig(stripe).stripeTestPublishableKey,"pk_test_fixture");
  assert.throws(()=>validateConfig({...stripe,medusa:{...stripe.medusa,stripeTestPublishableKey:"pk_live_fixture"}}),/stripe_test_key_required/);
  assert.throws(()=>validateConfig({...stripe,medusa:{...stripe.medusa,manualPayments:true}}),/ambiguous_payment_mode/);
});
test("Stripe session originates from the configured region provider, not a client-created charge",async()=>{
  const stripe={...config,medusa:{...config.medusa,manualPayments:false,stripeTestPublishableKey:"pk_test_fixture"}};
  const calls=[];
  const cart={...fixtureCart,items:[{variant_id:"variant_fixture_1",quantity:1}]};
  const api=createMedusaClient(stripe,async(url,request)=>{
    const p=new URL(url).pathname;
    calls.push({p,body:request.body?JSON.parse(request.body):undefined});
    if(p.includes("payment-providers"))return response({payment_providers:[{id:"pp_stripe_stripe"}]});
    if(p.endsWith("/payment-collections"))return response({payment_collection:{id:"pay_fixture"}});
    if(p.endsWith("/payment-sessions"))return response({payment_collection:{payment_sessions:[{provider_id:"pp_stripe_stripe",status:"pending",data:{client_secret:"pi_test_secret_fixture"}}]}});
    if(p.endsWith("/complete"))return response({type:"cart",cart});
    return response({cart});
  });
  const result=await api.prepareStripePayment("cart_fixture");
  assert.equal(result.clientSecret,"pi_test_secret_fixture");
  assert.deepEqual(calls.find(c=>c.p.endsWith("/payment-sessions")).body,{provider_id:"pp_stripe_stripe"});
  await assert.rejects(api.completeStripeOrder("cart_fixture"),/order_not_confirmed/);
});
test("order history loads every page and rejects repeated rows",async()=>{
 let duplicate=false;
 const {api}=fixture(c=>{
   if(c.path.startsWith("/auth"))return response({token:"fixture"});
   const offset=c.path==="/store/orders?offset=1"?1:0;
   return response({orders:[{id:offset&&!duplicate?"second":"first"}],offset,count:2});
 });
 await api.login("qa@example.invalid","fixture");
 assert.deepEqual((await api.listCustomerOrders()).map(o=>o.id),["first","second"]);
 duplicate=true;
 await assert.rejects(api.listCustomerOrders(),/invalid_order_history/);
});
test("logout invalidates pending customer requests",async()=>{
 let finish;
 const {api}=fixture(()=>new Promise(resolve=>{finish=resolve}));
 const pending=api.login("qa@example.invalid","fixture");
 api.logout();finish(response({token:"fixture"}));
 await assert.rejects(pending,/authentication_required/);
 await assert.rejects(api.listCustomerOrders(),/authentication_required/);
});
test("failed account switch never reuses a previous session",async()=>{
 let deny=false;
 const {api}=fixture(()=>deny?response({},401):response({token:"fixture"}));
 await api.login("qa@example.invalid","fixture");deny=true;
 await assert.rejects(api.login("qa2@example.invalid","fixture"));
 await assert.rejects(api.listCustomerOrders(),/authentication_required/);
});
