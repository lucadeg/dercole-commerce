# D’Ercole Antichità & Vintage — Enterprise E-Commerce

[![Live on GitHub Pages](https://img.shields.io/badge/Live%20Site-GitHub%20Pages-d8b366?style=for-the-badge)](https://lucadeg.github.io/dercole-commerce/)

> **Sito Live (GitHub Pages):** https://lucadeg.github.io/dercole-commerce/

Esperienza museale immersiva ed e-commerce enterprise per **D’Ercole Antichità & Vintage — Via di Leuca, 57 • 73100 Lecce**, fondata e guidata da **Jonathan D’Ercole** (III generazione di antiquari e restauratori nel Salento).

---

## Caratteristiche principali

### Esperienza Immersiva (`index.html`)
- **Portone barocco 3D in legno massello e pietra leccese** con continuazione laterale seamless (`assets/muro-sx.jpg` + `assets/portone-cornice.png` + `assets/muro-dx.jpg`), apertura a doppia anta allo scroll e maschera sfumata ad alto contrasto.
- **Targhette laterali in ottone** con indirizzo, orari, sale, contatti diretti, `P.IVA` e link legali.
- **Storytelling di Jonathan D’Ercole su 3 capitoli** con foto reali scontornate e **3 sfondi distinti**:
  1. *Il mio laboratorio* (`assets/hero-bottega.jpg`)
  2. *L’eredità di mio padre / Un’arte rara nel mondo* (`assets/story-bg-heritage.jpg`)
  3. *Scegli la prima galleria* (`assets/story-bg-galleries.jpg`)
- **4 Sale Museali** (*Quadri*, *Mobili*, *Statue*, *Oggetti*) con sfondi fotografici ispirati alla *Tribuna degli Uffizi*, *Museo dell'Opera del Duomo* e saloni storici.
- **40 lingue + RTL automatico** (`ar`, `he`, `fa`, `ur`) selezionabili direttamente dall'header della Home.
- **Gestione & Caricamento Prodotti (SKU)**: modal integrata per inserire/rimuovere prodotti con codice SKU, categoria, epoca, prezzo e immagine + esportazione JSON compatibile con **Shopify Admin / Storefront API**.
- **Account Cliente**: Registrazione, Login e *Accedi con Shop* salvati in locale.
- **Documenti Legali**: *Termini e Condizioni*, *Privacy Policy (GDPR)* e *Cookie Policy* accessibili dal footer e dalle targhette laterali.
- **Video spiegazione del maestro** integrata in ogni scheda prodotto (`ASSET_URLS.piecesVideo`).

### Applicazione Enterprise (`ecommerce-app/`)
Stack **Vite + React + TypeScript** pronto per migrazione diretta a **Next.js App Router** e **Shopify Storefront API / Shopify Plus** (`ecommerce-app/src/lib/shopify.ts`):
- Mega Menu con promozioni, Promo bar con countdown timer, Ricerca avanzata, Filtri per campione colore, Ordinamento, Breadcrumbs, Vista rapida, Zoom immagine, Rollover, Slider **Prima & Dopo** del restauro, Lookbook, Elenco Ordini Rapidi, Sconti per quantità, Alert di disponibilità, Blog, FAQ, Modulo contatti, Verifica età (+18), Promo popup, Trust badges, Press strip, Visualizzati di recente, Torna all'inizio.

---

## Struttura della Repository

```
dercole-commerce/
├── index.html                 # Esperienza live pubblicata su GitHub Pages
├── assets/
│   ├── fonts.css              # Font editoriali offline (Cormorant Garamond, Jost)
│   ├── hero-bottega.jpg       # Laboratorio storico
│   ├── story-bg-heritage.jpg  # Banco di restauro (Capitolo II)
│   ├── story-bg-galleries.jpg # Vestibolo gallerie (Capitolo III)
│   ├── portone-*.png/jpg      # Portone scolpito + ante 3D + cornice trasparente
│   ├── muro-sx.jpg / dx.jpg   # Continuazione seamless in pietra leccese
│   ├── jonathan-web/          # 10 pose reali scontornate di Jonathan
│   ├── rooms/                 # Sfondi fotografici delle 4 sale museali
│   └── quadri/mobili/statue/oggetti-*.jpg
├── ecommerce-app/             # App Vite + React + TypeScript (Next.js Ready)
│   ├── src/lib/shopify.ts     # Client GraphQL Shopify Storefront API
│   ├── src/i18n/languages.ts  # 40 lingue + RTL + valuta dinamica
│   ├── src/data/catalog.ts    # Catalogo completo SKU, Blog, FAQ
│   ├── src/components/        # DoorHero, BeforeAfterSlider
│   └── next.config.mjs        # Configurazione i18n Next.js
└── README.md
```

---

## Avvio locale

### Versione statica (`index.html`)
```bash
python -m http.server 8787
# Apri http://localhost:8787/
```

### App Enterprise (`ecommerce-app/`)
```bash
cd ecommerce-app
npm install --no-audit --no-fund
npm run dev
# Apri http://localhost:5173/
```

## Connessione a Shopify
Imposta in `ecommerce-app/.env.local`:
```env
VITE_SHOPIFY_DOMAIN=tuo-negozio.myshopify.com
VITE_SHOPIFY_STOREFRONT_TOKEN=il_tuo_token_storefront
```

---

**Contatti & Dati Societari**  
D’Ercole Antichità & Vintage di Jonathan D’Ercole  
Via di Leuca, 57 — 73100 Lecce (LE)  
P.IVA: `IT 00000000000` *(sostituire con dato definitivo)*  
Email: `info@dercoleantichita.it`
