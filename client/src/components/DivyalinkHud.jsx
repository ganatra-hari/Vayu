import React, { useEffect, useState } from 'react';

const DOCK_ITEMS = [
  { id: 'quick', label: 'Quick', icon: '⚡', locked: false },
  { id: 'actions', label: 'Actions', icon: '⚙', locked: false },
  { id: 'messages', label: 'Messages', icon: '💬', locked: false },
  { id: 'flightplan', label: 'FlightPlan', icon: '✈', locked: true },
  { id: 'preflight', label: 'Pre Flight', icon: '🛡', locked: false },
  { id: 'setup', label: 'Setup', icon: '🔧', locked: true },
  { id: 'swarm', label: 'Swarm', icon: '⬡', locked: true },
  { id: 'jetson', label: 'Jetson', icon: '🖥', locked: true },
  { id: 'simulator', label: 'Simulator', icon: '🎮', locked: true },
];

const FLIGHT_MODES = ['STABILIZE', 'ALT_HOLD', 'LOITER', 'GUIDED', 'AUTO', 'RTL', 'LAND'];

const PREFLIGHT_CHECKS = [
  { id: 'imu', name: 'Dual IMU (ICM42688P + BMI270)', detail: 'Accel/Gyro variance < 0.02' },
  { id: 'baro', name: 'Barometer (DPS310)', detail: 'Static pressure stable (1013.2 hPa)' },
  { id: 'mag', name: 'Magnetometer (HMC5883L)', detail: 'Compass offsets calibrated' },
  { id: 'gps', name: 'RTK / NavIC GNSS Fix', detail: '18 sats · HDOP 0.6 · 3D RTK' },
  { id: 'batt', name: 'Power Brick (6S LiPo)', detail: 'Voltage > 21.0V · Ripple OK' },
  { id: 'rc', name: 'Inbuilt ELRS LoRa Link', detail: '281 Hz packet rate · RSSI -42 dBm' },
];

