"use strict";
// Run from the repository with: node tests/locale-coverage.cjs
// Checks actual locale data and resolver behavior. Browser rendering and editorial
// review of long-form product narratives and legal compliance are separate acceptance gates.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");

function audit({html, forty, ui, extra, restoration, commerce}, assert) {
  const window = {};
  for (const source of [extra, forty, ui, restoration, commerce]) new Function('window', source)(window);
  const section = (start, end) => {
    const i = html.indexOf(start), j = html.indexOf(end, i);
    assert(i !== -1 && j > i, 'Expected source section: ' + start);
    return html.slice(i, j);
  };
  const { LANGS_40, I18N_MAP } = new Function(
    section('const LANGS_40 =', 'let currentUser =') + '; return {LANGS_40,I18N_MAP};'
  )();
  const catalog = new Function(
    section('const ASSET_URLS =', 'const $ =') + ';return CATALOG;'
  )();
  const getters = new Function('window', section('function getLang40(', 'function getActiveLangMeta(') +
    ';return {getUiExtra,getModalCopy,getItemLoc};')(window);
  assert(LANGS_40.length === 40, 'Expected exactly 40 locales');
  assert(new Set(LANGS_40.map(row => row[0])).size === 40, 'Locale codes must be unique');
  assert(catalog.length === 8, 'Expected eight catalog items');
  assert(!/(?<!\$)\$\('#gallery-choice-grid \.g-choice small'\)\.forEach/.test(html), 'Gallery multi-element selector must use collection helper');
  const supplemental = section('function applySupplementalLabels(', '/* ---------- AUTH');
  const collectionOnly = /(?<!\$)\$\(/;
  assert(!collectionOnly.test(supplemental), 'Supplemental localization must use collection selectors');
  // Empty selector collections must be safe (responsive or temporarily unmounted content).
  const doc = {};
  const applySupplementalLabels = new Function('window','document','$$','getLabels','getModalCopy',
    supplemental + ';return applySupplementalLabels;')(
      window, doc, () => [], code => window.DERCOLE_UI_LABELS[code], getters.getModalCopy
    );
  let locales = 0, products = 0, supplementalChecks = 0, legalDocuments = 0, narratives = 0, scripts = 0, timelineSteps = 0;
  const measurements = specs => Object.values(specs)[1].match(/[0-9]+/g);
  const stillLifeStories = new Set();
  const nonempty = s => typeof s === 'string' && s.trim().length > 0;
  for (const [code, , direction] of LANGS_40) {
    const t = I18N_MAP[code], l = window.DERCOLE_I18N_40[code];
    for (const key of ['account_unavailable','no_orders','shipping_unavailable','order_pending','status_pending','status_requires_action','status_completed','status_canceled','status_draft','status_archived','short_video','full_video']) {
      const dict = window.DERCOLE_COMMERCE_LOCALES;
      assert(nonempty(dict[code][key]), code + '/' + key);
      if (code !== 'en') assert.notEqual(dict[code][key],dict.en[key],code + '/' + key);
    }
    for(const key of ["review_text","review_name","review_rating","review_send","review_consent","review_received"]) assert(nonempty(window.DERCOLE_COMMERCE_LOCALES[code][key]),code+"/"+key);
    assert(nonempty(window.DERCOLE_COMMERCE_LOCALES[code].draft_email), "Missing email draft label " + code);
    const ux = getters.getUiExtra(code), copy = getters.getModalCopy(code);
    assert(t && l && window.DERCOLE_UI_LABELS[code], 'Missing locale ' + code);
    assert(l.sort?.length === 3 && l.sort.every(nonempty), 'Missing sort translations: ' + code);
    assert([l.hours,l.pm].every(nonempty), 'Missing opening hours: ' + code);
    assert(ux.sortFeatured === l.sort[0] && ux.sortAsc === l.sort[1] && ux.sortDesc === l.sort[2], 'Sort alias mismatch: ' + code);
    assert(ux.footerHours === l.hours && ux.footerPm === l.pm, 'Opening hours alias mismatch: ' + code);
    assert(direction === (['ar','he','fa','ur'].includes(code) ? 'rtl' : 'ltr'), 'Invalid direction: ' + code);
    assert(ux.blogLang === code && ux.faqLang === code, 'Unexpected editorial fallback: ' + code);
    assert(ux.blog.length === 3 && ux.blog.every(b => [b.tag,b.title,b.desc].every(nonempty)), 'Incomplete journal: ' + code);
    assert(ux.faq.length === 4 && ux.faq.every(f => [f.q,f.a].every(nonempty)), 'Incomplete FAQ: ' + code);
    assert(ux.legalLang === code && Object.keys(ux.legal || {}).length === 3, 'Unexpected legal fallback: ' + code);
    for (const doc of Object.values(ux.legal)) {
      assert(nonempty(doc.title) && nonempty(doc.html) && !/\{business\}|\{controller\}/.test(doc.html), 'Incomplete legal template: ' + code);
      legalDocuments++;
    }
    assert(window.DERCOLE_MODAL_COPY[code] === copy, 'Unexpected modal fallback: ' + code);
    assert(['contactQuote','msg','videoIntro','inquiry','reserve','session'].every(k => nonempty(copy[k])), 'Incomplete modal: ' + code);
    assert(copy.video.length === 3 && copy.video.every(v => v.length === 3 && v.every(nonempty)), 'Incomplete video copy: ' + code);
    applySupplementalLabels(code,t,l,ux,{search:'test',catTitle:'test',promo:'test',tr:[['test','test']],before:'test',after:'test',baTitle:'test'});
    assert(nonempty(doc.title), 'Missing localized title: ' + code);
    supplementalChecks++;
    for (const raw of catalog) {
      const item = getters.getItemLoc(raw, code);
      assert((item.specLang || item.detailLang || code) === code, 'Unexpected specifications fallback: ' + code + '/' + raw.id);
      assert(Object.keys(item.specs).length === 4 && Object.values(item.specs).every(nonempty), 'Incomplete specifications: ' + code + '/' + raw.id);
      assert([item.title,item.epoch,item.short].every(nonempty), 'Incomplete catalog card: ' + code + '/' + raw.id);
      assert((item.storyLang || item.detailLang || code) === code && [item.story,item.videoTeaser].every(nonempty), 'Unexpected story or teaser fallback: ' + code + '/' + raw.id);
      const reference = measurements(raw.specs);
      assert(reference && reference.length >= 2, 'Missing reference dimensions ' + raw.id);
      assert.deepEqual(measurements(item.specs),reference,'Dimensions differ: '+code+'/'+raw.id);
      if (raw.id === 'q1') stillLifeStories.add(item.story);
      narratives += 2;
      assert((item.restorationLang || item.detailLang || code) === code, 'Unexpected restoration fallback: ' + code + '/' + raw.id);
      assert(nonempty(item.videoScript) && item.timeline.length === 4 && item.timeline.every(row => row.length === 2 && row.every(nonempty)), 'Incomplete restoration content: ' + code + '/' + raw.id);
      if (!['it','en','fr','de','es'].includes(code)) {
        assert(item.videoScript !== getters.getItemLoc(raw,'en').videoScript, 'English video fallback: ' + code + '/' + raw.id);
        assert(item.timeline.every((row,i)=>row.join('|')!==getters.getItemLoc(raw,'en').timeline[i].join('|')), 'English timeline fallback: ' + code + '/' + raw.id);
      }
      scripts++;
      timelineSteps += item.timeline.length;
      products++;
    }
    locales++;
  }
  assert(/\.wood-beams-stage\s*\{[^}]*\btop:23\.8%/.test(html), 'Wood sample resting anchor regression');
  assert.equal(stillLifeStories.size,40,'Repeated still life description');
  return {locales, products, stillLifeStories:stillLifeStories.size, supplementalChecks, legalDocuments, narratives, scripts, timelineSteps, rtl:4};
}

const result = audit({html: read("index.html"), commerce: read("assets/commerce-locales.js"), forty: read("assets/i18n-40.js"), ui: read("assets/i18n-ui.js"), extra: read("assets/i18n-extra.js"), restoration: read("assets/i18n-restoration.js")}, assert);
console.log(JSON.stringify(result));
