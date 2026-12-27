const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
require('../medusa-backend/node_modules/ts-node').register({project:require('node:path').resolve(__dirname,'../medusa-backend/tsconfig.json'),transpileOnly:true});
const {messages}=require('../medusa-backend/src/admin/i18n/messages.ts');
const {locales,resolveLocale,rtl,translate,statusMessage,flagMessage}=require('../medusa-backend/src/admin/i18n/locale.ts');
const window={};
new Function('window',fs.readFileSync(require('node:path').resolve(__dirname,'../assets/commerce-locales.js'),'utf8'))(window);
test('all admin locale keys and existing shared labels are present for exactly 40 languages',()=>{
 assert.deepEqual([...locales].sort(),Object.keys(window.DERCOLE_COMMERCE_LOCALES).sort());
 const keys=Object.keys(messages.en).sort();
 for(const locale of locales){
  assert.deepEqual(Object.keys(messages[locale]).sort(),keys,locale);
  for(const key of keys)assert.ok(translate(locale)(key).trim(),locale+'/'+key);
  for(const key of ['review_name','review_rating','review_text','language','remove','short_video','full_video','status_pending','status_canceled','no_orders','quantity'])assert.equal(translate(locale)(key),window.DERCOLE_COMMERCE_LOCALES[locale][key]);
 }
});
test('locale negotiation and RTL direction use the existing international catalog',()=>{
 assert.equal(resolveLocale('ar-EG'),'ar');assert.equal(resolveLocale('pt_BR'),'pt');
 assert.equal(resolveLocale('zh-Hant'),'zh');assert.equal(resolveLocale('invalid'),'en');
 assert.deepEqual([...rtl].sort(),['ar','fa','he','ur']);
});
test('all recognized Shopify states and warning codes resolve without raw enum leakage',()=>{
 for(const status of ['pending','authorized','partially_paid','paid','partially_refunded','refunded','voided','expired','unfulfilled','fulfilled','partial','partially_fulfilled','restocked','pending_fulfillment','in_progress','on_hold','open','scheduled','request_declined']){
  assert.notEqual(statusMessage(status),'unknown');
  for(const locale of locales) assert.ok(translate(locale)(statusMessage(status)));
 }
 for(const code of ['archived_sku','multiple_quantity','possible_cross_channel_overlap'])assert.notEqual(flagMessage(code),'unknown');
 assert.equal(statusMessage('unrecognized'),'unknown');
 assert.equal(flagMessage('__proto__'),'unknown');
});
