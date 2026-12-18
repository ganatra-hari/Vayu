import React, { useMemo, useState } from 'react';
import DivyalinkHud from './DivyalinkHud.jsx';

export default function ProductGrid({ products, onOpenModal }) {
  const [filter, setFilter] = useState('ALL');

  const badges = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.badge).filter(Boolean)));
    return ['ALL', ...unique];
  }, [products]);

  const visible = filter === 'ALL' ? products : products.filter((p) => p.badge === filter);
  return (
    <section id="products">
      <div className="wrap">
        <div className="sec-head">
          <div className="sec-tag mono">INDIGENOUS HARDWARE &amp; SOFTWARE</div>
          <h2>
            Real Vayunotics products, <span className="grad">built for flight.</span>
          </h2>
          <p>
            Served live from MongoDB Atlas. Click any system to inspect full technical specifications, MOQ pricing, and
            real CAD 3D models.
          </p>
        </div>

        <div className="prod-filters mono">
          {badges.map((b) => (
            <button
              key={b}
              type="button"
              className={`sw-pill ${filter === b ? 'on' : ''}`}
              onClick={() => setFilter(b)}
            >
              {b}
            </button>
          ))}
        </div>

        <div className="prod-grid">
          {visible.map((p) => (
            <article key={p.slug} className="prod-card" onClick={() => onOpenModal(p)}>
              <div className="prod-top">
                <span className="prod-badge mono">{p.badge}</span>
                <span className="prod-num mono">{p.num}</span>
              </div>

              {p.slug === 'gcs' ? (
                <div style={{ aspectRatio: '16/10', marginBottom: 16 }}>
                  <DivyalinkHud compact />
                </div>
              ) : p.imageUrl ? (
                <img className="prod-photo" src={p.imageUrl} alt={p.name} loading="lazy" />
              ) : (
                <div
                  className="prod-photo mono"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--cyan)', fontWeight: 800, fontSize: 13 }}
                >
                  {p.sub}
                </div>
              )}

              <h3>{p.name}</h3>
              <div className="prod-sub mono">{p.sub}</div>
              <p>{p.description}</p>

              <ul className="prod-specs">
                {p.specs.slice(0, 3).map((s) => (
                  <li key={s.label}>
                    <span>{s.label}</span>
                    <span>{s.value}</span>
                  </li>
                ))}
              </ul>

              <span className="prod-link mono">EXPLORE SPECS &amp; 3D →</span>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
