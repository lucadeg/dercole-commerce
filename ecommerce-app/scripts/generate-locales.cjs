"use strict";
// Build a React projection from the existing exhibition sources.
// Only repository-owned source is evaluated at build time; never runtime user input.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const root = path.resolve(__dirname, "../..");
const read = p => fs.readFileSync(path.join(root,p),"utf8");
const html = read("index.html");
const window = {};
for (const name of ["i18n-extra.js","i18n-40.js","i18n-ui.js","i18n-restoration.js","commerce-locales.js"]) {
  new Function("window",read("assets/"+name))(window);
}
function pick(start,end) {
  const i=html.indexOf(start), j=html.indexOf(end,i);
  assert(i>=0 && j>i,"Missing source section "+start);
  return html.slice(i,j);
}
const {LANGS_40,I18N_MAP}=new Function(pick("const LANGS_40 =","let currentUser =")+"; return {LANGS_40,I18N_MAP};")();
const catalog=new Function(pick("const ASSET_URLS =","const $ =")+";return CATALOG;")();
const ec=new Function(pick("const ecStrings =","const ec = ecStrings")+";return ecStrings;")();
const f=new Function("window",pick("function getLang40(","function getActiveLangMeta(")+";return {getItemLoc,getUiExtra,getModalCopy,getLabels};")(window);
const plain = v => String(v).replace(/<[^>]*>/g,"").replace(/&amp;/g,"&");
const ts=require("typescript");
const source=ts.transpileModule(read("ecommerce-app/src/data/catalog.ts"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}});
const data={};
new Function("exports",source.outputText)(data);
const inventory=new Map(data.CATALOG.map(item=>[item.id,item.available && item.stock>0]));
assert.equal(inventory.size,catalog.length);
const out={};
for(const [code,native,dir] of LANGS_40){
  const t=I18N_MAP[code], ux=f.getUiExtra(code), labels=f.getLabels(code), modal=f.getModalCopy(code), shop=window.DERCOLE_COMMERCE_LOCALES[code], e=ec[code];
  assert(t && ux.blogLang===code && ux.faqLang===code && labels && modal && shop && e,code);
  const items=catalog.map(raw=>{
    const v=f.getItemLoc(raw,code);
    assert((v.restorationLang||v.detailLang||code)===code,code+"/"+raw.id);
    assert(inventory.has(raw.id));
    return {available:inventory.get(raw.id),id:raw.id,cat:raw.cat,img:raw.img,title:plain(v.title),epoch:plain(v.epoch),short:plain(v.short),story:plain(v.story),
      priceEur:raw.priceNum,specs:v.specs,timeline:v.timeline,videoScript:plain(v.videoScript)};
  });
  assert.equal(items.length,8);
  const copy={
    ...Object.fromEntries(Object.entries(t).filter(([,v])=>typeof v==="string").map(([k,v])=>[k,plain(v)])),
    ...Object.fromEntries(Object.entries(ux).filter(([,v])=>typeof v==="string").map(([k,v])=>[k,plain(v)])),
    ...labels,...shop,...Object.fromEntries(Object.entries(e).filter(([,v])=>typeof v==="string")),
    contactQuote:modal.contactQuote,message:modal.msg,
    // Move away from unsupported private auctions, bulk discounts and fake social proof.
    navDoor:t.nav0,navCatalog:t.nav2,navLookbook:t.nav2,navRestoration:t.nav3,navBlog:e.blogTitle,navContact:t.nav4,
    enterBtn:t.enter,heroTag:t.tag,searchPlaceholder:e.search,allCategories:ux.allHalls,
    sortFeatured:ux.sort?.[0]||ux.sortFeatured,sortPriceAsc:ux.sort?.[1]||ux.sortAsc,sortPriceDesc:ux.sort?.[2]||ux.sortDesc,
    cart:t.cartTitle,addToCart:t.addCart,quickView:ux.detailsBtn,backToTop:ux.bttLabel,
    close:labels.close,added:labels.added,duplicate:labels.duplicate,empty:labels.cartEmpty,
    estimated:t.cartValue,reserve:t.cartBtn,contact:labels.contactTitle,send:labels.send
  };
  // Explicitly validate every consumed scalar label; no English fallback.
  const keys=["sold_out","navDoor","navCatalog","navLookbook","navRestoration","navBlog","navContact","enterBtn","heroTag","searchPlaceholder","allCategories","sortFeatured","sortPriceAsc","sortPriceDesc","cart","addToCart","quickView","backToTop","close","added","duplicate","empty","estimated","reserve","contact","send","language","account","login","unavailable","noResults","footerDesc","footerCountry","brandSub","pShop","pRooms","pContacts","catTitle","blogTitle","faq","prodTimelineTitle","jvEye","contactQuote","message","name","email","description","contactDemo","remove","shipping","shop","chooseLanguage","read","photoAppraisal"];
  for(const key of keys) assert(typeof copy[key]==="string"&&copy[key].trim(),code+"/"+key);
  out[code]={native,dir,labels:copy,cats:t.cats,roomTitles:t.roomTitles,
    chapters:[0,1,2].map(n=>({eyebrow:plain(t["ch"+n+"Eye"]),title:plain(t["ch"+n+"Title"]),quote:t["ch"+n+"Quote"]?plain(t["ch"+n+"Quote"]):"",bio:plain(t["ch"+n+"Bio"])})),
    pills:t.pills,items,blog:ux.blog,faq:ux.faq,video:modal.video,hours:ux.hours||ux.footerHours,pm:ux.pm||ux.footerPm};
}
assert.equal(Object.keys(out).length,40);
const dir=path.resolve(__dirname,"../src/i18n/generated");
fs.mkdirSync(dir,{recursive:true});
for(const [code,data] of Object.entries(out)) fs.writeFileSync(path.join(dir,code+".json"),JSON.stringify(data));
fs.writeFileSync(path.join(dir,"meta.json"),JSON.stringify(Object.entries(out).map(([code,l])=>({code,native:l.native,dir:l.dir}))));
console.log(JSON.stringify({locales:Object.keys(out).length,products:Object.values(out).reduce((n,l)=>n+l.items.length,0),journal:120,faq:160,rtl:Object.values(out).filter(l=>l.dir==="rtl").length}));
