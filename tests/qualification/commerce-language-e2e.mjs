import {chromium} from 'playwright-core';
import binary from '@sparticuz/chromium';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

// Browser privacy regression with isolated responses. No external traffic.
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || await binary.executablePath(),headless:true,args:['--no-sandbox']});
try {
 const p=await browser.newPage({viewport:{width:360,height:800},hasTouch:true,isMobile:true});
 const errors=[];
 p.on('pageerror',err=>errors.push(err.message));
 p.setDefaultTimeout(6000);
 const config={provider:'medusa',medusa:{baseUrl:'http://127.0.0.1',publishableKey:'pk_public_fixture',regionId:'reg_fixture',salesChannelId:'sc_fixture',manualPayments:true,variants:{q1:'variant_fixture_1'}}};
 const base=config.medusa.baseUrl;
 const key='dercole_medusa_'+base+'_reg_fixture';
 const cart={id:'cart_fixture',currency_code:'eur',total:100,items:[{id:'one',title:'Artwork',total:100}]};
 await p.addInitScript(({key})=>sessionStorage.setItem(key,'cart_fixture'),{key});
 await p.route('**/*',route=>{
   const url=new URL(route.request().url()),path=url.pathname;
   if(url.origin!==base)return route.abort();
   if(path==='/assets/commerce-config.js')return route.fulfill({contentType:'text/javascript',body:'window.DERCOLE_COMMERCE_CONFIG='+JSON.stringify(config)});
   if(path==='/store/regions/reg_fixture')return route.fulfill({json:{region:{countries:[{iso_2:'it'}]}}});
   if(path==='/store/carts/cart_fixture')return route.fulfill({json:{cart}});
   if(path==='/store/shipping-options')return route.fulfill({json:{shipping_options:[]}});
   if(['/checkout.html','/assets/checkout.mjs','/assets/medusa-store.mjs','/assets/checkout.css','/assets/commerce-locales.js'].includes(path))return route.fulfill({path:resolve('../..'+path)});
   return route.abort();
 });
 for(const lang of ['it','de','ar','ja']){
   await p.goto(base+'/checkout.html?lang='+lang);
   await p.waitForSelector('#address-form:not([hidden])');
   const labels=await p.evaluate(lang=>window.DERCOLE_COMMERCE_LOCALES[lang],lang);
   for(const link of await p.locator('header a').all())assert.equal(await link.evaluate(a=>a.href),base+'/?lang='+lang);
   await p.evaluate(()=>{
     const form=document.querySelector('#address-form');
     for(const input of form.querySelectorAll('input'))input.value=input.type==='email'?'test@example.invalid':'sample';
     form.requestSubmit();
   });
   await p.waitForFunction(msg=>document.querySelector('#status').textContent===msg,labels.shipping_unavailable);
   assert.ok(await p.isEnabled('#address-form button'));
   await p.evaluate(key=>sessionStorage.setItem(key+'_pending','cart_fixture'),key);
   await p.reload();
   await p.waitForFunction(msg=>document.querySelector('#status').textContent===msg,labels.order_pending);
   assert.ok(await p.isHidden('#retry'));
   await p.evaluate(key=>sessionStorage.removeItem(key+'_pending'),key);
 }
 assert.deepEqual(errors,[]);
 console.log('Localized checkout errors and return links PASS');
}finally{await browser.close()}
