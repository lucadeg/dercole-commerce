'use client';
import { useEffect, useRef, useState } from 'react';
import { assetUrl, categories, locale, type LangMeta, type CategoryId } from '../i18n/languages';

interface Props{
  lang:LangMeta;
  onSelectCategory:(cat:CategoryId)=>void;
  onOpenContact:()=>void;
}
const backgrounds=['hero-bottega.jpg','story-bg-heritage.jpg','story-bg-galleries.jpg'];
const poses=['welcome-arms.png','story-hands.png','present-right.png'];

function travelHeight(section:HTMLElement){
  const scene=section.querySelector<HTMLElement>('.door-hero-sticky');
  const top=scene?parseFloat(getComputedStyle(scene).top)||0:0;
  return Math.max(1,section.offsetHeight-(scene?.offsetHeight||innerHeight)-top);
}
export function ImmersiveDoorHero({lang,onSelectCategory,onOpenContact}:Props){
  const section=useRef<HTMLElement|null>(null);
  const [progress,setProgress]=useState(0);
  const [chapter,setChapter]=useState(0);
  const [reduced,setReduced]=useState(false);
  const l=locale(lang.code),t=l.labels;
  useEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const onPreference=()=>setReduced(media.matches);
    onPreference();media.addEventListener('change',onPreference);
    let frame=0;
    const update=()=>{
      frame=0;
      const el=section.current;if(!el)return;
      const p=Math.max(0,Math.min(1,-el.getBoundingClientRect().top/travelHeight(el)));
      setProgress(p);
    };
    const scroll=()=>{if(!frame)frame=requestAnimationFrame(update)};
    window.addEventListener('scroll',scroll,{passive:true});window.addEventListener('resize',scroll);update();
    return ()=>{window.removeEventListener('scroll',scroll);window.removeEventListener('resize',scroll);media.removeEventListener('change',onPreference);if(frame)cancelAnimationFrame(frame)};
  },[]);
  const ready=reduced||progress>=.42;
  const opening=reduced?1:Math.min(1,progress/.42);
  const facade=ready?0:Math.max(0,1-Math.max(0,(progress-.25)/.17));
  const open=()=>{const el=section.current;if(el)window.scrollTo({top:window.scrollY+el.getBoundingClientRect().top+travelHeight(el)*.55,behavior:reduced?'instant':'smooth'})};
  const cur=l.chapters[chapter];
  return <section ref={section} id="la-soglia" className={'door-hero-section'+(reduced?' reduced-hero':'')} aria-label={t.navDoor}>
    <div className="door-hero-sticky">
      <div className="lab-behind">
        <img className="lab-bg" src={assetUrl('assets/'+backgrounds[chapter])} alt="" decoding="async" />
        <div className="lab-veil"/>
        <div className="lab-welcome" aria-hidden={!ready}>
          <img className="lab-jon" src={assetUrl('assets/jonathan-web/'+poses[chapter])} alt="Jonathan D’Ercole"/>
          <div className="lab-copy"><div className="eyebrow">{cur.eyebrow}</div><h2>{cur.title}</h2>{cur.quote&&<p>{cur.quote}</p>}<p>{cur.bio}</p>
            <div className="chapter-pills">{l.pills.map((label,i)=><button type="button" disabled={!ready} key={i} aria-pressed={i===chapter} className={'chapter-pill '+(i===chapter?'active':'')} onClick={()=>setChapter(i)}>{label}</button>)}</div>
            <div className="chapter-pills">{categories.map(cat=><button type="button" disabled={!ready} key={cat} className="btn-outline" onClick={()=>onSelectCategory(cat)}>{l.cats[cat]}</button>)}</div>
            <button type="button" disabled={!ready} className="btn-outline" onClick={onOpenContact}>{t.contact}</button>
          </div>
        </div>
      </div>
      {!ready&&<div className="door-facade" style={{opacity:facade}}>
        <div className="wall-plaque l"><div className="plaque-box"><h4>{t.pShop}</h4><ul><li>Via di Leuca, 57</li><li>{t.footerCountry}</li><li>{l.hours}</li><li>{l.pm}</li></ul></div></div>
        <div className="wall-plaque r"><div className="plaque-box"><h4>{t.pContacts}</h4><button type="button" onClick={onOpenContact}>{t.contact}</button></div></div>
        <div className="door-arch-box">
          <img className="muro-wing l" src={assetUrl('assets/muro-sx.jpg')} alt=""/>
          <img className="muro-wing r" src={assetUrl('assets/muro-dx.jpg')} alt=""/>
          <div className="door-cavity"><div className="d-leaf l" style={{transform:'rotateY('+(-opening*102)+'deg)'}}><img src={assetUrl('assets/portone-anta-sx.png')} alt=""/></div><div className="d-leaf r" style={{transform:'rotateY('+(opening*102)+'deg)'}}><img src={assetUrl('assets/portone-anta-dx.png')} alt=""/></div></div>
          <img className="door-stone" src={assetUrl('assets/portone-cornice.png')} alt=""/>
        </div>
        <div className="door-center-ui" style={{opacity:Math.max(0,1-progress/.22)}}><div className="door-feather-scrim"><h1>D’ERCOLE</h1><p>{t.heroTag}</p><button className="btn-gold" type="button" onClick={open}>{t.enterBtn}</button></div></div>
      </div>}
    </div>
  </section>;
}
