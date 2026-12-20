'use client';
import { useEffect, useRef, useState } from 'react';
import { LangMeta, translate } from '../i18n/languages';
import { CategoryId } from '../data/catalog';

interface Props {
  lang: LangMeta;
  onSelectCategory: (cat: CategoryId) => void;
  onOpenContact: () => void;
}

const CHAPTERS = [
  {
    bg: '/assets/hero-bottega.jpg',
    pose: '/assets/jonathan-web/welcome-arms.png',
    eyebrow: 'Via di Leuca, 57 • Lecce',
    title: 'Il mio laboratorio',
    quote: '«Benvenuto tra le volte in pietra leccese dove restauro mobili, quadri e sculture con la stessa cura di mio padre.»',
    bio: 'Entri nel cuore operativo di D’Ercole Antichità & Vintage: gommalacca a tampone, doratura a foglia e conservazione rispettosa.'
  },
  {
    bg: '/assets/story-bg-heritage.jpg',
    pose: '/assets/jonathan-web/story-hands.png',
    eyebrow: 'Cresciuto in bottega sin da bambino',
    title: 'L’eredità di mio padre',
    quote: '«I miei primi giocattoli erano i trucioli di noce e il tampone di gommalacca tra le mani di mio padre.»',
    bio: 'Sin da piccolo ho imparato ad ascoltare il legno, riconoscere la patina autentica e preservare un’arte sempre più rara e ricercata nel mondo.'
  },
  {
    bg: '/assets/story-bg-galleries.jpg',
    pose: '/assets/jonathan-web/present-right.png',
    eyebrow: 'La tua guida privata nelle sale',
    title: 'Scegli la prima galleria',
    quote: '«Dimmi da quale sala vuoi iniziare: ti mostrerò ogni opera spiegandoti dettagli nascosti e restauro in video.»',
    bio: 'Seleziona una collezione per scendere subito nel catalogo e-commerce completo e ispezionare ogni pezzo.'
  }
];

export function ImmersiveDoorHero({ lang, onSelectCategory, onOpenContact }: Props) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [chapter, setChapter] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const max = Math.max(1, el.offsetHeight - window.innerHeight);
      const p = Math.max(0, Math.min(1, -rect.top / max));
      setProgress(p);
      if (p > 0.68) setChapter(2);
      else if (p > 0.48) setChapter(1);
      else if (p > 0.28) setChapter(0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const doorOpen = Math.min(1, Math.max(0, progress / 0.42));
  const facadeOpacity = Math.max(0, 1 - Math.max(0, (progress - 0.34) / 0.16));
  const uiOpacity = Math.max(0, 1 - progress / 0.22);

  const openDoor = () => {
    const el = sectionRef.current;
    if (!el) return;
    window.scrollTo({ top: el.offsetTop + el.offsetHeight * 0.56, behavior: 'smooth' });
  };

  const cur = CHAPTERS[chapter];

  return (
    <section className="door-hero-section" ref={sectionRef} id="la-soglia" aria-label="Ingresso bottega D’Ercole">
      <div className="door-hero-sticky">
        {/* Laboratorio + Jonathan storytelling visible through ALL 3 chapters */}
        <div className="lab-behind">
          {CHAPTERS.map((ch, idx) => (
            <img
              key={ch.bg}
              className="lab-bg"
              src={ch.bg}
              alt={ch.title}
              style={{ opacity: chapter === idx ? 1 : 0, transition: 'opacity .8s ease' }}
            />
          ))}
          <div className="lab-veil" />
          <div className="lab-welcome">
            <img className="lab-jon" src={cur.pose} alt="Jonathan D’Ercole maestro restauratore" />
            <div className="lab-copy">
              <div className="eyebrow">{cur.eyebrow}</div>
              <h2><em>{cur.title}</em></h2>
              <p style={{ fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: '20px', color: 'var(--cream)' }}>
                {cur.quote}
              </p>
              <p>{cur.bio}</p>
              <div className="chapter-pills">
                {['I · Laboratorio', 'II · Storia', 'III · Sale'].map((lbl, idx) => (
                  <button
                    key={lbl}
                    type="button"
                    className={`chapter-pill ${chapter === idx ? 'active' : ''}`}
                    onClick={() => setChapter(idx)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '14px' }}>
                {(['quadri', 'mobili', 'statue', 'oggetti'] as CategoryId[]).map(cat => (
                  <button
                    key={cat}
                    type="button"
                    className="btn-outline"
                    onClick={() => onSelectCategory(cat)}
                  >
                    {cat.toUpperCase()} →
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Seamless Pietra Leccese Continuation Facade + 3D Opening Doors */}
        <div className="door-facade" style={{ opacity: facadeOpacity, pointerEvents: facadeOpacity > 0.3 ? 'auto' : 'none' }}>
          <div className="wall-plaque l" aria-label="Bottega e orari">
            <div className="plaque-box">
              <h4>Bottega &amp; Orari</h4>
              <ul>
                <li><strong>Via di Leuca, 57</strong></li>
                <li>73100 Lecce (LE) — Italia</li>
                <li>Lun–Sab: 09:30–13:00 / 16:30–20:00</li>
              </ul>
            </div>
            <div className="plaque-box">
              <h4>Le 4 Sale</h4>
              <ul>
                {(['quadri', 'mobili', 'statue', 'oggetti'] as CategoryId[]).map(c => (
                  <li key={c}><button type="button" onClick={() => onSelectCategory(c)}>→ {c.toUpperCase()}</button></li>
                ))}
              </ul>
            </div>
          </div>

          <div className="wall-plaque r" aria-label="Contatti e partita iva">
            <div className="plaque-box">
              <h4>Contatti Diretti</h4>
              <ul>
                <li>Tel/WA: +39 0832 000 000</li>
                <li>info@dercoleantichita.it</li>
                <li><button type="button" style={{ color: 'var(--gold-bright)', textDecoration: 'underline' }} onClick={onOpenContact}>Valutazione Gratuita</button></li>
              </ul>
            </div>
            <div className="plaque-box">
              <h4>Dati &amp; Info</h4>
              <ul>
                <li><strong>P.IVA: IT 00000000000</strong></li>
                <li>Privacy · Cookie Policy</li>
                <li>Spedizioni assicurate UE</li>
              </ul>
            </div>
          </div>

          <div className="door-arch-box">
            <img className="muro-wing l" src="/assets/muro-sx.jpg" alt="" aria-hidden="true" />
            <img className="muro-wing r" src="/assets/muro-dx.jpg" alt="" aria-hidden="true" />
            <div className="door-cavity">
              <div className="d-leaf l" style={{ transform: `rotateY(${-doorOpen * 102}deg)` }}>
                <img src="/assets/portone-anta-sx.png" alt="Anta sinistra portone antico" />
              </div>
              <div className="d-leaf r" style={{ transform: `rotateY(${doorOpen * 102}deg)` }}>
                <img src="/assets/portone-anta-dx.png" alt="Anta destra portone antico" />
              </div>
            </div>
            <img className="door-stone" src="/assets/portone-cornice.png" alt="Portale barocco in pietra leccese" />
          </div>

          <div className="door-center-ui" style={{ opacity: uiOpacity }}>
            <div className="door-feather-scrim">
              <h1>D’ERCOLE</h1>
              <p>{translate(lang.code, 'heroTag')}</p>
              <button type="button" className="btn-gold" style={{ marginTop: '18px' }} onClick={openDoor}>
                {translate(lang.code, 'enterBtn')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
