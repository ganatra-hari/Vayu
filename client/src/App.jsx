import React, { useEffect, useState } from 'react';
import HeroSlider from './components/HeroSlider.jsx';
import ArchitectureFlow from './components/ArchitectureFlow.jsx';
import ProductGrid from './components/ProductGrid.jsx';
import Product3DStudio from './components/Product3DStudio.jsx';
import ProductModal from './components/ProductModal.jsx';
import QuoteSection from './components/QuoteSection.jsx';
import AuthModal from './components/AuthModal.jsx';
import DashboardModal from './components/DashboardModal.jsx';

export default function App() {
  const [products, setProducts] = useState([]);
  const [dbSource, setDbSource] = useState('connecting...');
  const [active3D, setActive3D] = useState('fc');
  const [modalProduct, setModalProduct] = useState(null);
  const [quoteSlug, setQuoteSlug] = useState('fc');
  const [authOpen, setAuthOpen] = useState(false);
  const [dashOpen, setDashOpen] = useState(false);
  const [token, setToken] = useState(() => localStorage.getItem('vayunotics_token') || '');
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('vayunotics_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const loadProducts = () => {
    fetch('/api/products')
      .then((r) => r.json())
      .then((data) => {
        if (data.products) setProducts(data.products);
        if (data.source) setDbSource(data.source);
      })
      .catch(() => setDbSource('offline'));
  };

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    if (!token) return;
    fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => {
        if (data.user) {
          setUser(data.user);
          localStorage.setItem('vayunotics_user', JSON.stringify(data.user));
        }
      })
      .catch(() => {
        setToken('');
        setUser(null);
        localStorage.removeItem('vayunotics_token');
        localStorage.removeItem('vayunotics_user');
      });

    const ping = () =>
      fetch('/api/auth/heartbeat', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    ping();
    const timer = setInterval(ping, 30000);
    return () => clearInterval(timer);
  }, [token]);

  const handleAuthSuccess = (newToken, newUser) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem('vayunotics_token', newToken);
    localStorage.setItem('vayunotics_user', JSON.stringify(newUser));
  };

  const handleLogout = () => {
    setToken('');
    setUser(null);
    localStorage.removeItem('vayunotics_token');
    localStorage.removeItem('vayunotics_user');
  };

  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      <nav className="nav">
        <a href="#home" className="logo">
          <img src="/images/vayunotics-logo.png" alt="Vayunotics Logo" />
          <span>VAYUNOTICS</span>
        </a>
        <div className="nav-links mono">
          <a href="#products">PRODUCTS</a>
          <a href="#studio3d">3D CAD STUDIO</a>
          <a href="#contact">QUOTE</a>
        </div>
        <div className="nav-cta" style={{ display: 'flex', gap: 10 }}>
          {user ? (
            <button
              type="button"
              className={user.role === 'admin' ? 'btn btn-orange' : 'btn btn-ghost'}
              onClick={() => setDashOpen(true)}
            >
              {user.role === 'admin' ? 'ADMIN PANEL' : user.name.toUpperCase()}
            </button>
          ) : (
            <button type="button" className="btn btn-ghost" onClick={() => setAuthOpen(true)}>
              SIGN IN / REGISTER
            </button>
          )}
          <button type="button" className="btn btn-primary" onClick={() => scrollTo('studio3d')}>
            3D CAD STUDIO →
          </button>
        </div>
      </nav>

      <header id="home" className="hero">
        <div className="wrap hero-grid">
          <div>
            <div className="sec-tag mono">MADE IN INDIA · AUTOPILOT &amp; PROPULSION</div>
            <h1>
              Indigenous UAV hardware, <span>engineered for precision.</span>
            </h1>
            <p className="hero-lead">
              From the modular KiePilot VX-2 flight controller and VXCore 4-in-1 ESCs to Thunder-3115 motors, Navsums
              RTK GNSS, ThrustLink SCADA rigs, and Divyalink Swarm GCS.
            </p>
            <div className="hero-actions">
              <button type="button" className="btn btn-primary" onClick={() => scrollTo('studio3d')}>
                INSPECT 3D CAD MODELS →
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => scrollTo('products')}>
                BROWSE ALL {products.length || 6} PRODUCTS
              </button>
            </div>
            <div className="hero-meta mono">
              <div>
                <b>480 MHz</b>
                <span>STM32H743 CORE</span>
              </div>
              <div>
                <b>1.0 cm</b>
                <span>NAVSUMS RTK</span>
              </div>
              <div>
                <b>120A</b>
                <span>VXCORE BURST 140A</span>
              </div>
            </div>
          </div>

          <HeroSlider
            products={products}
            onOpenModal={setModalProduct}
            onSelect3D={(slug) => {
              setActive3D(slug);
              scrollTo('studio3d');
            }}
          />
        </div>
      </header>

      <div className="marquee-band mono" aria-hidden="true">
        <div className="marquee-track">
          <span>MADE IN INDIA ✦ INDIGENOUS AUTOPILOT ✦ 480 MHZ STM32H743 ✦ 120A VXCORE ESC ✦ THUNDER-3115 3.8 KG THRUST ✦ DIVYALINK SWARM GCS ✦ NAVSUMS 1CM RTK ✦ THRUSTLINK 50HZ SCADA ✦</span>
          <span>MADE IN INDIA ✦ INDIGENOUS AUTOPILOT ✦ 480 MHZ STM32H743 ✦ 120A VXCORE ESC ✦ THUNDER-3115 3.8 KG THRUST ✦ DIVYALINK SWARM GCS ✦ NAVSUMS 1CM RTK ✦ THRUSTLINK 50HZ SCADA ✦</span>
        </div>
      </div>

      <ArchitectureFlow
        onJumpToProduct={(slug) => {
          setActive3D(slug);
          scrollTo('studio3d');
        }}
      />

      <ProductGrid products={products} onOpenModal={setModalProduct} />

      <Product3DStudio products={products} activeSlug={active3D} onSelectSlug={setActive3D} />

      <div className="stats">
        <div className="stats-grid">
          <div className="stat">
            <b>{products.length || 6}</b>
            <span className="mono">INDIGENOUS SYSTEMS</span>
          </div>
          <div className="stat">
            <b>100%</b>
            <span className="mono">MADE IN INDIA</span>
          </div>
          <div className="stat">
            <b>1507</b>
            <span className="mono">RTK TRACKING CHANNELS</span>
          </div>
          <div className="stat">
            <b>3.8 Kg</b>
            <span className="mono">THUNDER-3115 THRUST</span>
          </div>
        </div>
      </div>

      <QuoteSection products={products} selectedProductSlug={quoteSlug} />

      <footer>
        <div className="foot-bottom mono">
          <span>© 2026 VAYUNOTICS TECHNOLOGIES PVT. LTD. · NAUTICAL MILES AHEAD</span>
          <span>API &amp; DB: {dbSource.toUpperCase()}</span>
        </div>
      </footer>

      <ProductModal
        product={modalProduct}
        onClose={() => setModalProduct(null)}
        onView3D={(slug) => {
          setActive3D(slug);
          scrollTo('studio3d');
        }}
        onRequestQuote={(slug) => {
          setQuoteSlug(slug);
          scrollTo('contact');
        }}
      />

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />

      <DashboardModal
        open={dashOpen}
        onClose={() => setDashOpen(false)}
        token={token}
        user={user}
        onUserUpdated={(updated) => {
          setUser(updated);
          localStorage.setItem('vayunotics_user', JSON.stringify(updated));
        }}
        onLogout={handleLogout}
        onProductsChanged={loadProducts}
      />
    </>
  );
}
