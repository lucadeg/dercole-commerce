'use client';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import '../../assets/commerce-config.js';
import '../../assets/product-media.js';
import archiveContent from '../../assets/artwork-content.json';
Object.assign(window,{dercoleLocalContent:archiveContent});
function ArtworkMedia({id,title,labels}:{id:string;title:string;labels:Record<string,string>}){
  const host=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const node=host.current;
    if(!node)return;
    (window as Window & {renderArtworkMedia?:(el:HTMLElement,id:string,labels:Record<string,string>,title:string)=>void}).renderArtworkMedia?.(node,id,labels,title);
    return ()=>node.replaceChildren();
  },[id,title,labels]);
  return <div ref={host} className="artwork-media"/>;
}
import { ShoppingBag, User, Search, X, ArrowUp } from 'lucide-react';
import { LANGUAGES, categories, locale, loadLocale, formatPrice, assetUrl, type CategoryId } from './i18n/languages';
import { ImmersiveDoorHero } from './components/ImmersiveDoorHero';

export const initialLanguage = () => {
  const code = new URLSearchParams(location.search).get('lang');
  return LANGUAGES.some(l=>l.code===code) ? code! : 'it';
};
function Dialog({label,onClose,children,drawer=false}:{label:string;onClose:()=>void;children:ReactNode;drawer?:boolean}) {
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const dialog=ref.current;
    dialog?.showModal();
    return ()=>{dialog?.close()};
  },[]);
  return <dialog ref={ref} className={drawer?'drawer accessible-dialog':'modal-box accessible-dialog'}
    aria-label={label} onCancel={e=>{e.preventDefault();onClose()}}>
    {children}
  </dialog>;
}
function destination(raw:string|undefined, lang:string, items?:string[]) {
  if(!raw) return null;
  try {
    const url=new URL(raw,location.href);
    if(url.protocol!=='https:' || url.username || url.password) return null;
    if(items?.length) url.searchParams.set('items',items.join(','));
    url.searchParams.set('lang',lang);
    return url.href;
  } catch {return null}
}

