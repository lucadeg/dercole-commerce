'use client';
import { useEffect, useMemo, useState } from 'react';
import {
  ShoppingBag, User, Search, ShieldCheck, Truck, Award, Sparkles,
  ChevronDown, ArrowUp, X, Clock, CheckCircle2, Mail
} from 'lucide-react';
import { LANGUAGES, formatPrice, translate } from './i18n/languages';
import { commerceLabel } from './i18n/commerce';
import {
  BLOG_POSTS, CATALOG, CategoryId, FAQ_ITEMS, PRESS_LOGOS, ProductItem
} from './data/catalog';
import { ImmersiveDoorHero } from './components/ImmersiveDoorHero';
import { BeforeAfterSlider } from './components/BeforeAfterSlider';

interface CartLine {
  item: ProductItem;
  qty: number;
  swatch: string;
  size: string;
}

export function App() {
  const [langCode, setLangCode] = useState('it');
  const lang = useMemo(() => LANGUAGES.find(l => l.code === langCode) ?? LANGUAGES[0], [langCode]);

  // Apply RTL/LTR and lang attribute dynamically for all 40 languages
  useEffect(() => {
    document.documentElement.lang = lang.code;
    document.documentElement.dir = lang.dir;
  }, [lang]);

  // Live Countdown Timer
  const [secondsLeft, setSecondsLeft] = useState(48 * 3600 + 23 * 60 + 18);
  useEffect(() => {
    const id = setInterval(() => setSecondsLeft(s => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, []);
  const hh = String(Math.floor(secondsLeft / 3600)).padStart(2, '0');
  const mm = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  // Navigation & UI state
  const [megaOpen, setMegaOpen] = useState(false);
  const [category, setCategory] = useState<CategoryId | 'all'>('all');
  const [search, setSearch] = useState('');
  const [swatchFilter, setSwatchFilter] = useState<string>('all');
  const [sort, setSort] = useState<'featured' | 'asc' | 'desc'>('featured');
  const [visibleCount, setVisibleCount] = useState(6);

  // Modals & Drawers
  const [activeProduct, setActiveProduct] = useState<ProductItem | null>(null);
  const [selectedSwatch, setSelectedSwatch] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [modalQty, setModalQty] = useState(1);
  const [cartOpen, setCartOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [promoOpen, setPromoOpen] = useState(false);
  const [ageVerified, setAgeVerified] = useState(true);
  const [ageModalOpen, setAgeModalOpen] = useState(false);

  // Persistent Commerce State
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartNotes, setCartNotes] = useState('');
  const [inStorePickup, setInStorePickup] = useState(false);
  const [recentIds, setRecentIds] = useState<string[]>(['m1', 'q1']);

  const [restockAlerts, setRestockAlerts] = useState<string[]>([]);
  const [toastMsg, setToastMsg] = useState('');

  const toast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(''), 2800);
  };

  // All available color swatches for filtering
  const allSwatches = useMemo(() => {
    const map = new Map<string, string>();
    CATALOG.forEach(p => p.swatches.forEach(s => map.set(s.name, s.hex)));
    return Array.from(map.entries()).map(([name, hex]) => ({ name, hex }));
  }, []);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = CATALOG.filter(p => {
      if (category !== 'all' && p.cat !== category) return false;
      if (swatchFilter !== 'all' && !p.swatches.some(s => s.name === swatchFilter)) return false;
      if (q && !(`${p.title} ${p.epoch} ${p.materials} ${p.cat} ${p.sku}`).toLowerCase().includes(q)) return false;
      return true;
    });
    if (sort === 'asc') return [...list].sort((a, b) => a.priceEur - b.priceEur);
    if (sort === 'desc') return [...list].sort((a, b) => b.priceEur - a.priceEur);
    return list;
  }, [category, search, swatchFilter, sort]);

  const openProduct = (p: ProductItem) => {
    setActiveProduct(p);
    setSelectedSwatch(p.swatches[0]?.name ?? '');
    setSelectedSize(p.sizes[0] ?? '');
    setModalQty(1);
    setRecentIds(prev => [p.id, ...prev.filter(x => x !== p.id)].slice(0, 4));
  };

  const addToCart = (item: ProductItem, qty = 1, swatch?: string, size?: string) => {
    if (!item.available) {
      toast('Opera esaurita: attiva l’avviso di disponibilità.');
      return;
    }
    const sw = swatch || item.swatches[0]?.name || '';
    const sz = size || item.sizes[0] || '';
    setCart(prev => {
      const idx = prev.findIndex(l => l.item.id === item.id && l.swatch === sw && l.size === sz);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], qty: Math.min(item.stock + 4, copy[idx].qty + qty) };
        return copy;
      }
      return [...prev, { item, qty, swatch: sw, size: sz }];
    });
    setCartOpen(true);
    toast(`${item.title} aggiunto al carrello`);
  };

  const calcLineTotal = (line: CartLine) => {
    const tier = [...line.item.bulkPricing].reverse().find(t => line.qty >= t.qty);
    const mult = tier ? 1 - tier.discountPct / 100 : 1;
    return line.item.priceEur * line.qty * mult;
  };
  const subtotalEur = cart.reduce((s, l) => s + calcLineTotal(l), 0);
  const shippingEur = inStorePickup || subtotalEur === 0 ? 0 : 120;

  const jumpToCatalog = (cat: CategoryId | 'all') => {
    setCategory(cat);
    setMegaOpen(false);
    document.getElementById('collezione')?.scrollIntoView({ behavior: 'smooth' });
  };

  const recentProducts = recentIds.map(id => CATALOG.find(p => p.id === id)).filter(Boolean) as ProductItem[];

  return (
    <div dir={lang.dir}>
      {/* Top Promo Bar + Live Countdown Timer */}
      <div className="promo-bar" role="region" aria-label="Promozione">
        <span>{translate(lang.code, 'promo')}</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <Clock size={14} /> {translate(lang.code, 'countdownLabel')}{' '}
          <strong>{hh}:{mm}:{ss}</strong>
        </span>
      </div>

      {/* Sticky Header + Mega Menu + 40 Languages */}
      <header className="site-header" onMouseLeave={() => setMegaOpen(false)}>
        <a href="#la-soglia" className="brand-mark">
          <strong>D’ERCOLE</strong>
          <span>Antichità &amp; Vintage • Lecce</span>
        </a>

        <nav className="main-nav" aria-label="Menu principale">
          <a href="#la-soglia">{translate(lang.code, 'navDoor')}</a>
          <button
            type="button"
            onMouseEnter={() => setMegaOpen(true)}
            onClick={() => setMegaOpen(v => !v)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
          >
            {translate(lang.code, 'navCatalog')} <ChevronDown size={14} />
          </button>
          <a href="#lookbook">{translate(lang.code, 'navLookbook')}</a>
          <a href="#restauro">{translate(lang.code, 'navRestoration')}</a>
          <a href="#ordini-rapidi">{translate(lang.code, 'navQuickOrder')}</a>
          <a href="#storie-faq">{translate(lang.code, 'navBlog')}</a>
          <button type="button" onClick={() => setContactOpen(true)}>{translate(lang.code, 'navContact')}</button>
        </nav>

        <div className="header-tools">
          <select
            className="lang-select"
            aria-label="Seleziona lingua (40 lingue)"
            value={langCode}
            onChange={e => setLangCode(e.target.value)}
          >
            {LANGUAGES.map(l => (
              <option key={l.code} value={l.code}>{l.native} ({l.code.toUpperCase()})</option>
            ))}
          </select>
          <button type="button" className="icon-pill" onClick={() => setAccountOpen(true)}>
            <User size={14} /> {translate(lang.code, 'account')}
          </button>
          <button type="button" className="icon-pill" onClick={() => setCartOpen(true)}>
            <ShoppingBag size={14} /> {translate(lang.code, 'cart')}
            <span className="badge-cnt">{cart.reduce((s, l) => s + l.qty, 0)}</span>
          </button>
        </div>

        {/* Mega Menu Panel with Promotions */}
        {megaOpen && (
          <div className="mega-panel" role="menu">
            {(['quadri', 'mobili', 'statue', 'oggetti'] as CategoryId[]).map(cat => (
              <div key={cat}>
                <h4 style={{ textTransform: 'capitalize' }}>{cat}</h4>
                <ul>
                  {CATALOG.filter(p => p.cat === cat).map(p => (
                    <li key={p.id}>
                      <button type="button" onClick={() => { setMegaOpen(false); openProduct(p); }}>{p.title}</button>
                    </li>
                  ))}
                  <li><button type="button" style={{ color: 'var(--gold)' }} onClick={() => jumpToCatalog(cat)}>Vedi tutta la sala →</button></li>
                </ul>
              </div>
            ))}
            <div className="mega-promo">
              <img src="/assets/hero-bottega.jpg" alt="Promozione restauro privato" />
              <small style={{ color: 'var(--gold)', letterSpacing: '.18em', textTransform: 'uppercase', fontSize: '9px' }}>Consulenza VIP</small>
              <p style={{ fontFamily: 'var(--serif)', fontSize: '18px', margin: '4px 0 8px' }}>Valutazione gratuita in giornata</p>
              <button type="button" className="btn-gold" style={{ width: '100%' }} onClick={() => { setMegaOpen(false); setContactOpen(true); }}>
                Prenota ora
              </button>
            </div>
          </div>
        )}
      </header>

      {/* IMMERSIVE 3D SEAMLESS PIETRA LECCESE DOOR + JONATHAN STORYTELLING */}
      <ImmersiveDoorHero
        lang={lang}
        onSelectCategory={jumpToCatalog}
        onOpenContact={() => setContactOpen(true)}
      />

      {/* Trust Badges Strip */}
      <section className="trust-strip" aria-label="Garanzie di affidabilità">
        <div className="trust-item"><ShieldCheck color="#d8b366" /><div><strong>Autenticità Certificata</strong>Perizia e provenienza firmata</div></div>
        <div className="trust-item"><Truck color="#d8b366" /><div><strong>Spedizioni Assicurate UE</strong>Casse museali su misura</div></div>
        <div className="trust-item"><Award color="#d8b366" /><div><strong>Garanzia Restauro 24 Mesi</strong>Gommalacca &amp; orologeria</div></div>
        <div className="trust-item"><Sparkles color="#d8b366" /><div><strong>III Generazione · Lecce</strong>Via di Leuca, 57</div></div>
      </section>

      {/* Press & Media Coverage */}
      <div className="press-strip" aria-label="Copertura mediatica">
        {PRESS_LOGOS.map(logo => <span key={logo}>{logo}</span>)}
      </div>

      {/* ENTERPRISE CATALOG & PRODUCT DISCOVERY */}
      <section className="section" id="collezione">
        <div className="breadcrumbs">Home / Collezione / {category === 'all' ? 'Tutte le Sale' : category.toUpperCase()}</div>
        <div className="section-head">
          <div>
            <small>Merchandising &amp; Scoperta del Prodotto</small>
            <h2>La Collezione delle 4 Sale</h2>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <button type="button" className="btn-outline" onClick={() => setPromoOpen(true)}>Offerte Privati</button>
            <button type="button" className="btn-outline" onClick={() => setAgeModalOpen(true)}>Lotti Riservati +18</button>
          </div>
        </div>

        {/* Search, Category, Color Swatch & Sort Controls */}
        <div className="catalog-controls">
          <div style={{ position: 'relative', flex: 1, minWidth: '220px' }}>
            <Search size={15} style={{ position: 'absolute', insetInlineStart: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--gold)' }} />
            <input
              className="search-input"
              style={{ paddingInlineStart: '36px', width: '100%' }}
              placeholder={translate(lang.code, 'searchPlaceholder')}
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {(['all', 'quadri', 'mobili', 'statue', 'oggetti'] as const).map(c => (
              <button
                key={c}
                type="button"
                className={`chapter-pill ${category === c ? 'active' : ''}`}
                onClick={() => setCategory(c)}
              >
                {c === 'all' ? translate(lang.code, 'allCategories') : c}
              </button>
            ))}
          </div>
          <select className="lang-select" value={sort} onChange={e => setSort(e.target.value as 'featured' | 'asc' | 'desc')}>
            <option value="featured">{translate(lang.code, 'sortFeatured')}</option>
            <option value="asc">{translate(lang.code, 'sortPriceAsc')}</option>
            <option value="desc">{translate(lang.code, 'sortPriceDesc')}</option>
          </select>
          <div className="swatch-row" aria-label="Filtri per campione di colore">
            <button type="button" className={`chapter-pill ${swatchFilter === 'all' ? 'active' : ''}`} onClick={() => setSwatchFilter('all')}>Tutti</button>
            {allSwatches.map(s => (
              <button
                key={s.name}
                type="button"
                title={s.name}
                aria-label={s.name}
                className={`swatch-dot ${swatchFilter === s.name ? 'active' : ''}`}
                style={{ backgroundColor: s.hex }}
                onClick={() => setSwatchFilter(swatchFilter === s.name ? 'all' : s.name)}
              />
            ))}
          </div>
        </div>

        {/* Product Grid with Rollover, Badges, Stock Count, Quick View & Quick Buy */}
        <div className="prod-grid">
          {filteredProducts.slice(0, visibleCount).map(p => (
            <article key={p.id} className="p-card">
              <div className="p-img-box" onClick={() => openProduct(p)} style={{ cursor: 'pointer' }}>
                <div className="p-badges">
                  {p.badges.map(b => <span key={b} className="p-badge">{b}</span>)}
                </div>
                <img src={p.img} alt={p.title} />
                <img className="alt" src={p.altImg} alt="" aria-hidden="true" />
              </div>
              <div className="p-body">
                <small>{p.cat} · {p.sku}</small>
                <h3>{p.title}</h3>
                <p style={{ fontSize: '12.5px', color: 'var(--muted)' }}>{p.short}</p>
                <div className="swatch-row">
                  {p.swatches.map(s => (
                    <span key={s.name} title={s.name} className="swatch-dot" style={{ backgroundColor: s.hex, width: '14px', height: '14px' }} />
                  ))}
                  <span className="p-stock" style={{ marginInlineStart: 'auto' }}>
                    {p.available ? `Disponibili: ${p.stock}` : 'Esaurito'}
                  </span>
                </div>
                <div className="p-price-row">
                  <strong>{formatPrice(p.priceEur, lang)}</strong>
                  {p.compareAtEur && <s>{formatPrice(p.compareAtEur, lang)}</s>}
                </div>
                <div className="p-actions">
                  <button type="button" className="btn-outline" onClick={() => openProduct(p)}>
                    {translate(lang.code, 'quickView')}
                  </button>
                  {p.available ? (
                    <button type="button" className="btn-gold" onClick={() => addToCart(p)}>
                      {translate(lang.code, 'quickBuy')}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-outline"
                      onClick={() => {
                        setRestockAlerts(prev => (prev.includes(p.id) ? prev : [...prev, p.id]));
                        toast('Avviso di disponibilità attivato!');
                      }}
                    >
                      {restockAlerts.includes(p.id) ? 'Alert attivo ✓' : translate(lang.code, 'notifyRestock')}
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Progressive Load / Infinite Scroll trigger */}
        {visibleCount < filteredProducts.length && (
          <div style={{ textAlign: 'center', marginTop: '28px' }}>
            <button type="button" className="btn-outline" onClick={() => setVisibleCount(c => c + 6)}>
              Carica altri capolavori ({filteredProducts.length - visibleCount} rimanenti)
            </button>
          </div>
        )}

        {/* Recently Viewed */}
        {recentProducts.length > 0 && (
          <div style={{ marginTop: '48px' }}>
            <h3 style={{ fontFamily: 'var(--serif)', fontSize: '26px', marginBottom: '14px' }}>{translate(lang.code, 'recentlyViewed')}</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))', gap: '14px' }}>
              {recentProducts.map(p => (
                <button key={p.id} type="button" className="p-card" style={{ textAlign: 'start' }} onClick={() => openProduct(p)}>
                  <img src={p.img} alt={p.title} style={{ width: '100%', height: '130px', objectFit: 'cover' }} />
                  <div style={{ padding: '10px 12px' }}>
                    <div style={{ fontFamily: 'var(--serif)', fontSize: '16px' }}>{p.title}</div>
                    <div style={{ color: 'var(--gold-bright)', fontSize: '13px' }}>{formatPrice(p.priceEur, lang)}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* LOOKBOOK */}
      <section className="section" id="lookbook" style={{ paddingTop: 0 }}>
        <div className="section-head">
          <div>
            <small>Lookbook delle 4 Sale Storiche</small>
            <h2>Atmosfere Museali</h2>
          </div>
        </div>
        <div className="blog-grid">
          {[
            { cat: 'quadri' as CategoryId, img: '/assets/rooms/room-quadri.jpg', title: 'Sala I · Velluto Cremisi & Dipinti' },
            { cat: 'mobili' as CategoryId, img: '/assets/rooms/room-tribuna.jpg', title: 'Sala II · Tribuna Ebanisteria' },
            { cat: 'oggetti' as CategoryId, img: '/assets/rooms/room-oggetti.jpg', title: 'Sala IV · Salone Vintage & Bronzi' }
          ].map(room => (
            <button key={room.cat} type="button" className="blog-card" style={{ textAlign: 'start' }} onClick={() => jumpToCatalog(room.cat)}>
              <img src={room.img} alt={room.title} />
              <div>
                <h3 style={{ fontFamily: 'var(--serif)', fontSize: '21px', fontWeight: 400 }}>{room.title}</h3>
                <span style={{ color: 'var(--gold)', fontSize: '11px', letterSpacing: '.18em', textTransform: 'uppercase' }}>Esplora sala →</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* INTERACTIVE BEFORE & AFTER RESTORATION SLIDER */}
      <section className="section" id="restauro">
        <div className="section-head">
          <div>
            <small>Immagini a scorrimento Prima e Dopo</small>
            <h2>La Magia della Gommalacca a Tampone</h2>
          </div>
        </div>
        <BeforeAfterSlider lang={lang} />
      </section>

      {/* QUICK ORDER LIST (Enterprise / Interior Designers / B2B) */}
      <section className="section" id="ordini-rapidi">
        <div className="section-head">
          <div>
            <small>Elenco per Ordini Rapidi &amp; Prezzo per Quantità</small>
            <h2>Listino Collezionisti &amp; Architetti</h2>
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="qo-table">
            <thead>
              <tr>
                <th>SKU</th><th>Opera</th><th>Disponibilità</th><th>Sconto Quantità</th><th>Prezzo</th><th>Azione</th>
              </tr>
            </thead>
            <tbody>
              {CATALOG.map(p => (
                <tr key={p.id}>
                  <td style={{ color: 'var(--gold)' }}>{p.sku}</td>
                  <td>{p.title}</td>
                  <td>{p.available ? `${p.stock} disp.` : 'Esaurito'}</td>
                  <td style={{ color: 'var(--dim)' }}>{p.bulkPricing.length ? p.bulkPricing.map(b => `${b.qty}+ (-${b.discountPct}%)`).join(', ') : 'Pezzo unico'}</td>
                  <td style={{ fontFamily: 'var(--serif)', fontSize: '18px' }}>{formatPrice(p.priceEur, lang)}</td>
                  <td>
                    <button type="button" className="btn-outline" style={{ padding: '6px 12px' }} disabled={!p.available} onClick={() => addToCart(p)}>
                      {p.available ? '+ Carrello' : 'Esaurito'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* BLOG & FAQ */}
      <section className="section" id="storie-faq">
        <div className="section-head">
          <div><small>Journal &amp; Tradizione</small><h2>Dal Diario di Bottega</h2></div>
        </div>
        <div className="blog-grid" style={{ marginBottom: '48px' }}>
          {BLOG_POSTS.map(post => (
            <article key={post.id} className="blog-card">
              <img src={post.img} alt={post.title} />
              <div>
                <small style={{ color: 'var(--gold)', fontSize: '10px', letterSpacing: '.18em', textTransform: 'uppercase' }}>{post.tag} · {post.date}</small>
                <h3 style={{ fontFamily: 'var(--serif)', fontSize: '21px', fontWeight: 400, margin: '6px 0' }}>{post.title}</h3>
                <p style={{ fontSize: '13px', color: 'var(--muted)', lineHeight: 1.6 }}>{post.excerpt}</p>
              </div>
            </article>
          ))}
        </div>

        <h3 style={{ fontFamily: 'var(--serif)', fontSize: '30px', fontWeight: 400, marginBottom: '16px' }}>Domande Frequenti (FAQ)</h3>
        <div className="faq-list">
          {FAQ_ITEMS.map(([q, a]) => (
            <details key={q} className="faq-item">
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Sticky Floating Cart & Back to Top */}
      <div className="sticky-fab">
        <button type="button" className="btn-gold" onClick={() => setCartOpen(true)} aria-label="Carrello fisso">
          <ShoppingBag size={16} /> ({cart.reduce((s, l) => s + l.qty, 0)})
        </button>
        <button type="button" className="icon-pill" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label={translate(lang.code, 'backToTop')}>
          <ArrowUp size={15} />
        </button>
      </div>

      {/* FOOTER */}
      <footer className="site-footer">
        <div className="footer-grid">
          <div>
            <strong style={{ fontFamily: 'var(--serif)', fontSize: '26px', letterSpacing: '.26em', fontWeight: 400 }}>D’ERCOLE</strong>
            <p style={{ fontSize: '13px', color: 'var(--muted)', marginTop: '10px', lineHeight: 1.6 }}>
              Antichità, Vintage &amp; Restauro Conservativo di Jonathan D’Ercole. Tre generazioni nel cuore del Salento.
            </p>
          </div>
          <div>
            <h4>Bottega &amp; Orari</h4>
            <ul>
              <li>Via di Leuca, 57</li>
              <li>73100 Lecce (LE) — Italia</li>
              <li>Lun–Sab: 09:30–13:00 / 16:30–20:00</li>
            </ul>
          </div>
          <div>
            <h4>Le 4 Sale</h4>
            <ul>
              {(['quadri', 'mobili', 'statue', 'oggetti'] as CategoryId[]).map(c => (
                <li key={c}><button type="button" onClick={() => jumpToCatalog(c)} style={{ textTransform: 'capitalize' }}>{c}</button></li>
              ))}
            </ul>
          </div>
          <div>
            <h4>Contatti &amp; Dati Societari</h4>
            <ul>
              <li>Tel / WhatsApp: +39 0832 000 000</li>
              <li>Email: info@dercoleantichita.it</li>
              <li><strong>P.IVA: IT 00000000000</strong></li>
              <li><button type="button" style={{ color: 'var(--gold-bright)', textDecoration: 'underline' }} onClick={() => setContactOpen(true)}>Valutazione Gratuita</button></li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 D’Ercole Antichità &amp; Vintage · Tutti i diritti riservati</span>
          <span>Privacy Policy · Cookie Policy · Stack Vite + React (Next.js App Router Ready)</span>
        </div>
      </footer>

      {/* QUICK VIEW / FULL PRODUCT DETAIL MODAL */}
      {activeProduct && (
        <div className="overlay-bg" role="dialog" aria-modal="true" onClick={e => { if (e.target === e.currentTarget) setActiveProduct(null); }}>
          <div className="modal-box">
            <button type="button" className="close-x" aria-label="Chiudi" onClick={() => setActiveProduct(null)}><X size={16} /></button>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: '28px' }}>
              <div>
                <div className="zoom-img"><img src={activeProduct.img} alt={activeProduct.title} /></div>
                <div style={{ marginTop: '14px', padding: '12px', border: '1px solid var(--gold-soft)', background: '#140f0b', display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <img src="/assets/jonathan-web/present-right.png" alt="Jonathan spiega il pezzo" style={{ width: '64px', height: '84px', objectFit: 'cover', objectPosition: 'top' }} />
                  <div>
                    <small style={{ color: 'var(--gold)', fontSize: '9px', letterSpacing: '.2em', textTransform: 'uppercase' }}>Spiegazione in video del maestro</small>
                    <p style={{ fontSize: '12.5px', fontStyle: 'italic', color: 'var(--cream)', marginTop: '4px' }}>{activeProduct.videoScript}</p>
                  </div>
                </div>
              </div>
              <div>
                <small style={{ color: 'var(--gold)', letterSpacing: '.22em', textTransform: 'uppercase', fontSize: '10px' }}>{activeProduct.cat} · {activeProduct.sku}</small>
                <h2 style={{ fontFamily: 'var(--serif)', fontSize: '34px', fontWeight: 400, marginTop: '4px' }}>{activeProduct.title}</h2>
                <div style={{ fontFamily: 'var(--serif)', fontSize: '26px', color: 'var(--gold-bright)', margin: '8px 0' }}>{formatPrice(activeProduct.priceEur, lang)}</div>
                <p style={{ fontSize: '13.5px', color: 'var(--muted)', lineHeight: 1.65 }}>{activeProduct.story}</p>

                <div style={{ marginTop: '14px' }}>
                  <small style={{ color: 'var(--gold)', display: 'block', marginBottom: '6px' }}>Finitura / Campione di colore: {selectedSwatch}</small>
                  <div className="swatch-row">
                    {activeProduct.swatches.map(s => (
                      <button key={s.name} type="button" className={`swatch-dot ${selectedSwatch === s.name ? 'active' : ''}`} style={{ backgroundColor: s.hex }} onClick={() => setSelectedSwatch(s.name)} />
                    ))}
                  </div>
                </div>

                <div style={{ marginTop: '12px' }}>
                  <small style={{ color: 'var(--gold)', display: 'block', marginBottom: '6px' }}>Dimensione / Opzione</small>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {activeProduct.sizes.map(sz => (
                      <button key={sz} type="button" className={`chapter-pill ${selectedSize === sz ? 'active' : ''}`} onClick={() => setSelectedSize(sz)}>{sz}</button>
                    ))}
                  </div>
                </div>

                <div style={{ marginTop: '14px', fontSize: '12px', color: 'var(--muted)', lineHeight: 1.6, borderTop: '1px solid rgba(216,179,102,.18)', paddingTop: '12px' }}>
                  <div><strong style={{ color: 'var(--cream)' }}>Materiali:</strong> {activeProduct.materials}</div>
                  <div><strong style={{ color: 'var(--cream)' }}>Cura e uso:</strong> {activeProduct.careInfo}</div>
                  <div><strong style={{ color: 'var(--cream)' }}>Spedizione:</strong> {activeProduct.shipping}</div>
                </div>

                <div style={{ display: 'flex', gap: '10px', marginTop: '18px', alignItems: 'center' }}>
                  <input type="number" min={1} max={10} value={modalQty} onChange={e => setModalQty(Math.max(1, Number(e.target.value)))} className="lang-select" style={{ width: '68px' }} aria-label="Quantità" />
                  <button type="button" className="btn-gold" style={{ flex: 1 }} onClick={() => { addToCart(activeProduct, modalQty, selectedSwatch, selectedSize); setActiveProduct(null); }}>
                    {translate(lang.code, 'addToCart')}
                  </button>
                </div>

                {/* Cross-Sell / Recommended */}
                <div style={{ marginTop: '20px', borderTop: '1px solid rgba(216,179,102,.18)', paddingTop: '12px' }}>
                  <small style={{ color: 'var(--gold)', letterSpacing: '.18em', textTransform: 'uppercase', fontSize: '9.5px' }}>{translate(lang.code, 'recommended')}</small>
                  <div style={{ display: 'flex', gap: '8px', marginTop: '8px', flexWrap: 'wrap' }}>
                    {activeProduct.crossSell.map(id => CATALOG.find(x => x.id === id)).filter(Boolean).map(rel => (
                      <button key={rel!.id} type="button" className="btn-outline" style={{ fontSize: '10px', padding: '6px 10px' }} onClick={() => openProduct(rel!)}>
                        {rel!.title}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SLIDE-OUT CART DRAWER */}
      {cartOpen && (
        <div className="overlay-bg" style={{ justifyContent: 'flex-end', padding: 0 }} onClick={e => { if (e.target === e.currentTarget) setCartOpen(false); }}>
          <aside className="drawer" aria-label="Carrello">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '12px', borderBottom: '1px solid rgba(216,179,102,.2)' }}>
              <h3 style={{ fontFamily: 'var(--serif)', fontSize: '26px', fontWeight: 400 }}>{translate(lang.code, 'cart')}</h3>
              <button type="button" className="close-x" style={{ position: 'static' }} onClick={() => setCartOpen(false)}><X size={16} /></button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '14px 0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {cart.length === 0 ? (
                <p style={{ color: 'var(--dim)', fontSize: '13px', textAlign: 'center', marginTop: '30px' }}>Il carrello è vuoto.</p>
              ) : cart.map((line, i) => (
                <div key={`${line.item.id}-${i}`} style={{ display: 'grid', gridTemplateColumns: '64px 1fr auto', gap: '10px', padding: '10px', border: '1px solid rgba(216,179,102,.2)', background: '#1c150f' }}>
                  <img src={line.item.img} alt={line.item.title} style={{ width: '64px', height: '50px', objectFit: 'cover' }} />
                  <div>
                    <div style={{ fontFamily: 'var(--serif)', fontSize: '16px' }}>{line.item.title}</div>
                    <small style={{ color: 'var(--dim)' }}>{line.swatch} · x{line.qty}</small>
                    <div style={{ color: 'var(--gold-bright)', fontSize: '13px' }}>{formatPrice(calcLineTotal(line), lang)}</div>
                  </div>
                  <button type="button" aria-label={commerceLabel(lang.code, "remove")} onClick={() => setCart(prev => prev.filter((_, idx) => idx !== i))} style={{ color: 'var(--dim)' }}><X size={14} /></button>
                </div>
              ))}
            </div>
            <div style={{ borderTop: '1px solid rgba(216,179,102,.2)', paddingTop: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: 'var(--muted)' }}>
                <input type="checkbox" checked={inStorePickup} onChange={e => setInStorePickup(e.target.checked)} />
                {translate(lang.code, 'pickupStore')}
              </label>
              <textarea
                placeholder={translate(lang.code, 'cartNotes')}
                value={cartNotes}
                onChange={e => setCartNotes(e.target.value)}
                rows={2}
                className="search-input"
                style={{ width: '100%' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                <span>{commerceLabel(lang.code, 'shipping')}</span><span>—</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <span>{commerceLabel(lang.code, 'subtotal')}</span>
                <strong style={{ fontFamily: 'var(--serif)', fontSize: '26px', color: 'var(--gold-bright)' }}>
                  {formatPrice(subtotalEur, lang)}
                </strong>
              </div>
              <button
                type="button"
                className="btn-gold"
                onClick={() => {
                  const destination = import.meta.env.VITE_MEDUSA_CHECKOUT_URL;
                  if (!destination || !cart.length || cart.some(line => line.qty !== 1) || new Set(cart.map(line => line.item.id)).size !== cart.length) {
                    toast(commerceLabel(lang.code, 'unavailable'));
                    return;
                  }
                  try {
                    const url = new URL(destination, window.location.href);
                    if (url.protocol !== 'https:' || url.username || url.password) throw new Error('Invalid checkout URL');
                    url.searchParams.set('items', cart.map(line => line.item.id).join(','));
                    url.searchParams.set('lang', lang.code);
                    window.location.assign(url.href);
                  } catch { toast(commerceLabel(lang.code, 'unavailable')); }
                }}
              >
                {commerceLabel(lang.code, 'checkout')}
              </button>
              <button type="button" className="btn-outline" onClick={() => { setAccountOpen(true); setCartOpen(false); }}>
                {translate(lang.code, 'account')}
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* ACCOUNT & SHOP PAY MODAL */}
      {accountOpen && (
        <div className="overlay-bg" role="dialog" aria-modal="true" onClick={e => { if (e.target === e.currentTarget) setAccountOpen(false); }}>
          <div className="modal-box" style={{ maxWidth: '460px' }}>
            <button type="button" className="close-x" onClick={() => setAccountOpen(false)}><X size={16} /></button>
            <h3 style={{ fontFamily: 'var(--serif)', fontSize: '30px', marginBottom: '10px' }}>{translate(lang.code, 'account')}</h3>
            <button type="button" className="btn-gold" onClick={() => {
              const destination = import.meta.env.VITE_MEDUSA_ACCOUNT_URL;
              if (!destination) { toast(commerceLabel(lang.code, 'unavailable')); return; }
              try {
                const url = new URL(destination, window.location.href);
                if (url.protocol !== 'https:' || url.username || url.password) throw new Error('Invalid account URL');
                url.searchParams.set('lang', lang.code);
                window.location.assign(url.href);
              } catch { toast(commerceLabel(lang.code, 'unavailable')); }
            }}>{commerceLabel(lang.code, 'login')}</button>
          </div>
        </div>
      )}

      {/* CONTACT & FREE APPRAISAL MODAL */}
      {contactOpen && (
        <div className="overlay-bg" role="dialog" aria-modal="true" onClick={e => { if (e.target === e.currentTarget) setContactOpen(false); }}>
          <div className="modal-box" style={{ maxWidth: '780px' }}>
            <button type="button" className="close-x" onClick={() => setContactOpen(false)}><X size={16} /></button>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: '24px', alignItems: 'end' }}>
              <div style={{ textAlign: 'center', background: 'radial-gradient(circle at 50% 35%,#2f2419,#140f0b)', padding: '16px 12px 0', border: '1px solid var(--gold-soft)' }}>
                <p style={{ fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: '16px' }}>«Mandami la foto del tuo mobile o dipinto per una stima riservata.»</p>
                <img src="/assets/jonathan-web/master-crossed.png" alt="Jonathan D’Ercole" style={{ height: '240px', margin: '10px auto 0' }} />
              </div>
              <form onSubmit={e => { e.preventDefault(); setContactOpen(false); toast('Richiesta inviata a Jonathan!'); }} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <h3 style={{ fontFamily: 'var(--serif)', fontSize: '28px' }}>Contatto &amp; Valutazione</h3>
                <input className="search-input" required placeholder="Nome e Cognome" />
                <input className="search-input" required placeholder="Email o Telefono" />
                <select className="search-input"><option>Valutazione gratuita</option><option>Restauro conservativo</option><option>Appuntamento in bottega</option></select>
                <textarea className="search-input" rows={3} required placeholder="Descrivi l’opera..." />
                <button type="submit" className="btn-gold"><Mail size={14} /> Invia a Jonathan</button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* PROMO POPUP */}
      {promoOpen && (
        <div className="overlay-bg" role="dialog" aria-modal="true" onClick={e => { if (e.target === e.currentTarget) setPromoOpen(false); }}>
          <div className="modal-box" style={{ maxWidth: '460px', textAlign: 'center' }}>
            <button type="button" className="close-x" onClick={() => setPromoOpen(false)}><X size={16} /></button>
            <small style={{ color: 'var(--gold)', letterSpacing: '.24em', textTransform: 'uppercase', fontSize: '10px' }}>Esclusiva Privati</small>
            <h3 style={{ fontFamily: 'var(--serif)', fontSize: '32px', margin: '8px 0' }}>-10% sul Restauro Conservativo</h3>
            <p style={{ fontSize: '13px', color: 'var(--muted)', marginBottom: '16px' }}>Iscriviti per ricevere in anteprima i pezzi appena restaurati da Jonathan.</p>
            <button type="button" className="btn-gold" style={{ width: '100%' }} onClick={() => { setPromoOpen(false); toast('Iscrizione confermata!'); }}>Attiva il codice LECCE10</button>
          </div>
        </div>
      )}

      {/* AGE VERIFICATION MODAL (Optional Estate Lots) */}
      {ageModalOpen && (
        <div className="overlay-bg" role="dialog" aria-modal="true">
          <div className="modal-box" style={{ maxWidth: '440px', textAlign: 'center' }}>
            <h3 style={{ fontFamily: 'var(--serif)', fontSize: '28px', marginBottom: '10px' }}>{translate(lang.code, 'ageGateTitle')}</h3>
            <p style={{ fontSize: '13px', color: 'var(--muted)', marginBottom: '16px' }}>Sezione aste e lotti d’archivio privati reservati a maggiori di 18 anni.</p>
            <button type="button" className="btn-gold" onClick={() => { setAgeVerified(true); setAgeModalOpen(false); toast('Accesso verificato (+18)'); }}>
              {translate(lang.code, 'ageGateBtn')} ({ageVerified ? '✓' : ''})
            </button>
          </div>
        </div>
      )}

      {/* Toast */}
      {toastMsg && (
        <div style={{ position: 'fixed', bottom: '28px', left: '50%', transform: 'translateX(-50%)', zIndex: 110, padding: '10px 22px', background: '#1c140e', border: '1px solid var(--gold)', color: 'var(--gold-bright)', fontSize: '11px', letterSpacing: '.16em', textTransform: 'uppercase' }}>
          {toastMsg}
        </div>
      )}
    </div>
  );
}
export default App;
