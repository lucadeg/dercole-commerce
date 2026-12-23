'use client';
import { useRef, useState } from 'react';
import { LangMeta, translate, assetUrl } from '../i18n/languages';

export function BeforeAfterSlider({ lang }: { lang: LangMeta }) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = useState(50);

  const updatePos = (clientX: number) => {
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = Math.max(4, Math.min(96, ((clientX - rect.left) / rect.width) * 100));
    setPos(pct);
  };

  return (
    <div
      ref={wrapRef}
      className="ba-wrap"
      role="slider"
      aria-label={translate(lang.code, "baTitle")}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pos)}
      tabIndex={0}
      onPointerMove={e => { if (e.buttons === 1) updatePos(e.clientX); }}
      onPointerDown={e => updatePos(e.clientX)}
      onKeyDown={e => {
        if (e.key === 'ArrowLeft') setPos(p => Math.max(4, p - 4));
        if (e.key === 'ArrowRight') setPos(p => Math.min(96, p + 4));
      }}
    >
      <img className="before" src={assetUrl("assets/mobili-1.jpg")} alt={translate(lang.code, "before")} />
      <div className="ba-clip" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <img src={assetUrl("assets/mobili-1.jpg")} alt={translate(lang.code, "after")} />
      </div>
      <span className="ba-label l">{translate(lang.code, 'after')}</span>
      <span className="ba-label r">{translate(lang.code, 'before')}</span>
      <div className="ba-handle" style={{ left: `${pos}%` }}>
        <div className="ba-knob">↔</div>
      </div>
    </div>
  );
}

