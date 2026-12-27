import {chromium} from 'playwright-core';
import binary from '@sparticuz/chromium';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';

// Browser privacy regression with isolated responses. No external traffic.
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || await binary.executablePath(),headless:true,args:['--no-sandbox']});
try {
 const p=await browser.newPage({viewport:{width:360,height:800},hasTouch:true,isMobile:true});
 const errors=[];
 p.on('pageerror',err=>errors.push(err.message));
 p.setDefaultTimeout(6000);
 const config={provider:'medusa',medusa:{baseUrl:'http://127.0.0.1',publishableKey:'pk_public_fixture',regionId:'reg_fixture',salesChannelId:'sc_fixture',manualPayments:true,variants:{q1:'variant_fixture_1'}}};
 const token=randomUUID();
 await p.route('**/*',route=>{
   const url=new URL(route.request().url()),path=url.pathname;
   if(url.origin!==config.medusa.baseUrl)return route.abort();
   if(path==='/assets/commerce-config.js')return route.fulfill({contentType:'text/javascript',body:'window.DERCOLE_COMMERCE_CONFIG='+JSON.stringify(config)});
   if(path==='/auth/customer/emailpass')return route.fulfill({json:{token}});
   if(path==='/store/artwork-reviews'&&route.request().headers().authorization==='Bearer '+token) return route.fulfill({json:route.request().method()==='POST'?{status:'pending'}:{choices:[{artwork:'q1',sku:'DE-Q-1690'}]}});
   if(path==='/store/orders'&&route.request().headers().authorization==='Bearer '+token){
     const offset=Number(url.searchParams.get('offset'));
     return route.fulfill({json:{offset,count:2,orders:[{id:'order_'+offset,status:offset?'canceled':'completed',total:105,currency_code:'eur'}]}});
   }
   if(['/account.html','/assets/account.mjs','/assets/medusa-store.mjs','/assets/checkout.css','/assets/commerce-locales.js'].includes(path))return route.fulfill({path:resolve('../..'+path)});
   return route.abort();
 });
 await p.goto(config.medusa.baseUrl+'/account.html?lang=ar');
 await p.fill('[name=email]','fixture@example.invalid');
 await p.fill('[name=password]',randomUUID());
 await p.tap('#login button');
 await p.waitForSelector('#order-list article:nth-of-type(2)');
 assert.deepEqual(await p.locator('#order-list article p:last-child').allTextContents(),['مكتمل','ملغى']);
 assert.equal(await p.locator('html').getAttribute('dir'),'rtl');
 assert.equal(await p.inputValue('[name=password]'),'');
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await p.getByRole('button',{name:'مراجعة',exact:true}).tap();
 await p.fill('[name=author]','QA');
 await p.fill('[name=text]','QA fixture');
 await p.check('[name=confirmed]');
 await p.getByRole('button',{name:'إرسال المراجعة',exact:true}).tap();
 await p.waitForSelector('text=تم إرسال المراجعة للمراجعة الإشرافية.');
 await p.evaluate(()=>dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
 assert.equal(await p.locator('#order-list article').count(),0);
 assert.ok(await p.isVisible('#login'));
 assert.equal(await p.inputValue('[name=email]'),'');
 assert.deepEqual(errors,[]);
 console.log('Mobile RTL account, two order pages and pagehide cleanup PASS');
}finally{await browser.close()}
