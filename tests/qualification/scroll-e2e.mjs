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
try {
 for(const [w,h,lang] of [[390,844,'it'],[320,568,'de'],[568,320,'ar'],[768,1024,'fr'],[1280,720,'it'],[1440,900,'de']]){
  const page=await open('static',w,h,lang);
  const result=await page.evaluate(async()=>{
   const $=s=>document.querySelector(s);
   const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
   const issues=new Set(), seen=new Set();
   const logo=$('#hero-word');
   await Promise.all(logo.getAnimations({subtree:true}).filter(a=>a.effect.getTiming().iterations===1).map(a=>a.finished));
   const range=document.createRange();
   range.selectNodeContents(logo);
   const rect=range.getBoundingClientRect();
   if(rect.left<0||rect.right>innerWidth||rect.height>parseFloat(getComputedStyle(logo).fontSize)*1.6)issues.add('logo');
   const points=[.16,.22,.295,.34,.42,.49,.54,.56,.59,.594,.59,.65,.71,.77,.83,.89,.95,.98];
   function separate(a,b){
    const x=$(a).getBoundingClientRect(), y=$(b).getBoundingClientRect();
    if(Math.min(x.bottom,y.bottom)>Math.max(x.top,y.top)+1 && Math.min(x.right,y.right)>Math.max(x.left,y.left)+1)
      issues.add(a+' vs '+b);
   }
   let frames=0;
   for(const p of [...points,...points.slice().reverse(),0]){
    scrollTo({top:Math.round(tourRange()*p),behavior:'instant'});
    for(let i=0;i<60;i++){
     await frame();
     frames++;
     const count=document.querySelectorAll('.exhibit:not([hidden])').length;
     const gallery=$('#layer-gallery').classList.contains('active');
     if(count!==Number(gallery))issues.add('artwork count');
     if(gallery){
      const art='.exhibit:not([hidden])';
      seen.add($(art));
      if($(art).inert||$('#layer-artisan.active')||!$('#tour-next').hidden)issues.add('inactive or conflicting panel');
      separate(art,'#gallery-bar');
      separate(art,'#room-banner');
      separate('#room-banner','#header');
      if($('#btt-btn'))separate('#gallery-bar','#btt-btn');
     }
     if($('#layer-artisan.active')&&!$('#tour-next').hidden)separate('.artisan-grid','#tour-next');
     if(Math.abs(smoothP-p)<.002)break;
    }
   }
   return {issues:[...issues],artworks:seen.size,frames};
  });
  console.log(w,h,lang,result);
  if(result.issues.length||result.artworks!==8)errors.push(JSON.stringify([w,h,result]));
  await page.close();
 }
 assert.deepEqual(errors,[]);
} finally {await browser.close()}
