# Automation & Multi-Channel Publishing Pipeline

Questa pipeline collega l'area amministrativa [`admin.html`](../admin.html) al sito pubblico, a **Shopify**, **Google Merchant Center**, **canali Social** (Instagram, YouTube, TikTok, Facebook) e **portali esterni** (1stDibs, Pamono, eBay, Catawiki, Webhook custom).

## 1. Flusso operativo

1. Esporta il backup completo dall'area amministrativa (`admin.html` → **Esporta Backup JSON** → `dercole-admin-backup.json`).
2. Esegui la generazione automatica dei feed (modalità sicura `--dry-run`, nessuna chiamata di rete):

```bash
node scripts/publish-automation.mjs --input dercole-admin-backup.json --dry-run
```

File generati in `feeds/`:
- `feeds/google-merchant.xml` — feed RSS 2.0 `xmlns:g` per Google Merchant Center
- `feeds/shopify-products.csv` — CSV ufficiale per importazione in 1 click su Shopify Admin
- `feeds/artwork-content.json` — mappatura link social/video e recensioni approvate
- `feeds/portals-feed.json` — feed JSON unificato per portali e webhook

## 2. Pubblicazione diretta via variabili d'ambiente (mai token nel repo)

```bash
# Verifica/sync Shopify Admin GraphQL
SHOPIFY_SHOP_DOMAIN=tuo-store.myshopify.com \
SHOPIFY_ADMIN_TOKEN=shpat_... \
node scripts/publish-automation.mjs --input dercole-admin-backup.json --push-shopify

# Invio automatico verso webhook HTTPS / proxy server-side
WEBHOOK_URL=https://api.tuodominio.it/dercole-sync \
node scripts/publish-automation.mjs --input dercole-admin-backup.json --push-webhook
```

Per aggiornare direttamente anche il file letto dal sito pubblico (`assets/artwork-content.json`), aggiungi `--write-site`.

## 3. Sicurezza
- Nessuna credenziale o token viene salvata in chiaro nel repository.
- In `admin.html` il token Shopify di test viene mantenuto esclusivamente in `sessionStorage`.
- Sono consentiti solo endpoint HTTPS.
