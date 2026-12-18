import React from 'react';
import DivyalinkHud from './DivyalinkHud.jsx';

export default function ProductModal({ product, onClose, onView3D, onRequestQuote }) {
  if (!product) return null;

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close">
          ✕
        </button>

        {product.slug === 'gcs' ? (
          <div style={{ height: 280, marginBottom: 18 }}>
            <DivyalinkHud />
          </div>
        ) : product.gallery?.length > 0 ? (
          <div className="modal-gallery">
            {product.gallery.map((img) => (
              <img key={img} src={img} alt={product.name} />
            ))}
          </div>
        ) : null}

        <div className="mono" style={{ fontSize: 11, color: 'var(--cyan)', marginBottom: 6 }}>
          {product.sub} · {product.num}
        </div>
        <h3 style={{ fontSize: 30, fontWeight: 900, marginBottom: 10 }}>{product.name}</h3>
        <p style={{ color: 'var(--muted)', lineHeight: 1.75, fontSize: 14.5 }}>{product.description}</p>

        <div className="modal-specs">
          {product.specs.map((s) => (
            <div key={s.label}>
              <span className="mono">{s.label.toUpperCase()}</span>
              <b>{s.value}</b>
            </div>
          ))}
        </div>

        {product.pricing?.length > 0 && (
          <div style={{ marginBottom: 20 }}>
            <div className="mono" style={{ fontSize: 10.5, color: 'var(--muted)', marginBottom: 8 }}>
              TENTATIVE PRICING (INR)
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {product.pricing.map((pr) => (
                <div
                  key={pr.tier}
                  style={{
                    padding: '10px 14px',
                    borderRadius: 12,
                    border: '1px solid var(--line)',
                    background: 'var(--bg)',
                    fontSize: 13,
                  }}
                >
                  <span style={{ color: 'var(--muted)', marginRight: 8 }}>{pr.tier}:</span>
                  <b>₹{pr.priceInr.toLocaleString('en-IN')}</b>
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-orange"
            onClick={() => {
              onClose();
              onView3D(product.slug);
            }}
          >
            OPEN IN 3D STUDIO ↓
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              onClose();
              onRequestQuote(product.slug);
            }}
          >
            REQUEST QUOTE →
          </button>
        </div>
      </div>
    </div>
  );
}
