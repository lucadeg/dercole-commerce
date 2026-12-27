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
  await page.goto('http://127.0.0.1/?lang=it',{waitUntil:'domcontentloaded'});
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
    const previous = codes[(codes.indexOf(code)+codes.length-1)%codes.length];
    const failures = await page.evaluate(({code,previous})=>{
      const failures = [];
      const change = value => {
        const select = document.querySelector('#lang-select');
        select.value = value;
        select.dispatchEvent(new Event('change'));
      };
      const check = (ok,key) => { if (!ok) failures.push(key); };
      const labels = window.DERCOLE_COMMERCE_LOCALES[code];
      document.querySelector('#open-auth-btn').click();
      check(document.querySelector('#toast').textContent===labels.account_unavailable,'account');
      for (const kind of ['terms','privacy','cookies']) {
        change(previous);
        window.openLegal(kind);
        change(code);
        const legal = getUiExtra(code).legal[kind];
        const template = document.createElement('template');
        template.innerHTML = legal.html;
        check(document.querySelector('#legal-title').textContent===legal.title &&
          document.querySelector('#legal-body').innerHTML===template.innerHTML,kind);
        closeModal('legal-modal');
      }
      change(previous);
      openProduct(CATALOG[0].id);
      document.querySelector('#jv-script').classList.add('open');
      change(code);
      const item = getItemLoc(CATALOG[0],code);
      check(document.querySelector('#prod-title').textContent===item.title &&
        document.querySelector('#prod-story').textContent===item.story &&
        document.querySelector('#jv-script').classList.contains('open'),'product');
      change(previous);
      document.querySelector('#prod-inquire').click();
      change(code);
      const message = document.querySelector('#cf-msg');
      check(message.value.includes(item.title) && message.value.startsWith(getLabels(code).artworkInfo),'inquiry');
      closeModal('contact-modal');
      change(previous);
      change(code);
      for(const selector of ['.ec-card .sold-label','.exhibit .sold-label']){
        const states=[...document.querySelectorAll(selector)];
        check(states.length===8 && states.every(el=>el.textContent===labels.sold_out),selector);
      }
      for(const raw of CATALOG){
        openProduct(raw.id);
        const button=document.querySelector('#prod-add');
        check(button.disabled && button.textContent===labels.sold_out && document.querySelector('#prod-title').textContent===getItemLoc(raw,code).title,raw.id);
        button.dispatchEvent(new Event('click'));
        closeModal('product-modal');
      }
      check(cart.length===0 && document.querySelector('#cart-checkout').disabled,'sale blocked');
      message.value = 'Customer input';
      message.dispatchEvent(new Event('input'));
      change(previous);
      change(code);
      check(message.value==='Customer input','manual edit');
      closeModal('contact-modal');
      check(new URL(location.href).searchParams.get('lang')===code,'url');
      return failures;
    },{code,previous});
    assert.deepEqual(failures,[],code+' '+failures.join(', '));
  }
  assert.deepEqual(errors,[]);
  console.log('Exhibition language selector and email draft labels PASS',codes.length);
}finally{await browser.close()}
