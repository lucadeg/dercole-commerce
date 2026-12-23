import {chromium} from 'playwright-core';
import binary from '@sparticuz/chromium';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';

const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || await binary.executablePath(),headless:true,args:['--no-sandbox']});
try {
  const page=await browser.newPage({reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  // Isolate the exhibit's DOM and translation scripts from external services.
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.origin!=='http://127.0.0.1')return route.abort();
    if(url.pathname==='/')return route.fulfill({path:resolve('../../index.html')});
    if(/^\/assets\/(?:commerce-(?:config|locales)|i18n-(?:extra|ui|40|restoration))\.js$/.test(url.pathname))
      return route.fulfill({path:resolve('../..'+url.pathname)});
    return route.abort();
  });
  await page.goto('http://127.0.0.1/',{waitUntil:'domcontentloaded'});
  const codes=await page.locator('#lang-select option').evaluateAll(options=>options.map(o=>o.value));
  assert.equal(new Set(codes).size,40);
  for(const code of codes){
    await page.selectOption('#lang-select',code,{force:true});
    const result=await page.evaluate(code=>({
      current:window.__currentLang,
      label:document.querySelector('#contact-form button[type=submit]').textContent,
      expected:window.DERCOLE_COMMERCE_LOCALES[code].draft_email,
      address:!!document.querySelector('#plaques-right a[href^="mailto:"]')
    }),code);
    assert.equal(result.current,code);
    assert.equal(result.label,result.expected,code);
    assert.ok(result.address);
    const dialogs = await page.evaluate(code => {
      window.openLegal('privacy');
      const legal = getUiExtra(code).legal.privacy;
      const legalOk = document.querySelector('#legal-title').textContent === legal.title &&
        document.querySelector('#legal-body').innerHTML === legal.html;
      closeModal('legal-modal');
      openProduct(CATALOG[0].id);
      const item = getItemLoc(CATALOG[0],code);
      const productOk = document.querySelector('#prod-title').textContent === item.title &&
        document.querySelector('#prod-story').textContent === item.story;
      closeModal('product-modal');
      return {legalOk,productOk};
    }, code);
    assert.deepEqual(dialogs,{legalOk:true,productOk:true},code);
  }
  assert.deepEqual(errors,[]);
  console.log('Exhibition language selector and email draft labels PASS',codes.length);
}finally{await browser.close()}
