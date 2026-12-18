import React, { useEffect, useState } from 'react';
import DivyalinkHud from './DivyalinkHud.jsx';

export default function HeroSlider({ products, onOpenModal, onSelect3D }) {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!products.length || paused) return undefined;
    const id = setInterval(() => {
      setIdx((prev) => (prev + 1) % products.length);
    }, 2600);
    return () => clearInterval(id);
  }, [products.length, paused]);

  const active = products[idx % Math.max(1, products.length)];
  if (!active) {
    return (
      <div className="hero-showcase">
        <img src="/images/kiepilot-stack.jpg" alt="Vayunotics KiePilot Flight Controller" />
        <div className="hero-showcase-bar mono">
          <span>KIEPILOT · REAL HARDWARE</span>
          <b>PX4 · ARDUPILOT · NUTTX</b>
        </div>
      </div>
    );
  }

  return (
    <div
      className="hero-showcase hero-slider"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className={`hero-slide-media ${active.slug === 'esc' ? 'light-studio' : 'full-bleed'}`} key={active.slug}>
        {active.slug === 'gcs' ? (
          <div style={{ height: 310, padding: 14, background: '#0b1224' }}>
            <DivyalinkHud compact />
          </div>
        ) : active.imageUrl ? (
          <img src={active.imageUrl} alt={active.name} />
        ) : (
          <div className="hero-slide-placeholder mono">
            <span>{active.num}</span>
            <b>{active.name}</b>
            <small>{active.sub}</small>
          </div>
        )}
        <span className="hero-slide-badge mono">
          {active.num} · {active.badge}
        </span>
      </div>

      <div className="hero-slide-info">
        <div className="hero-slide-head">
          <div>
            <div className="mono" style={{ fontSize: 10.5, color: 'var(--cyan)', letterSpacing: '.14em' }}>
              {active.sub}
            </div>
            <h3 style={{ fontSize: 20, fontWeight: 900, marginTop: 2 }}>{active.name}</h3>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="slider-arrow"
              aria-label="Previous product"
              onClick={() => setIdx((prev) => (prev - 1 + products.length) % products.length)}
            >
              ‹
            </button>
            <button
              type="button"
              className="slider-arrow"
              aria-label="Next product"
              onClick={() => setIdx((prev) => (prev + 1) % products.length)}
            >
              ›
            </button>
          </div>
        </div>

        <div className="hero-slide-specs mono">
          {active.specs?.slice(0, 2).map((s) => (
            <div key={s.label}>
              <span>{s.label}</span>
              <b>{s.value}</b>
            </div>
          ))}
        </div>

        <div className="hero-showcase-bar mono" style={{ padding: '12px 0 0', borderTop: '1px solid var(--line)', marginTop: 10 }}>
          <div className="slider-dots">
            {products.map((p, i) => (
              <button
                key={p.slug}
                type="button"
                className={`slider-dot ${i === idx ? 'active' : ''}`}
                aria-label={`Show ${p.name}`}
                onClick={() => setIdx(i)}
              />
            ))}
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              className="slider-action"
              onClick={() => onSelect3D(active.slug)}
            >
              3D VIEW
            </button>
            <button
              type="button"
              className="slider-action primary"
              onClick={() => onOpenModal(active)}
            >
              SPECS →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
