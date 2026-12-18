import React, { useEffect, useMemo, useRef, useState } from 'react';

const COUNTRIES = [
  { name: 'India', iso: 'IN', dial: '+91' },
  { name: 'United States', iso: 'US', dial: '+1' },
  { name: 'United Kingdom', iso: 'GB', dial: '+44' },
  { name: 'United Arab Emirates', iso: 'AE', dial: '+971' },
  { name: 'Singapore', iso: 'SG', dial: '+65' },
  { name: 'Australia', iso: 'AU', dial: '+61' },
  { name: 'Canada', iso: 'CA', dial: '+1' },
  { name: 'Germany', iso: 'DE', dial: '+49' },
  { name: 'France', iso: 'FR', dial: '+33' },
  { name: 'Japan', iso: 'JP', dial: '+81' },
  { name: 'South Korea', iso: 'KR', dial: '+82' },
  { name: 'Israel', iso: 'IL', dial: '+972' },
  { name: 'Saudi Arabia', iso: 'SA', dial: '+966' },
  { name: 'Qatar', iso: 'QA', dial: '+974' },
  { name: 'Oman', iso: 'OM', dial: '+968' },
  { name: 'Nepal', iso: 'NP', dial: '+977' },
  { name: 'Sri Lanka', iso: 'LK', dial: '+94' },
  { name: 'Bangladesh', iso: 'BD', dial: '+880' },
  { name: 'Malaysia', iso: 'MY', dial: '+60' },
  { name: 'Indonesia', iso: 'ID', dial: '+62' },
  { name: 'Thailand', iso: 'TH', dial: '+66' },
  { name: 'Vietnam', iso: 'VN', dial: '+84' },
  { name: 'Philippines', iso: 'PH', dial: '+63' },
  { name: 'Italy', iso: 'IT', dial: '+39' },
  { name: 'Spain', iso: 'ES', dial: '+34' },
  { name: 'Netherlands', iso: 'NL', dial: '+31' },
  { name: 'Switzerland', iso: 'CH', dial: '+41' },
  { name: 'Sweden', iso: 'SE', dial: '+46' },
  { name: 'Norway', iso: 'NO', dial: '+47' },
  { name: 'Poland', iso: 'PL', dial: '+48' },
  { name: 'Brazil', iso: 'BR', dial: '+55' },
  { name: 'Mexico', iso: 'MX', dial: '+52' },
  { name: 'South Africa', iso: 'ZA', dial: '+27' },
  { name: 'Nigeria', iso: 'NG', dial: '+234' },
  { name: 'Kenya', iso: 'KE', dial: '+254' },
  { name: 'New Zealand', iso: 'NZ', dial: '+64' },
];

export default function CountryPhoneInput({ value, onChange, required = false, placeholder = '9876543210' }) {
  const [selected, setSelected] = useState(COUNTRIES[0]); // India (+91) default
  const [localNumber, setLocalNumber] = useState('');
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef(null);

  useEffect(() => {
    if (!value) {
      setLocalNumber('');
      return;
    }
    if (value.startsWith(selected.dial)) {
      setLocalNumber(value.slice(selected.dial.length).trim());
    }
  }, [value, selected.dial]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.iso.toLowerCase().includes(q) ||
        c.dial.includes(q)
    );
  }, [query]);

  const emitChange = (country, digits) => {
    const clean = digits.replace(/[^\d]/g, '');
    setLocalNumber(clean);
    onChange(clean ? `${country.dial}${clean}` : '');
  };

  return (
    <div className="phone-combo" ref={containerRef}>
      <button
        type="button"
        className="phone-country-btn mono"
        onClick={() => {
          setOpen((v) => !v);
          setQuery('');
        }}
        aria-label="Select country code"
      >
        <span>{selected.iso}</span>
        <b>{selected.dial}</b>
        <span style={{ fontSize: 10 }}>▾</span>
      </button>

      <input
        type="tel"
        required={required}
        value={localNumber}
        placeholder={placeholder}
        onChange={(e) => emitChange(selected, e.target.value)}
      />

      {open && (
        <div className="phone-dropdown">
          <input
            type="text"
            autoFocus
            className="phone-search"
            placeholder="Search country or +code..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="phone-options">
            {filtered.length === 0 ? (
              <div className="phone-empty mono">No matching country</div>
            ) : (
              filtered.map((c) => (
                <button
                  key={`${c.iso}-${c.dial}`}
                  type="button"
                  className={`phone-option ${c.iso === selected.iso ? 'active' : ''}`}
                  onClick={() => {
                    setSelected(c);
                    setOpen(false);
                    emitChange(c, localNumber);
                  }}
                >
                  <span>
                    <b className="mono" style={{ marginRight: 8 }}>{c.iso}</b>
                    {c.name}
                  </span>
                  <span className="mono" style={{ color: 'var(--cyan)', fontWeight: 700 }}>{c.dial}</span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