export default function DivyalinkHud({ compact = false }) {
  const [connected, setConnected] = useState(false);
  const [armed, setArmed] = useState(false);
  const [mode, setMode] = useState('STABILIZE');
  const [targetMode, setTargetMode] = useState('GUIDED');
  const [takeoffAlt, setTakeoffAlt] = useState(30);
  const [activeTab, setActiveTab] = useState('quick');
  const [portType, setPortType] = useState('DUMMY FC (SIM)');
  const [pfRevealed, setPfRevealed] = useState(0);
  const [pfRunning, setPfRunning] = useState(false);
  const [telem, setTelem] = useState({
    alt: 0,
    vspd: 0,
    speed: 0,
    battPct: 0,
    battV: 0,
    roll: 0,
    pitch: 0,
    hdg: 340,
    lat: 23.0225,
    lng: 72.5714,
    sats: 0,
    throttle: 0,
  });
  const [logs, setLogs] = useState([
    { t: '18:00:01', tag: 'INFO ', text: 'DivyaLink GCS Demo ready. Select DUMMY FC (SIM) and click CONNECT.' },
  ]);

  const addLog = (tag, text) => {
    const t = new Date().toTimeString().slice(0, 8);
    setLogs((prev) => [{ t, tag, text }, ...prev].slice(0, 20));
  };

  useEffect(() => {
    if (!connected || compact) return undefined;
    const id = setInterval(() => {
      setTelem((prev) => {
        const targetAlt = armed ? (mode === 'LAND' ? 0 : Number(takeoffAlt) || 30) : 0;
        const targetSpd = armed && mode !== 'LOITER' && mode !== 'LAND' ? 14.2 : armed ? 1.4 : 0;
        const nextAlt = prev.alt + (targetAlt - prev.alt) * 0.18 + (armed ? (Math.random() - 0.5) * 0.35 : 0);
        const vspd = (nextAlt - prev.alt) * 2.5;
        const nextSpd = Math.max(0, prev.speed + (targetSpd - prev.speed) * 0.2 + (armed ? (Math.random() - 0.5) * 0.3 : 0));
        return {
          alt: Number(Math.max(0, nextAlt).toFixed(1)),
          vspd: Number(vspd.toFixed(1)),
          speed: Number(nextSpd.toFixed(1)),
          battPct: armed ? 86 : 94,
          battV: Number((armed ? 22.4 : 23.1).toFixed(1)),
          roll: Number((armed ? Math.sin(Date.now() / 600) * 5.2 : -0.4).toFixed(1)),
          pitch: Number((armed ? Math.cos(Date.now() / 700) * 2.4 : 0.3).toFixed(1)),
          hdg: armed ? Math.round((prev.hdg + 2) % 360) : 340,
          lat: Number((23.0225 + (armed ? Math.sin(Date.now() / 2200) * 0.0012 : 0)).toFixed(5)),
          lng: Number((72.5714 + (armed ? Math.cos(Date.now() / 2200) * 0.0012 : 0)).toFixed(5)),
          sats: 18,
          throttle: armed ? 58 : 0,
        };
      });
    }, 350);
    return () => clearInterval(id);
  }, [connected, armed, mode, takeoffAlt, compact]);

  const runPreflightSequence = () => {
    if (pfRunning) return;
    setPfRunning(true);
    setPfRevealed(0);
    addLog('NOTE ', 'MAV_CMD_RUN_PREARM_CHECKS (401) started...');
    let count = 0;
    const timer = setInterval(() => {
      count += 1;
      setPfRevealed(count);
      if (count >= PREFLIGHT_CHECKS.length) {
        clearInterval(timer);
        setPfRunning(false);
        addLog('INFO ', 'Pre-Flight Checks: READY (6/6 PASS)');
      }
    }, 260);
  };

  const handleToggleConnect = () => {
    if (connected) {
      setConnected(false);
      setArmed(false);
      setMode('STABILIZE');
      setPfRevealed(0);
      setTelem((p) => ({ ...p, alt: 0, vspd: 0, speed: 0, battPct: 0, battV: 0, sats: 0, throttle: 0 }));
      addLog('WARN ', 'Dummy FC link closed.');
    } else {
      setConnected(true);
      setTelem((p) => ({ ...p, battPct: 94, battV: 23.1, sats: 18, hdg: 340 }));
      addLog('INFO ', `Heartbeat received from ${portType} · KiePilot VX-2`);
      addLog('NOTE ', 'ArduCopter / PX4 MAVLink v2 stream active @ 281Hz');
      runPreflightSequence();
    }
  };

  const handleSetFlightMode = () => {
    if (!connected) {
      addLog('WARN ', 'No vehicle link — connect Dummy FC first.');
      return;
    }
    setMode(targetMode);
    addLog('INFO ', `Flight mode changed to ${targetMode}`);
  };

  const handleArmClick = () => {
    if (!connected) return;
    setArmed((a) => {
      const next = !a;
      addLog(next ? 'INFO ' : 'WARN ', next ? 'MAV_CMD_COMPONENT_ARM_DISARM: ARMED' : 'System DISARMED');
      return next;
    });
  };

  const handleTakeoff = () => {
    if (!connected) return;
    if (!armed) setArmed(true);
    setMode('GUIDED');
    addLog('INFO ', `Precision Takeoff commanded -> ${takeoffAlt} m AGL`);
  };

  const handleQuickAction = (nextMode, msg) => {
    if (!connected) return;
    if (!armed) setArmed(true);
    setMode(nextMode);
    addLog('INFO ', msg);
  };

  if (compact) {
    return (
      <div className="gcs-hud" style={{ borderRadius: 14, overflow: 'hidden', border: '1px solid rgba(29,95,210,.35)' }}>
        <div className="gcs-top">
          <span style={{ color: '#00f2ff', fontWeight: 800 }}>DIVYALINK · GCS DEMO</span>
          <span style={{ color: '#3fb950' }}>281Hz</span>
        </div>
        <div className="gcs-body" style={{ gridTemplateColumns: '130px 1fr' }}>
          <div className="gcs-side">
            <div className="gcs-att" style={{ height: 58, fontSize: 9 }}>PITCH -0.4° · ROLL 0.3°</div>
            <div className="gcs-kv">
              <div><span>ALT</span><b>30.0 m</b></div>
              <div><span>SPD</span><b>14.2 m/s</b></div>
            </div>
          </div>
          <div className="gcs-map">
            <div style={{ fontSize: 9.5, color: '#94a3b8' }}>INTERACTIVE DIVYALINK DEMO</div>
            <svg viewBox="0 0 300 120" fill="none" style={{ width: '100%', height: '100%' }}>
              <path d="M20 95 Q95 65 160 72 T275 24" stroke="#00f2ff" strokeWidth="2.5" strokeDasharray="6 5" />
              <circle cx="275" cy="24" r="6" fill="#f97316" />
            </svg>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="gcs-demo">
      {/* Top Bar */}
      <div className="gcs-demo-top mono">
        <div className="gcs-brand">
          <b style={{ color: '#fff', letterSpacing: '.12em' }}>DIVYALINK</b>
          <span className={`gcs-pill ${connected ? 'ok' : ''}`}>{connected ? 'FC LINKED' : 'NO LINK'}</span>
          <span className={`gcs-pill ${connected ? 'ok' : ''}`}>{connected ? `RTK ${telem.sats} SAT` : 'NO GPS'}</span>
          <span className={`gcs-pill ${connected ? 'ok' : 'warn'}`}>{connected ? 'ELRS 281Hz' : 'NO RC'}</span>
        </div>

        <div className="gcs-conn">
          <select value={portType} onChange={(e) => setPortType(e.target.value)} aria-label="Link type">
            <option>DUMMY FC (SIM)</option>
            <option>SERIAL · COM4</option>
            <option>UDP · 14550</option>
          </select>
          <span className={`gcs-dot ${connected ? 'on' : ''}`} />
          <button
            type="button"
            className={`gcs-connect-btn ${connected ? 'disconnect' : ''}`}
            onClick={handleToggleConnect}
          >
            {connected ? 'DISCONNECT' : 'CONNECT'}
          </button>
        </div>
      </div>

      {/* Map + Floating Telemetry + Active DivyaLink Panel */}
      <div className="gcs-demo-stage">
        <svg className="gcs-demo-map" viewBox="0 0 800 400" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id="satBg" cx="55%" cy="45%" r="70%">
              <stop offset="0%" stopColor="#1e3a2f" />
              <stop offset="55%" stopColor="#162836" />
              <stop offset="100%" stopColor="#0b1324" />
            </radialGradient>
          </defs>
          <rect width="800" height="400" fill="url(#satBg)" />
          <path d="M0 110 Q220 90 420 150 T800 120" stroke="rgba(0,242,255,0.12)" strokeWidth="1.5" fill="none" />
          <path d="M0 240 Q260 210 500 260 T800 220" stroke="rgba(0,242,255,0.1)" strokeWidth="1.5" fill="none" />
          <path d="M180 0 V400 M400 0 V400 M620 0 V400" stroke="rgba(148,163,184,0.08)" strokeWidth="1" />
          {connected && (
            <>
              <path d="M360 250 Q450 165 555 180 T660 115" stroke="#00f2ff" strokeWidth="2.5" strokeDasharray="7 5" fill="none" />
              <circle cx="360" cy="250" r="6" fill="#3fb950" />
              <circle cx={armed ? 580 : 360} cy={armed ? 168 : 250} r="9" fill="#f97316" />
            </>
          )}
        </svg>

        {/* Top-right floating telemetry cards */}
        <div className="gcs-float-cards mono">
          <div className="gcs-float-card">
            <span>BATTERY</span>
            <b style={{ color: connected ? '#3fb950' : '#f85149' }}>
              {connected ? `${telem.battPct}% · ${telem.battV}V` : '0% · 0.0V'}
            </b>
          </div>
          <div className="gcs-float-card">
            <span>GROUND SPEED</span>
            <b style={{ color: '#00f2ff' }}>{connected ? `${telem.speed} m/s` : '0.0 m/s'}</b>
          </div>
          <div className="gcs-float-card">
            <span>ALTITUDE (AGL)</span>
            <b style={{ color: '#f0b429' }}>{connected ? `${telem.alt} m` : '0.0 m'}</b>
          </div>
        </div>

        {/* Left Interactive DivyaLink Drawer (Quick / Actions / Messages / Pre Flight) */}
        <div className="gcs-demo-panel mono">
          {activeTab === 'quick' && (
            <>
              <div className="gcs-horizon">
                <div
                  className="gcs-horizon-pitch"
                  style={{ transform: `rotate(${telem.roll}deg) translateY(${telem.pitch * 2}px)` }}
                />
                <div className="gcs-horizon-hud">
                  <span>{connected ? mode : 'DISCONNECTED'}</span>
                  <b>HDG {telem.hdg}°</b>
                </div>
              </div>
              <div className="gcs-mode-row">
                <select value={targetMode} onChange={(e) => setTargetMode(e.target.value)} aria-label="Flight mode">
                  {FLIGHT_MODES.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
                <button type="button" onClick={handleSetFlightMode} disabled={!connected}>SET</button>
              </div>
              <div className="gcs-quick-grid">
                <div><span>ALTITUDE</span><b>{telem.alt} m</b></div>
                <div><span>GND SPD</span><b>{telem.speed} m/s</b></div>
                <div><span>VERT SPD</span><b>{telem.vspd} m/s</b></div>
                <div><span>THROTTLE</span><b>{telem.throttle}%</b></div>
                <div><span>ROLL / PITCH</span><b>{telem.roll}° / {telem.pitch}°</b></div>
                <div><span>STATUS</span><b style={{ color: armed ? '#f85149' : '#3fb950' }}>{armed ? 'ARMED' : 'SAFE'}</b></div>
              </div>
            </>
          )}

          {activeTab === 'actions' && (
            <>
              <div className="gcs-panel-title">MISSION CONTROL</div>
              {!connected && (
                <div className="gcs-warn-box">No vehicle link — connect Dummy FC to enable actions</div>
              )}
              <button
                type="button"
                disabled={!connected}
                className={`gcs-arm-btn ${armed ? 'armed' : ''}`}
                onClick={handleArmClick}
              >
                {armed ? 'DISARM SYSTEM' : 'ARM SYSTEM'}
              </button>
              <div className="gcs-takeoff-row">
                <span>Precision Takeoff</span>
                <div className="gcs-takeoff-ctrl">
                  <input
                    type="number"
                    min="1"
                    max="200"
                    value={takeoffAlt}
                    onChange={(e) => setTakeoffAlt(e.target.value)}
                    aria-label="Takeoff altitude"
                  />
                  <span>m</span>
                  <button type="button" disabled={!connected} onClick={handleTakeoff}>TAKEOFF</button>
                </div>
              </div>
              <div className="gcs-action-btns">
                <button type="button" disabled={!connected} onClick={() => handleQuickAction('LOITER', 'Mode -> LOITER')}>LOITER</button>
                <button type="button" disabled={!connected} onClick={() => handleQuickAction('GUIDED', 'Mode -> GUIDED')}>GUIDED</button>
                <button type="button" disabled={!connected} onClick={() => handleQuickAction('RTL', 'Returning to Launch (RTL)')}>RTL</button>
                <button type="button" disabled={!connected} onClick={() => handleQuickAction('LAND', 'Landing sequence initiated')}>LAND</button>
              </div>
            </>
          )}

          {activeTab === 'messages' && (
            <>
              <div className="gcs-panel-title">SYSTEM TERMINAL ({logs.length})</div>
              <div className="gcs-msg-list">
                {logs.map((l, i) => {
                  const color = l.tag.includes('WARN') ? '#f0b429' : l.tag.includes('ERR') ? '#f85149' : '#3fb950';
                  return (
                    <div key={i} className="gcs-msg-row">
                      <span style={{ color }}>[{l.t} {l.tag.trim()}]</span> {l.text}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {activeTab === 'preflight' && (
            <>
              <div className="gcs-pf-head">
                <div className="gcs-panel-title" style={{ marginBottom: 0 }}>PRE-FLIGHT CHECKS</div>
                <button type="button" className="gcs-pf-rerun" onClick={runPreflightSequence} disabled={!connected || pfRunning}>
                  {pfRunning ? `RUNNING ${pfRevealed}/${PREFLIGHT_CHECKS.length}` : 'RE-RUN'}
                </button>
              </div>
              <div className="gcs-pf-list">
                {PREFLIGHT_CHECKS.map((chk, idx) => {
                  const passed = connected && idx < pfRevealed;
                  return (
                    <div key={chk.id}>
                      <div>
                        <b>{chk.name}</b>
                        <small>{chk.detail}</small>
                      </div>
                      <span style={{ color: passed ? '#3fb950' : '#94a3b8', fontWeight: 800 }}>
                        {passed ? 'PASS' : 'WAIT'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Bottom-left LAT/LNG */}
        <div className="gcs-latlng mono">
          <div>LAT: {connected ? telem.lat : '—'}</div>
          <div>LNG: {connected ? telem.lng : '—'}</div>
        </div>

        {/* Bottom-center Dock */}
        <div className="gcs-demo-dock mono">
          {DOCK_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`gcs-dock-btn ${!item.locked && activeTab === item.id ? 'active' : ''} ${item.locked ? 'locked' : ''}`}
              onClick={() => {
                if (!item.locked) setActiveTab(item.id);
              }}
            >
              <span className="gcs-dock-icon">{item.icon}</span>
              <span>{item.label}</span>
              {item.locked && (
                <span className="gcs-locked-tip">
                  This is not accessible — you need full version
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
