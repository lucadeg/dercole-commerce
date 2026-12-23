import {chromium} from 'playwright-core';
import binary from '@sparticuz/chromium';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {existsSync} from 'node:fs';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || await binary.executablePath(),headless:true,args:['--no-sandbox']});
async function open(site,width,height,lang='it'){
 const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 page.setDefaultTimeout(12000);
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>{
  const u=new URL(route.request().url()),path=u.pathname==='/'?'/index.html':u.pathname;
  if(u.origin!=='http://127.0.0.1'||!/^\/(index.html|checkout.html|account.html|assets\/[\w./-]+)$/.test(path))return route.abort();
  let file=resolve(site==='react'?'../../ecommerce-app/dist':'../..','.'+path);
  if(!existsSync(file)&&site==='static')file=resolve('../../ecommerce-app/public','.'+path);
  return existsSync(file)?route.fulfill({path:file}):route.abort();
 });
 await page.goto('http://127.0.0.1/?lang='+lang,{waitUntil:'domcontentloaded'});
 await page.waitForSelector(site==='react'?'.p-card':'.ec-card',{state:'attached'});
 await page.evaluate(()=>document.fonts.ready);
 return page;
}
const errors=[];
const devices=[[320,568,'it'],[360,800,'de'],[375,667,'fr'],[390,844,'it'],[412,915,'ar'],[430,932,'ja'],[768,1024,'en'],[820,1180,'he'],[1024,768,'es'],[844,390,'it'],[667,375,'de'],[568,320,'ar']];
async function check(p,selectors){
 const issues=await p.evaluate(selectors=>{
  const failures=[];
  if(document.documentElement.scrollWidth>innerWidth+2)failures.push('page overflow');
  for(const s of selectors){
   const el=document.querySelector(s);
   if(!el){failures.push(s+' missing');continue}
   const r=el.getBoundingClientRect();
   if(r.left< -2||r.right>innerWidth+2||r.top< -2||r.bottom>innerHeight+2||!r.width||!r.height)failures.push([s,...[r.left,r.top,r.right,r.bottom].map(Math.round)]);
   if(el.scrollWidth>el.clientWidth+3)failures.push([s,'overflow',el.scrollWidth-el.clientWidth]);
  }
  return failures;
 },selectors);
 assert.deepEqual(issues,[]);
}
async function run(site,width,height,lang){
 const p=await open(site,width,height,lang);
 const tap=s=>p.locator(s).first().tap();
 const snap=async label=>{if(process.env.QA_CAPTURE)await p.screenshot({path:'tmp/'+site+width+label+'.jpg'})};
 try{
  const react=site==='react';
  await p.waitForTimeout(300);
  await check(p,react?['.site-header','.tour-menu','.header-tools','.door-center-ui .btn-gold']:['#header','.tour-menu','.hdr-actions','#open-cart','#enter-btn']);
  await tap('.tour-menu');
  await p.waitForSelector('#tour-nav');
  await tap('.tour-menu');
  if(react){
   await tap('.door-center-ui .btn-gold');
   await p.waitForSelector('.door-facade',{state:'detached'});
   await snap('lab');
   await tap('.lab-copy .chapter-pill:nth-child(3)');
   await tap('.lab-copy .btn-outline');
   await tap('.p-actions button');
   await check(p,['dialog','.close-x']);
   await tap('.artwork-detail .btn-gold');
   await check(p,['dialog.drawer','.selection-row']);
   await tap('.selection-row button');
   await tap('.close-x');
   assert.equal(await p.locator('.badge-cnt').textContent(),'0');
  }else{
   await tap('#enter-btn');
   const stage=target=>p.waitForFunction(t=>Math.abs(smoothP-t)<.002,target);
   await stage(.22);
   await check(p,['#workshop-caption','#tour-next']);
   await tap('#tour-next');await stage(.34);
   await check(p,['.artisan-grid','#tour-next']);
   await tap('#tour-next');await stage(.42);
   await tap('#tour-next');await stage(.49);
   await tap('[data-start-cat="mobili"]');await stage(.56);
   await p.waitForFunction(()=>document.querySelector('#gallery-bar').getBoundingClientRect().bottom<=innerHeight+1);
   await snap('gallery');
   await check(p,['.exhibit[data-idx="0"]','#gallery-bar','#gbar-next']);
   assert.equal(await p.locator('.exhibit').first().getAttribute('data-id'),'m1');
   await tap('#gbar-next');await stage(.62);
   if(width===390){
    await p.setViewportSize({width:height,height:width});
    await p.waitForTimeout(600);await stage(.62);
    await check(p,['.exhibit[data-idx="1"]','#gallery-bar']);
    await p.setViewportSize({width,height});
    await p.waitForTimeout(600);await stage(.62);
   }
   await tap('#gbar-prev');await stage(.56);
   await tap('.exhibit[data-idx="0"] .ex-btn');
   await check(p,['#product-modal .modal-card','#product-modal .modal-close']);
   if(process.env.QA_CAPTURE)await p.waitForTimeout(550);
   await snap('detail');
   await tap('#prod-add');
   await p.waitForFunction(()=>Math.abs(document.querySelector('#cart-drawer').getBoundingClientRect().left)<1);
   await check(p,['#cart-drawer','.cart-item','#cart-checkout']);
   await snap('cart');
   await tap('#cart-checkout');
   await check(p,['#contact-modal .modal-card']);
   assert.ok((await p.locator('#cf-msg').inputValue()).length);
   await tap('[data-close="contact-modal"]');
   await tap('#open-cart');await tap('[data-rm]');await tap('#close-cart');
   assert.equal(await p.locator('#cart-count').textContent(),'0');
   await p.locator('#ec-catalogo').evaluate(el=>el.scrollIntoView());
   await p.waitForTimeout(750);
   await snap('catalog');
   await p.selectOption('#ec-cat-filter','mobili');
   assert.equal(await p.locator('.ec-card').count(),2);
   await tap('.ec-card-foot button');
   await tap('[data-close="product-modal"]');
  }
  if(!react){
   for(const view of ['account','checkout']){
    await p.goto('http://127.0.0.1/'+view+'.html?lang='+lang);
    await check(p,['header','header .brand']);
   }
  }
  console.log('PASS',site,width,height,lang);
 }catch(e){console.error('FAIL',site,width,height,lang,e.message.slice(0,420));await snap('fail');process.exitCode=1}
 finally{await p.close()}
}
try{
 for(const d of devices.filter(d=>!process.argv[2]||process.argv.slice(2).includes(String(d[0])))){
  for(const site of ['static','react'])await run(site,...d);
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
