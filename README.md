# D’Ercole Antichità & Vintage — Enterprise E-Commerce

[![Live on GitHub Pages](https://img.shields.io/badge/Live%20Site-GitHub%20Pages-d8b366?style=for-the-badge)](https://lucadeg.github.io/dercole-commerce/)

> **Sito Live (GitHub Pages):** https://lucadeg.github.io/dercole-commerce/  
> **Repository GitHub:** https://github.com/lucadeg/dercole-commerce

Esperienza museale immersiva ed e-commerce enterprise per **D’Ercole Antichità & Vintage — Via di Leuca, 57 • 73100 Lecce**, fondata e guidata da **Jonathan D’Ercole** (III generazione di antiquari e restauratori nel Salento).

---

## Current release boundary

The exhibition localization resolver now covers 40 locales, all eight artwork cards, specifications, stories, video scripts and restoration timelines. The new `shopify-theme/` supplies a native Liquid storefront with 40 UI locales; real products, translated merchant content, Markets, payments and fulfillment remain Shopify configuration responsibilities. The `medusa-backend/` candidate and `checkout.html` / `account.html` are dedicated to real Medusa Store API operations; their public configuration defaults to reservation mode. **No live Medusa deployment, real order, or live Shopify theme activation is claimed.** See [commerce integration and activation gates](docs/commerce-integration.md). Existing marketing/demo descriptions below are legacy UI inventory, not production acceptance evidence. The React app is not yet fully localized to the same depth as the exhibition.

## Architettura & Gestione SKU
- **Esperienza Pubblica (`index.html`)**: pubblicata direttamente su GitHub Pages. Nessun pannello amministrativo o gestione SKU esposta nella Home Page pubblica.
- **Gestione & Caricamento SKU (Shopify Admin)**: la creazione, modifica, inventario e varianti SKU risiedono esclusivamente nell'**area amministratore di Shopify**, connessa tramite il client GraphQL [shopify.ts](ecommerce-app/src/lib/shopify.ts).
- **Applicazione Enterprise (`ecommerce-app/`)**: stack **Vite + React + TypeScript** predisposto per **Next.js App Router** (`next.config.mjs`) e **Shopify Plus / Storefront API**.

---

## Matrice Completa delle Funzionalità Enterprise

### Account, Carrello & Check-out
- [x] **Account cliente e accesso** (`index.html` + `ecommerce-app/src/App.tsx`)
- [x] **Menu dell'account** (stato accesso, logout, area cliente)
- [x] **Carrello e check-out** (slide-over drawer + riepilogo + invio ordine)
- [x] **Accedi con Shop** (flusso Shop Pay pronto per Storefront API)
- [x] **Acquisto rapido** (`quickBuy` diretto da card prodotto)
- [x] **Carrello a comparsa** (drawer laterale)
- [x] **Carrello fisso** (`sticky-fab` in `ecommerce-app`)
- [x] **Note carrello** (note restauro/consegna)
- [x] **Ritiro in negozio** (`Via di Leuca, 57 • Lecce`)

### Marketing e Conversioni
- [x] **Visualizzazione rapida** (*Quick View* modal)
- [x] **Visualizzati di recente** (`recentProducts`)
- [x] **Verifica dell'età** (modal opzionale lotti riservati +18)
- [x] **Traduzioni UE (`EN`, `FR`, `IT`, `DE`, `ES`) + 40 lingue globali** ([languages.ts](ecommerce-app/src/i18n/languages.ts))
- [x] **Timer per conto alla rovescia** (barra promozionale live)
- [x] **Riquadri promozionali** & **Banner promozionali**
- [x] **Promozioni nel menu** (card VIP nel Mega Menu)
- [x] **Prodotti consigliati** & **Cross-selling**
- [x] **Pop up promozionali** (codice `LECCE10`)
- [x] **Pagina delle domande frequenti (FAQ)** (accordion)
- [x] **Modulo di contatto personalizzabile** (valutazione gratuita con ritratto di Jonathan)
- [x] **Elenco per ordini rapidi** (tabella SKU per collezionisti e architetti)
- [x] **Da destra a sinistra (RTL)** automatico per `ar`, `he`, `fa`, `ur`
- [x] **Copertura mediatica** (*Press Strip*)
- [x] **Conteggio scorte** (`stock` per singolo pezzo)
- [x] **Blog** (*Dal Diario di Bottega*)
- [x] **Badge per i prodotti** (*Pezzo Unico*, *Restaurato*, *Esclusiva*, *Ultimi 2*)
- [x] **Badge di affidabilità** (*Trust Strip*)
- [x] **Avviso "Di nuovo disponibile"** (*Restock Alert* sui pezzi esauriti)
- [x] **Prezzo per quantità** (sconti a scaglioni in `bulkPricing`)
- [x] **Shopify Plus** (bridge Storefront API, Shop Pay, multi-lingua/valuta)

### Merchandising
- [x] **Zoom immagine** (`zoom-img` hover)
- [x] **Video di prodotto** (pannello spiegazione video di Jonathan per ogni pezzo)
- [x] **Tabella delle taglie / dimensioni** (`sizes` & `specs`)
- [x] **Schede di prodotto** & **Presentazione**
- [x] **Opzioni di prodotto** (varianti dimensione/finitura)
- [x] **Lookbook** (sale storiche *Tribuna*, *Velluto Cremisi*, *Salone Vintage*)
- [x] **Ingredienti / Materiali** & **Informazioni sull'uso** (`materials`, `careInfo`)
- [x] **Informazioni su spedizione e consegna** (`shipping`)
- [x] **Immagini interattive** & **Immagini ad alta risoluzione**
- [x] **Immagini a scorrimento prima e dopo** ([BeforeAfterSlider.tsx](ecommerce-app/src/components/BeforeAfterSlider.tsx))
- [x] **Gallerie di immagini** & **Effetto rollover sulle immagini**
- [x] **Campioni di colore** (`swatches` interattivi)
- [x] **Animazione** (portone barocco 3D in legno massello, cross-fade sfondi, pulviscolo dorato su `<canvas>`)
- [x] **Inserzione combinata** (set multi-pezzo come candelabri + pendola)

### Scoperta del Prodotto
- [x] **Filtri per campione di colore**
- [x] **Filtro e ordinamento dei prodotti** (categoria, prezzo crescente/decrescente, in evidenza)
- [x] **Header fisso** & **Mega menu**
- [x] **Navigazione delle pagine di collezione**
- [x] **Navigazione tracciabile** (*Breadcrumbs*)
- [x] **Pulsante "Torna all'inizio"**
- [x] **Ricerca avanzata** (titolo, epoca, materiale, categoria, SKU)
- [x] **Scorrimento infinito** / caricamento progressivo

### Qualità Tecnica, SEO, SERP & SEM
- [x] **Responsive** (desktop, tablet, mobile)
- [x] **Accessibilità (WCAG)**: contrasto verificato (`.door-scrim`), focus ring visibili, ruoli ARIA, navigazione tastiera su slider e modal.
- [x] **SEO**: `title`, `meta description`, `keywords`, `canonical`, `hreflang` UE (`it`, `en`, `fr`, `de`, `es`), `robots`.
- [x] **SERP**: Schema.org JSON-LD (`LocalBusiness` con indirizzo, orari, telefono e coordinate per rich snippet Google).
- [x] **SEM**: Open Graph (`og:*`), Twitter Card (`twitter:*`), landing page ottimizzata con CTA chiare, Trust Strip e tracciamento conversioni pronto.

---

## Sfondi Fotografici dello Storytelling
1. **Portale d'ingresso** → `assets/muro-sx.jpg` + `assets/portone-cornice.png` + `assets/muro-dx.jpg` (zero muro CSS sintetico)
2. **Capitolo I · Il mio laboratorio** → `assets/hero-bottega.jpg`
3. **Capitolo II · L’eredità di mio padre** → `assets/story-bg-heritage.jpg`
4. **Capitolo III · Scegli la prima galleria** → `assets/story-bg-galleries.jpg`
5. **Le 4 Sale Museali** → `assets/rooms/room-quadri.jpg`, `room-tribuna.jpg`, `room-statue.jpg`, `room-oggetti.jpg`

---

## Avvio Locale & Connessione Shopify
```bash
# Versione statica (Home immersiva)
python -m http.server 8787

# App Enterprise Vite + React (Next.js App Router Ready)
cd ecommerce-app
npm install --no-audit --no-fund
npm run dev
```
Configura in `ecommerce-app/.env.local`:
```env
VITE_SHOPIFY_DOMAIN=tuo-negozio.myshopify.com
VITE_SHOPIFY_STOREFRONT_TOKEN=il_tuo_token_storefront
```

---

**D’Ercole Antichità & Vintage** di Jonathan D’Ercole  
Via di Leuca, 57 — 73100 Lecce (LE) · P.IVA: `IT 00000000000`  
[Termini e Condizioni] · [Privacy Policy GDPR] · [Cookie Policy]
