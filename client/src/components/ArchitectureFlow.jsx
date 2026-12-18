import React, { useState } from 'react';

const NODES = [
  {
    id: 'radio',
    step: '01',
    role: 'THE LINK',
    title: 'ELRS LoRa Radio',
    ours: 'INBUILT ELRS RECEIVER',
    desc: 'Long-range telemetry & RC link built straight into the flight stack — zero external receiver wiring.',
    slug: 'fc',
  },
  {
    id: 'fc',
    step: '02',
    role: 'THE BRAIN',
    title: 'Flight Controller',
    ours: 'KIEPILOT VX-2 · H743',
    desc: '480 MHz STM32H743 + dual-fusion IMUs read every tilt and compute motor commands 1,000+ times per second.',
    slug: 'fc',
  },
  {
    id: 'esc',
    step: '03',
    role: 'THE MUSCLE',
    title: '4-in-1 ESC',
    ours: 'VXCORE 60A–120A',
    desc: 'Converts 3–8S LiPo battery power into high-frequency DShot600 phase drive with MLCC ripple suppression.',
    slug: 'esc',
  },
  {
    id: 'motor',
    step: '04',
    role: 'PROPULSION',
    title: 'BLDC Motors',
    ours: 'THUNDER-3115 · 3.8 KG',
    desc: '12N14P CNC-machined outrunners delivering crisp throttle response and sustained heavy-lift thrust.',
    slug: 'motor',
  },
  {
    id: 'gcs',
    step: '05',
    role: 'COMMAND',
    title: 'Swarm GCS',
    ours: 'DIVYALINK + NAVSUMS RTK',
    desc: 'Coordinates multi-UAV missions with 1 cm RTK precision, live HUD, and 281 Hz telemetry.',
    slug: 'gcs',
  },
];

export default function ArchitectureFlow({ onJumpToProduct }) {
  const [activeId, setActiveId] = useState('fc');
  const activeNode = NODES.find((n) => n.id === activeId) || NODES[1];

  return (
    <section className="arch-section">
      <div className="wrap">
        <div className="sec-head" style={{ marginBottom: 32 }}>
          <div className="sec-tag mono">SYSTEM ARCHITECTURE · INTERACTIVE</div>
          <h2>
            One unified stack, <span className="grad">from stick to sky.</span>
          </h2>
          <p>Click any stage in the UAV signal chain to inspect how Vayunotics hardware works together.</p>
        </div>

        <div className="arch-track">
          <div className="arch-line" aria-hidden="true">
            <span className="arch-pulse" />
          </div>
          {NODES.map((n) => (
            <button
              key={n.id}
              type="button"
              className={`arch-node ${activeId === n.id ? 'active' : ''}`}
              onClick={() => setActiveId(n.id)}
            >
              <span className="arch-step mono">{n.step}</span>
              <span className="arch-role mono">{n.role}</span>
              <b>{n.title}</b>
              <small className="mono">{n.ours}</small>
            </button>
          ))}
        </div>

        <div className="arch-detail" key={activeNode.id}>
          <div>
            <div className="mono" style={{ fontSize: 11, color: 'var(--cyan)', letterSpacing: '.14em' }}>
              {activeNode.step} · {activeNode.role} · {activeNode.ours}
            </div>
            <h3 style={{ fontSize: 22, fontWeight: 900, margin: '4px 0 6px' }}>{activeNode.title}</h3>
            <p style={{ color: 'var(--muted)', fontSize: 14.5, lineHeight: 1.65 }}>{activeNode.desc}</p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onJumpToProduct(activeNode.slug)}
          >
            INSPECT IN 3D STUDIO →
          </button>
        </div>
      </div>
    </section>
  );
}
