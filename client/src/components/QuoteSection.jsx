import React, { useEffect, useState } from 'react';
import CountryPhoneInput from './CountryPhoneInput.jsx';

export default function QuoteSection({ products, selectedProductSlug }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    company: '',
    phone: '',
    productSlug: selectedProductSlug || 'fc',
    quantity: 1,
    message: '',
  });
  const [status, setStatus] = useState({ state: 'idle', text: '' });

  useEffect(() => {
    if (selectedProductSlug) {
      setForm((f) => ({ ...f, productSlug: selectedProductSlug }));
    }
  }, [selectedProductSlug]);

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus({ state: 'sending', text: 'Submitting to Vayunotics MongoDB Atlas...' });
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit inquiry');
      setStatus({
        state: 'done',
        text: `Inquiry saved (${data.source}). Reference ID: ${data.inquiry._id}`,
      });
      setForm((f) => ({ ...f, name: '', email: '', company: '', phone: '', message: '' }));
    } catch (err) {
      setStatus({ state: 'error', text: err.message });
    }
  }

  return (
    <section id="contact">
      <div className="wrap quote-grid">
        <div>
          <div className="sec-tag mono">DIRECT ENGINEERING INQUIRY</div>
          <h2 style={{ fontSize: 'clamp(30px,4vw,46px)', fontWeight: 900, lineHeight: 1.08 }}>
            Ready to build with <span style={{ color: 'var(--cyan)' }}>Vayunotics?</span>
          </h2>
          <p style={{ marginTop: 16, color: 'var(--muted)', lineHeight: 1.75, fontSize: 15.5 }}>
            Request unit samples, MOQ 50/100/500 pricing, or custom UAV integration. Inquiries are stored directly in
            MongoDB Atlas via our Express API.
          </p>
          <div style={{ marginTop: 24, display: 'grid', gap: 12, fontSize: 13.5, color: 'var(--muted)' }}>
            <div>
              <span className="mono" style={{ fontSize: 10.5, display: 'block', letterSpacing: '.14em' }}>EMAIL</span>
              <a href="mailto:pavanverma@vayunotics.com" style={{ color: 'var(--cyan)', fontWeight: 700 }}>
                pavanverma@vayunotics.com
              </a>
            </div>
            <div>
              <span className="mono" style={{ fontSize: 10.5, display: 'block', letterSpacing: '.14em' }}>PHONE</span>
              <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', color: 'var(--text)', fontWeight: 700 }}>
                <a href="tel:+919099800386">+91 90998 00386</a>
                <a href="tel:+916353539131">+91 63535 39131</a>
              </div>
            </div>
            <div>
              <span className="mono" style={{ fontSize: 10.5, display: 'block', letterSpacing: '.14em' }}>ENGINEERING HQ</span>
              <b style={{ color: 'var(--text)' }}>Vayunotics Technologies Private Limited</b>
              <div>Ahmedabad, Gujarat, India</div>
            </div>
          </div>
        </div>

        <form className="quote-form" onSubmit={handleSubmit}>
          <div>
            <label className="mono">FULL NAME *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Hari Ganatra"
            />
          </div>
          <div>
            <label className="mono">WORK EMAIL *</label>
            <input
              required
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="engineering@company.com"
            />
          </div>
          <div>
            <label className="mono">COMPANY / LAB</label>
            <input
              value={form.company}
              onChange={(e) => setForm({ ...form, company: e.target.value })}
              placeholder="Organization"
            />
          </div>
          <div>
            <label className="mono">PHONE</label>
            <CountryPhoneInput value={form.phone} onChange={(val) => setForm({ ...form, phone: val })} />
          </div>
          <div>
            <label className="mono">PRODUCT</label>
            <select
              value={form.productSlug}
              onChange={(e) => setForm({ ...form, productSlug: e.target.value })}
            >
              {products.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.num} · {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mono">QUANTITY</label>
            <input
              type="number"
              min="1"
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
            />
          </div>
          <div className="full">
            <label className="mono">MISSION / INTEGRATION NOTES</label>
            <textarea
              rows="3"
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Tell us about your airframe, firmware (PX4/ArduPilot), or MOQ requirements..."
            />
          </div>
          <div className="full" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <button type="submit" className="btn btn-primary" disabled={status.state === 'sending'}>
              {status.state === 'sending' ? 'SENDING...' : 'SUBMIT QUOTE REQUEST →'}
            </button>
            {status.text && (
              <span
                className="mono"
                style={{
                  fontSize: 11,
                  color: status.state === 'error' ? '#dc2626' : '#15803d',
                }}
              >
                {status.text}
              </span>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
