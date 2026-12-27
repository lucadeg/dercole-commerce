import {chromium} from 'playwright-core';
import binary from '@sparticuz/chromium';
import {resolve} from 'node:path';
import {readFile,readdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';

const backend=resolve('../../medusa-backend');
const require=createRequire(backend+'/package.json');
const {build}=require('esbuild');
const result=await build({stdin:{resolveDir:backend,contents:`
import React from "react";
import {createRoot} from "react-dom/client";
import Artwork from "./src/admin/routes/artwork-content/page.tsx";
import Orders from "./src/admin/routes/shopify-orders/page.tsx";
import {messages} from "./src/admin/i18n/messages";
window.testLocales=messages;
createRoot(document.getElementById("root")).render(location.pathname==="/orders"?<Orders/>:<Artwork/>);
`,loader:'tsx'},bundle:true,write:false,jsx:'automatic',platform:'browser',define:{'process.env.NODE_ENV':'"production"'}});
const js=result.outputFiles[0].text;
const assets=resolve(backend,'.medusa/server/public/admin/assets');
const cssName=(await readdir(assets)).find(name=>name.endsWith('.css'));
assert.ok(cssName,'Build the actual admin CSS before browser qualification');
const css=await readFile(resolve(assets,cssName),'utf8');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||await binary.executablePath(),headless:true,args:['--no-sandbox']});
try {
 const page=await browser.newPage({viewport:{width:360,height:800},hasTouch:true,isMobile:true,locale:'it-IT'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const artwork={artwork:'q1',revision:0,content:{instagram:'',youtube:'',tiktok:'',reviews:[]},suggestions:{youtube:'https://youtu.be/FixtureCode'}};
 const audit={enabled:true,truncated:true,rows:[{snapshot:{orderId:'gid://shopify/Order/123',updatedAt:'2026-12-01T10:00:00Z',test:false,cancelled:false,financial:'paid',fulfillment:'partially_fulfilled',lines:[{sku:'DE-Q-1690',quantity:1,current:1}]},conflict:true,receivedAt:'2026-12-01T11:00:00Z',flags:[{sku:'DE-Q-1690',code:'possible_cross_channel_overlap'}]}]};
 let saved=0;
 await page.route('**/*',route=>{
  const u=new URL(route.request().url()),path=u.pathname;
  if(u.origin!=='http://127.0.0.1')return route.abort();
  if(path==='/artworks'||path==='/orders')return route.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/admin.css"><div id="root"></div><script src="/fixture.js"></script>'});
  if(path==='/fixture.js')return route.fulfill({contentType:'text/javascript',body:js});
  if(path==='/admin.css')return route.fulfill({contentType:'text/css',body:css});
  if(path==='/admin/artwork-content'){
   if(route.request().method()==='POST'){
    const payload=route.request().postDataJSON();assert.equal(payload.confirmed,true);saved++;
    return route.fulfill({json:{...artwork,revision:1,content:payload.content}});
   }
   return route.fulfill({json:{rows:[artwork],skus:{q1:'DE-Q-1690'}}});
  }
  if(path==='/admin/artwork-reviews')return route.fulfill({json:{rows:[]}});
  if(path==='/admin/shopify-orders')return route.fulfill({json:audit});
  return route.abort();
 });
 await page.goto('http://127.0.0.1/artworks');await page.waitForSelector('form');
 const messages=await page.evaluate(()=>window.testLocales);
 assert.equal(Object.keys(messages).length,40);
 for(const [path,key] of [['artworks','media'],['orders','reconciliation']]){
  await page.goto('http://127.0.0.1/'+path);
  await page.waitForSelector(path==='artworks'?'form':'article');
  for(const [lang,copy] of Object.entries(messages)){
   await page.locator('main select').first().selectOption(lang);
   assert.equal(await page.locator('main h1').textContent(),copy[key]);
   assert.equal(await page.locator('main').getAttribute('lang'),lang);
   assert.equal(await page.locator('main').getAttribute('dir'),['ar','he','fa','ur'].includes(lang)?'rtl':'ltr');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),path+'/'+lang+' overflow');
   if(path==='orders'){
    assert.ok((await page.locator('article').textContent()).includes(copy.paid));
    assert.ok((await page.locator('article').textContent()).includes(copy.partially_fulfilled));
    assert.ok((await page.locator('article').textContent()).includes(copy.overlap));
   }
  }
 }
 await page.locator('main select').first().selectOption('ar');
 await page.goto('http://127.0.0.1/artworks');await page.waitForSelector('form');
 assert.equal(await page.locator('main').getAttribute('lang'),'ar');
 await page.locator('form input[type=url]').nth(1).fill('https://youtu.be/FixtureCode');
 await page.locator('form input[type=checkbox]').check();
 await page.locator('form input[type=url]').nth(1).fill('https://youtu.be/OtherClip01');
 assert.equal(await page.locator('form input[type=checkbox]').isChecked(),false);
 await page.locator('form input[type=checkbox]').check();
 await page.locator('form button[type=submit]').tap();
 await page.getByText(messages.ar.published,{exact:true}).waitFor();
 assert.equal(saved,1);
 for(const width of [390,568,1280]){
  await page.setViewportSize({width,height:800});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 assert.deepEqual(errors,[]);
 console.log('80 localized admin view renders, four RTL languages, viewport overflow checks, locale persistence and localized save PASS');
}finally{await browser.close()}