export function App(){
  const [menu,setMenu]=useState(false);
  const [code,setCode]=useState(initialLanguage);
  const langRequest=useRef(0);
  const changeLanguage=async (next:string)=>{const ticket=++langRequest.current;try{await loadLocale(next);if(ticket===langRequest.current)setCode(next)}catch{if(ticket===langRequest.current)setStatus(l.labels.unavailable)}};
  const lang=LANGUAGES.find(l=>l.code===code)!;
  const l=locale(code), t=l.labels;
  const [category,setCategory]=useState<CategoryId|'all'>('all');
  const [query,setQuery]=useState('');
  const [sort,setSort]=useState('featured');
  const [active,setActive]=useState<string|null>(null);
  const [selection,setSelection]=useState<string[]>([]);
  const [drawer,setDrawer]=useState(false);
  const [account,setAccount]=useState(false);
  const [contact,setContact]=useState(false);
  const [status,setStatus]=useState('');
  useEffect(()=>{
    document.documentElement.lang=lang.code;document.documentElement.dir=lang.dir;
    document.title='D’Ercole — '+t.brandSub;
    const url=new URL(location.href);url.searchParams.set('lang',lang.code);history.replaceState(null,'',url);
  },[lang.code,lang.dir,t.brandSub]);
  useEffect(()=>{setStatus('')},[code]);
  const products=useMemo(()=>{
    const q=query.trim().toLocaleLowerCase(code);
    const list=l.items.filter(p=>(category==='all'||p.cat===category)&&(!q||[p.title,p.epoch,p.short,l.cats[p.cat],...Object.values(p.specs)].join(' ').toLocaleLowerCase(code).includes(q)));
    if(sort==='asc') return list.sort((a,b)=>a.priceEur-b.priceEur);
    if(sort==='desc') return list.sort((a,b)=>b.priceEur-a.priceEur);
    return list;
  },[l,category,query,sort,code]);
  const item=l.items.find(p=>p.id===active);
  const selected=l.items.filter(p=>selection.includes(p.id));
  const price=(n:number)=>formatPrice(n,lang);
  const add=(id:string)=>{if(!l.items.some(p=>p.id===id&&p.available)){setStatus(t.sold_out);return}if(selection.includes(id)){setStatus(t.duplicate);return}setSelection(prev=>prev.includes(id)?prev:[...prev,id]);setActive(null);setDrawer(true);setStatus(t.added)};
  const jump=(c:CategoryId|'all')=>{setCategory(c);document.getElementById('collezione')?.scrollIntoView()};
  const checkout=destination(import.meta.env.VITE_MEDUSA_CHECKOUT_URL,code,selection);
  const accountUrl=destination(import.meta.env.VITE_MEDUSA_ACCOUNT_URL,code);
  const contactEmail=String(import.meta.env.VITE_CONTACT_EMAIL||'').trim();
  const canContact=/^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(contactEmail);
  const contactDraft=()=>{
    if(!canContact){setStatus(t.contactDemo);return}
    const body=selected.map(p=>p.title+' ('+p.id+')').join('\n');
    location.href='mailto:'+contactEmail+'?subject='+encodeURIComponent(t.contact)+'&body='+encodeURIComponent(body);
  };
  return <div dir={lang.dir} onClick={e=>{if(!(e.target as Element).closest('.tour-menu'))setMenu(false)}} onKeyDown={e=>{if(e.key==='Escape')setMenu(false)}}>
    <a className="skip-link" href="#collezione">{t.skip}</a>
    <header className="site-header">
      <button type="button" className="tour-menu" aria-label={t.pRooms} aria-controls="tour-nav" aria-expanded={menu} onClick={()=>setMenu(!menu)}/>
      <a href="#la-soglia" className="brand-mark"><strong>D’ERCOLE</strong><span>{t.brandSub}</span></a>
      <nav id="tour-nav" className="main-nav" aria-label={t.pRooms}>
        <a href="#la-soglia">{t.navDoor}</a><a href="#collezione">{t.navCatalog}</a>
        <a href="#restauro">{t.navRestoration}</a><a href="#storie-faq">{t.navBlog}</a>
        <button type="button" onClick={()=>setContact(true)}>{t.navContact}</button>
      </nav>
      <div className="header-tools" data-locale={code.toUpperCase()}>
        <select className="lang-select" aria-label={t.chooseLanguage} value={code} onChange={e=>void changeLanguage(e.target.value)}>
          {LANGUAGES.map(x=><option key={x.code} value={x.code}>{x.native}</option>)}
        </select>
        <button type="button" className="icon-pill" onClick={()=>setAccount(true)} aria-label={t.account}><User size={16}/>{t.account}</button>
        <button type="button" className="icon-pill" onClick={()=>setDrawer(true)} aria-label={t.cart}><ShoppingBag size={16}/><span className="badge-cnt">{selection.length}</span></button>
      </div>
    </header>
    <ImmersiveDoorHero lang={lang} onSelectCategory={jump} onOpenContact={()=>setContact(true)} />
    <main>
      <section className="section" id="collezione">
        <div className="section-head"><h2>{t.catTitle}</h2></div>
        <div className="catalog-controls">
          <div className="catalog-search"><Search size={16}/><input className="search-input" aria-label={t.searchPlaceholder} placeholder={t.searchPlaceholder} value={query} onChange={e=>setQuery(e.target.value)}/></div>
          <div className="chapter-pills">{(['all',...categories] as const).map(c=><button type="button" key={c} aria-pressed={category===c} className={'chapter-pill '+(category===c?'active':'')} onClick={()=>setCategory(c)}>{c==='all'?t.allCategories:l.cats[c]}</button>)}</div>
          <select className="lang-select" aria-label={t.sortFeatured} value={sort} onChange={e=>setSort(e.target.value)}>
            <option value="featured">{t.sortFeatured}</option><option value="asc">{t.sortPriceAsc}</option><option value="desc">{t.sortPriceDesc}</option>
          </select>
        </div>
        <div className="prod-grid">{products.map(p=><article key={p.id} className="p-card">
          <button type="button" className="p-img-box artwork-image" onClick={()=>setActive(p.id)} aria-label={t.quickView+': '+p.title}><img loading="lazy" decoding="async" src={assetUrl(p.img)} alt={p.title}/></button>
          <div className="p-body">
            <small>{l.cats[p.cat]} · {p.epoch}</small><h3>{p.title}</h3><p>{p.short}</p>
            <div className="p-price-row"><strong>{price(p.priceEur)}</strong></div>
            <div className="p-actions"><button type="button" className="btn-outline" onClick={()=>setActive(p.id)}>{t.quickView}</button><button type="button" className="btn-gold" disabled={!p.available} onClick={()=>add(p.id)}>{p.available?t.addToCart:t.sold_out}</button></div>
          </div>
        </article>)}</div>
        {!products.length && <p role="status">{t.noResults}</p>}
      </section>
      <section className="section" id="lookbook"><div className="section-head"><h2>{t.pRooms}</h2></div>
        <div className="blog-grid">{categories.map(cat=>{
          const p=l.items.find(x=>x.cat===cat)!;
          return <button type="button" className="blog-card" key={cat} onClick={()=>jump(cat)}><img src={assetUrl(p.img)} alt="" loading="lazy"/><div><h3>{l.roomTitles[cat]}</h3></div></button>
        })}</div>
      </section>
      <section className="section" id="restauro"><div className="section-head"><h2>{t.navRestoration}</h2></div>
        <div className="blog-grid">{l.video.map(([tag,title,desc],idx)=><article className="blog-card" key={tag}><img loading="lazy" alt="" src={assetUrl(l.items[[2,0,4][idx]].img)}/><div><small>{tag}</small><h3>{title}</h3><p>{desc}</p></div></article>)}</div>
      </section>
      <section className="section" id="storie-faq"><div className="section-head"><h2>{t.blogTitle}</h2></div>
        <div className="blog-grid">{l.blog.map((post,i)=><article className="blog-card" key={i}><img loading="lazy" alt="" src={assetUrl(l.items[[2,4,6][i]].img)}/><div><small>{post.tag}</small><h3>{post.title}</h3><p>{post.desc}</p></div></article>)}</div>
        <h3 className="faq-heading">{t.faq}</h3><div className="faq-list">{l.faq.map(row=><details key={row.q} className="faq-item"><summary>{row.q}</summary><p>{row.a}</p></details>)}</div>
      </section>
    </main>
    <footer className="site-footer"><div className="footer-grid"><div><strong>D’ERCOLE</strong><p>{t.footerDesc}</p></div><div><h4>{t.pShop}</h4><ul><li>Via di Leuca, 57</li><li>{t.footerCountry}</li><li>{l.hours}</li><li>{l.pm}</li></ul></div><div><h4>{t.pRooms}</h4><ul>{categories.map(c=><li key={c}><button type="button" onClick={()=>jump(c)}>{l.cats[c]}</button></li>)}</ul></div><div><h4>{t.pContacts}</h4><button type="button" className="btn-outline" onClick={()=>setContact(true)}>{t.contact}</button></div></div></footer>
    <div className="sticky-fab"><button type="button" className="icon-pill" aria-label={t.backToTop} onClick={()=>window.scrollTo({top:0})}><ArrowUp size={16}/></button></div>
    {item && <Dialog label={item.title} onClose={()=>setActive(null)}><button type="button" className="close-x" aria-label={t.close} onClick={()=>setActive(null)}><X/></button><div className="artwork-detail"><img src={assetUrl(item.img)} alt={item.title}/><div><small>{item.epoch}</small><h2>{item.title}</h2><p>{item.story}</p><p className="artwork-price">{price(item.priceEur)}</p><dl>{Object.entries(item.specs).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl><button type="button" className="btn-gold" disabled={!item.available} onClick={()=>add(item.id)}>{item.available?t.addToCart:t.sold_out}</button></div></div><ArtworkMedia id={item.id} title={item.title} labels={t}/><h3>{t.jvEye}</h3><p>{item.videoScript}</p><h3>{t.prodTimelineTitle}</h3><ol>{item.timeline.map(([heading,desc],i)=><li key={i}><strong>{heading}</strong><p>{desc}</p></li>)}</ol></Dialog>}
    {drawer && <Dialog label={t.cart} drawer onClose={()=>setDrawer(false)}><button type="button" className="close-x" aria-label={t.close} onClick={()=>setDrawer(false)}><X/></button><h2>{t.cart}</h2>{!selected.length?<p>{t.empty}</p>:selected.map(p=><div key={p.id} className="selection-row"><img src={assetUrl(p.img)} alt=""/><div><h3>{p.title}</h3><p>{price(p.priceEur)}</p></div><button type="button" aria-label={t.remove+': '+p.title} onClick={()=>setSelection(prev=>prev.filter(id=>id!==p.id))}><X/></button></div>)}<p>{t.estimated}: <strong>{price(selected.reduce((n,p)=>n+p.priceEur,0))}</strong></p><button type="button" className="btn-gold" disabled={!selected.length} onClick={()=>{if(checkout)location.assign(checkout);else{setDrawer(false);setContact(true)}}}>{checkout?t.checkout:t.reserve}</button></Dialog>}
    {account && <Dialog label={t.account} onClose={()=>setAccount(false)}><button type="button" className="close-x" aria-label={t.close} onClick={()=>setAccount(false)}><X/></button><h2>{t.account}</h2>{accountUrl?<a className="btn-gold" href={accountUrl}>{t.login}</a>:<p>{t.account_unavailable}</p>}</Dialog>}
    {contact && <Dialog label={t.contact} onClose={()=>setContact(false)}><button type="button" className="close-x" aria-label={t.close} onClick={()=>setContact(false)}><X/></button><h2>{t.contact}</h2><p>{t.contactQuote}</p>{canContact?<button type="button" className="btn-gold" onClick={contactDraft}>{t.draft_email}</button>:<p>{t.contactDemo}</p>}</Dialog>}
    <div className="status-announcement" role="status" aria-live="polite">{status}</div>
  </div>;
}
export default App;
