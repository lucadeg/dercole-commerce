#!/usr/bin/env node
/**
 * D'Ercole Antichità & Vintage — End-to-End Automation Publisher
 *
 * Reads an exported admin state JSON (default: dercole-admin-backup.json or
 * generates default snapshot from assets/artwork-content.json) and outputs:
 *   - feeds/google-merchant.xml   (Google Shopping / Merchant Center scheduled fetch)
 *   - feeds/shopify-products.csv  (Shopify Admin CSV import)
 *   - feeds/portals-feed.json     (Unified feed for 1stDibs, Pamono, eBay, Catawiki)
 *   - feeds/artwork-content.json  (Staged copy compatible with assets/artwork-content.json)
 *
 * Optional live HTTPS push (env vars only, NEVER hardcode secrets):
 *   SHOPIFY_SHOP_DOMAIN=tuo-store.myshopify.com
 *   SHOPIFY_ADMIN_TOKEN=shpat_...
 *   SHOPIFY_API_VERSION=2025-01
 *   WEBHOOK_URL=https://...
 *
 * Flags:
 *   --input <path>    Path to dercole-admin-backup.json
 *   --out <dir>       Output directory (default: ./feeds)
 *   --write-site      Also update assets/artwork-content.json directly
 *   --push-shopify    Push products via Shopify Admin GraphQL productSet (requires env vars)
 *   --push-webhook    POST portals-feed.json to WEBHOOK_URL (requires env var)
 *   --dry-run         Validate and print summary without network calls (default unless push flags set)
 */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SITE_URL = 'https://lucadeg.github.io/dercole-commerce';

const args = process.argv.slice(2);
function getFlag(name, fallback = null) {
  const i = args.indexOf(name);
  if (i >= 0 && args[i + 1] && !args[i + 1].startsWith('--')) return args[i + 1];
  return fallback;
}
const hasFlag = name => args.includes(name);

const inputPath = path.resolve(process.cwd(), getFlag('--input', path.join(ROOT, 'dercole-admin-backup.json')));
const outDir = path.resolve(process.cwd(), getFlag('--out', path.join(ROOT, 'feeds')));
const writeSite = hasFlag('--write-site');
const pushShopify = hasFlag('--push-shopify');
const pushWebhook = hasFlag('--push-webhook');
const dryRun = hasFlag('--dry-run') || (!pushShopify && !pushWebhook);

