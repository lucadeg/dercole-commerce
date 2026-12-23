import {chromium} from 'playwright-core';
import chromiumBinary from '@sparticuz/chromium';
import {createServer} from 'node:http';
import fs from 'node:fs/promises';
import {resolve,extname,join} from 'node:path';
import assert from 'node:assert/strict';
const root=resolve('../../ecommerce-app/dist');
const langDir=resolve('../../ecommerce-app/src/i18n/generated');
const meta=JSON.parse(await fs.readFile(join(langDir,'meta.json'),'utf8'));
const server=createServer(async(req,res)=>{
  try{
    const pathname=new URL(req.url,'http://127.0.0.1').pathname;
    const f=resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
    if(!f.startsWith(root+'/')){res.writeHead(403).end();return}
    const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg'}[extname(f)]||'application/octet-stream';
    const bytes=await fs.readFile(f);res.writeHead(200,{'Content-Type':mime});res.end(bytes);
  }catch{if(!res.headersSent)res.writeHead(404);res.end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || await chromiumBinary.executablePath(),headless:true,args:['--no-sandbox']});
let tested=0;const failures=[];const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
page.on('pageerror',e=>failures.push(e.message));
try{
  await page.goto(url+'?lang=it',{waitUntil:'domcontentloaded'});
  await page.locator('.p-card').first().waitFor();
  const decoded=await page.locator('.p-card img').evaluateAll(async images=>{
    await Promise.all(images.map(img=>{img.loading='eager';return img.decode()}));
    return images.filter(i=>i.naturalWidth>0).length;
  });
  assert.equal(decoded,8);
  for(const entry of meta){
    await page.locator('select').first().selectOption(entry.code);
    await page.waitForFunction(c=>document.documentElement.lang===c,entry.code);
    const l=JSON.parse(await fs.readFile(join(langDir,entry.code+'.json'),'utf8'));
    assert.equal(await page.locator('html').getAttribute('dir'),entry.dir);
    assert.equal(await page.locator('.p-card').count(),8);
    assert.equal(await page.locator('.p-body h3').first().innerText(),l.items[0].title);
    assert.equal(await page.locator('.p-actions button:disabled').count(),1);
    assert.equal(await page.locator('.p-actions button:disabled').textContent(),l.labels.sold_out);
    assert.equal(await page.locator('.faq-item').count(),4);
    await page.locator('.p-actions button').first().click();
    assert.equal(await page.locator('dialog h2').innerText(),l.items[0].title);
    assert.equal(await page.locator('dialog ol li').count(),4);
    assert.ok((await page.locator('dialog').innerText()).includes(l.items[0].videoScript));
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('dialog').count(),0);
    tested++;
  }
  await page.locator('select').first().selectOption('ja');
  await page.waitForFunction(()=>document.documentElement.lang==='ja');
  await page.locator('.p-actions button').nth(1).click();
  assert.equal(await page.locator('dialog .selection-row').count(),1);
  await page.keyboard.press('Escape');
  await page.locator('.p-actions button').nth(1).click();
  assert.equal(await page.locator('.badge-cnt').innerText(),'1');
  const label=JSON.parse(await fs.readFile(join(langDir,'ja.json'),'utf8')).labels;
  await page.getByRole('button',{name:label.cart,exact:true}).click();
  await page.locator('dialog .selection-row button').click();
  assert.equal(await page.locator('dialog .selection-row').count(),0);
  await page.keyboard.press('Escape');
  const widths=[];
  for(const width of [375,768,1440]){
    await page.setViewportSize({width,height:900});
    await page.waitForFunction(()=>document.documentElement.scrollWidth<=window.innerWidth+2,{},{timeout:3000});
    widths.push({width,scrollWidth:await page.evaluate(()=>document.documentElement.scrollWidth)});
  }
  assert.deepEqual(failures,[]);
  console.log(JSON.stringify({locales:tested,productCards:tested*8,restorationSteps:tested*4,rtl:4,selectionUniqueness:true,keyboardEscape:true,widths,pageErrors:failures.length,decodedCatalogImages:decoded}))
}catch(e){console.error('E2E failure at locale',tested,e.message,failures);process.exitCode=1}
finally{await browser.close();await new Promise(r=>server.close(r))}
