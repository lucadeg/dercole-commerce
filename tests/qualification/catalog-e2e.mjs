import {chromium} from 'playwright-core';
import binary from '@sparticuz/chromium';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {existsSync} from 'node:fs';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || await binary.executablePath(),headless:true,args:['--no-sandbox']});
async function open(site,width,height,lang='it'){
 const page=await browser.newPage({viewport:{width,height},isMobile:width<1100,hasTouch:width<1100,deviceScaleFactor:1});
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
try{
 for(const [w,h,lang] of [[390,844,'it'],[360,800,'ar'],[1280,720,'de']]){
  const p=await open('static',w,h,lang);
  const click=async locator=>w<1100?locator.tap():locator.click();
  for(const category of ['all','mobili']){
   await p.selectOption('#ec-cat-filter',category);
   await p.selectOption('#ec-sort','desc');
   const cards=p.locator('.ec-card');
   assert.equal(await cards.count(),category==='all'?8:2);
   for(const card of await cards.all()){
    const title=await card.locator('h3').textContent();
    await click(card.locator('button'));
    await p.waitForSelector('#product-modal.open');
    assert.equal(await p.locator('#prod-title').textContent(),title);
    assert.ok(await p.isDisabled('#prod-add'));
    await click(p.locator('[data-close="product-modal"]'));
    await p.waitForSelector('#product-modal',{state:'hidden'});
   }
  }
  console.log('PASS',w,lang);
  await p.close();
 }
 const p=await open('static',390,844,'fr');
 const network=[];
 await p.route('**/assets/artwork-content.json',route=>route.fulfill({json:{q1:{
  instagram:'https://www.instagram.com/reel/FixtureCode/',
  youtube:'https://youtu.be/FixtureCode',
  tiktok:'https://www.tiktok.com/@fixture/video/1234567890123456789',
  reviews:[{author:'Test',text:'<b>Plain text</b>',rating:5,lang:'fr'}]
 }}}));
 await p.route(/^https:\/\//,route=>{network.push(route.request().url());return route.abort()});
 await p.locator('.ec-card button').first().tap();
 await p.waitForSelector('.film-controls button');
 assert.equal(network.length,0);
 assert.equal(await p.locator('.artwork-review b').count(),0);
 assert.equal(await p.locator('.film-controls button').count(),3);
 for(const [i,domain] of ['www.instagram.com','www.tiktok.com','www.youtube-nocookie.com'].entries()){
   await p.locator('.film-controls button').nth(i).tap();
   assert.equal(await p.locator('#product-media iframe').count(),1);
   assert.equal(new URL(await p.locator('#product-media iframe').getAttribute('src')).hostname,domain);
 }
 await p.locator('[data-close="product-modal"]').tap();
 assert.equal(await p.locator('iframe').count(),0);
 await p.route('**/assets/artwork-content.json',route=>route.fulfill({json:{q1:{reviews:[]}}}));
 await p.evaluate(async()=>{
   const before=Date.now;
   Date.now=()=>before()+61000;
   try{await window.renderArtworkMedia(document.querySelector('#product-media'),'q1',{},'Test')}
   finally{Date.now=before}
 });
 assert.equal(await p.locator('.artwork-review,.film-controls').count(),0);
 console.log('Three isolated player sources, escaped review, teardown PASS');
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