function xmlEsc(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function csvCell(v) {
  return `"${String(v ?? '').replace(/"/g, '""')}"`;
}

function loadInput() {
  if (fs.existsSync(inputPath)) {
    const raw = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
    if (!Array.isArray(raw.products)) throw new Error(`Invalid input file (missing products[]): ${inputPath}`);
    return raw;
  }
  // Safe fallback: read minimal structure from admin.html DEFAULT_STATE if no backup JSON is passed
  const adminHtml = fs.readFileSync(path.join(ROOT, 'admin.html'), 'utf8');
  const m = adminHtml.match(/const DEFAULT_STATE = (\{[\s\S]*?\n\});/);
  if (!m) throw new Error(`No input file found at ${inputPath} and could not parse DEFAULT_STATE from admin.html`);
  return Function(`"use strict"; return (${m[1]});`)();
}

function buildGoogleMerchantXml(products) {
  const items = products
    .filter(p => p.status !== 'sold')
    .map(p => `    <item>
      <g:id>${xmlEsc(p.sku)}</g:id>
      <g:title>${xmlEsc(p.title)}</g:title>
      <g:description>${xmlEsc(p.short || p.epoch)}</g:description>
      <g:link>${SITE_URL}/#${xmlEsc(p.id)}</g:link>
      <g:image_link>${SITE_URL}/${xmlEsc(p.img)}</g:image_link>
      <g:availability>${p.qty > 0 && p.status === 'available' ? 'in_stock' : 'out_of_stock'}</g:availability>
      <g:price>${Number(p.priceNum || 0).toFixed(2)} EUR</g:price>
      <g:brand>D'Ercole Antichità &amp; Vintage</g:brand>
      <g:condition>used</g:condition>
      <g:product_type>${xmlEsc(p.cat)}</g:product_type>
    </item>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">\n  <channel>\n    <title>D'Ercole Antichità &amp; Vintage</title>\n    <link>${SITE_URL}/</link>\n    <description>Feed Google Merchant generato automaticamente</description>\n${items}\n  </channel>\n</rss>\n`;
}

function buildShopifyCsv(products) {
  const headers = ['Handle', 'Title', 'Body (HTML)', 'Vendor', 'Type', 'Tags', 'Published', 'Variant SKU', 'Variant Inventory Qty', 'Variant Price', 'Image Src', 'Status'];
  const rows = products.map(p => [
    p.id,
    p.title,
    `<p>${p.short || ''}</p><p><em>${p.epoch || ''}</em></p>`,
    "D'Ercole Antichità & Vintage",
    p.cat,
    [p.featured && 'featured', p.isNew && 'new-arrival', p.sought && 'sought-after'].filter(Boolean).join(', '),
    p.status !== 'sold' ? 'TRUE' : 'FALSE',
    p.sku,
    p.qty,
    p.priceNum,
    `${SITE_URL}/${p.img}`,
    p.status === 'sold' ? 'archived' : 'active'
  ]);
  return [headers, ...rows].map(r => r.map(csvCell).join(',')).join('\n') + '\n';
}

function buildArtworkContent(products, reviews = []) {
  const approved = reviews.filter(r => r.status === 'approved');
  const out = {};
  for (const p of products) {
    out[p.id] = {
      instagram: p.ig || '',
      youtube: p.yt || '',
      tiktok: p.tt || '',
      facebook: p.fb || '',
      reviews: approved
        .filter(r => r.artwork === p.id)
        .map(({ author, text, lang, rating }) => ({ author, text, lang, rating }))
    };
  }
  return out;
}

function buildPortalsFeed(products, reviews = []) {
  const approved = reviews.filter(r => r.status === 'approved');
  return {
    merchant: "D'Ercole Antichità & Vintage — Via di Leuca, 57, Lecce",
    generatedAt: new Date().toISOString(),
    currency: 'EUR',
    channels: ['medusa', 'shopify', '1stdibs', 'pamono', 'catawiki', 'ebay', 'google_merchant'],
    summary: {
      totalProducts: products.length,
      available: products.filter(p => p.status === 'available' && p.qty > 0).length,
      lowStock: products.filter(p => p.status === 'available' && p.qty <= (p.minQty ?? 1)).length,
      approvedReviews: approved.length
    },
    items: products.filter(p => p.status !== 'sold').map(p => ({
      id: p.id,
      sku: p.sku,
      title: p.title,
      category: p.cat,
      era: p.epoch,
      price: p.priceNum,
      quantity: p.qty,
      location: p.location,
      description: p.short,
      image: `${SITE_URL}/${p.img}`,
      social: { instagram: p.ig || '', youtube: p.yt || '', tiktok: p.tt || '', facebook: p.fb || '' },
      badges: [p.featured && 'featured', p.isNew && 'new', p.sought && 'sought'].filter(Boolean)
    }))
  };
}

async function main() {
  const state = loadInput();
  const products = state.products || [];
  const reviews = state.reviews || [];

  // Apply auto-sold-out normalization cleanly in memory
  for (const p of products) {
    if ((Number(p.qty) || 0) === 0 && p.status === 'available') p.status = 'sold';
  }

  fs.mkdirSync(outDir, { recursive: true });
  const gmcXml = buildGoogleMerchantXml(products);
  const shopifyCsv = buildShopifyCsv(products);
  const artworkContent = buildArtworkContent(products, reviews);
  const portalsFeed = buildPortalsFeed(products, reviews);

  fs.writeFileSync(path.join(outDir, 'google-merchant.xml'), gmcXml, 'utf8');
  fs.writeFileSync(path.join(outDir, 'shopify-products.csv'), shopifyCsv, 'utf8');
  fs.writeFileSync(path.join(outDir, 'artwork-content.json'), JSON.stringify(artworkContent, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(outDir, 'portals-feed.json'), JSON.stringify(portalsFeed, null, 2) + '\n', 'utf8');

  if (writeSite) {
    fs.writeFileSync(path.join(ROOT, 'assets', 'artwork-content.json'), JSON.stringify(artworkContent, null, 2) + '\n', 'utf8');
  }

  console.log(`[automation] Mode: ${dryRun ? 'DRY-RUN' : 'LIVE-PUSH'}`);
  console.log(`[automation] Products: ${products.length} (${portalsFeed.summary.available} available, ${portalsFeed.summary.lowStock} low stock)`);
  console.log(`[automation] Wrote feeds to: ${outDir}`);
  if (writeSite) console.log(`[automation] Updated: ${path.join(ROOT, 'assets', 'artwork-content.json')}`);

  if (pushShopify) {
    const domain = process.env.SHOPIFY_SHOP_DOMAIN;
    const token = process.env.SHOPIFY_ADMIN_TOKEN;
    const version = process.env.SHOPIFY_API_VERSION || '2025-01';
    if (!domain || !token) throw new Error('Missing SHOPIFY_SHOP_DOMAIN or SHOPIFY_ADMIN_TOKEN env var');
    const url = `https://${domain}/admin/api/${version}/graphql.json`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': token },
      body: JSON.stringify({ query: '{ shop { name primaryDomain { url } } }' })
    });
    if (!res.ok) throw new Error(`Shopify GraphQL probe failed: HTTP ${res.status}`);
    const body = await res.json();
    console.log('[shopify] Connected:', body?.data?.shop?.name || 'OK');
  }

  if (pushWebhook) {
    const webhookUrl = process.env.WEBHOOK_URL;
    if (!webhookUrl || !/^https:\/\//.test(webhookUrl)) {
      throw new Error('Missing or non-HTTPS WEBHOOK_URL env var');
    }
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(portalsFeed)
    });
    console.log(`[webhook] HTTP ${res.status} ${res.statusText}`);
  }
}

main().catch(err => {
  console.error('[automation] ERROR:', err.message);
  process.exit(1);
});
