import React, { useState } from 'react';
import CountryPhoneInput from './CountryPhoneInput.jsx';
import {
  auth,
  googleProvider,
  RecaptchaVerifier,
  signInWithPopup,
  signInWithPhoneNumber,
  isFirebaseConfigured,
} from '../firebase.js';

export default function AuthModal({ open, onClose, onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'phone' | 'otp'
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [pwFocused, setPwFocused] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [otp, setOtp] = useState('');
  const [otpTarget, setOtpTarget] = useState('');
  const [devOtpHint, setDevOtpHint] = useState('');
  const [firebaseConfirmation, setFirebaseConfirmation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  if (!open) return null;

  const pwRules = [
    { key: 'len', label: 'At least 8 characters', ok: password.length >= 8 },
    { key: 'cap', label: 'First letter capital (A-Z)', ok: /^[A-Z]/.test(password) },
    { key: 'num', label: 'At least 1 number (0-9)', ok: /\d/.test(password) },
    { key: 'sign', label: 'At least 1 sign (@, #, $, !...)', ok: /[^A-Za-z0-9]/.test(password) },
  ];
  const allPwValid = pwRules.every((r) => r.ok);

  const resetMessages = () => {
    setError('');
    setInfo('');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');
      onAuthSuccess(data.token, data.user);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    resetMessages();
    if (!allPwValid) {
      setPwFocused(true);
      setError('Please satisfy all password rules before registering.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, company, password, role: 'user' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed');
      setOtpTarget(data.identifier);
      setDevOtpHint(data.devOtp || '');
      setInfo(data.message || 'Enter the 6-digit OTP to verify your account.');
      setFirebaseConfirmation(null);
      setMode('otp');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const syncFirebaseUser = async (fbUser, providerName) => {
    const idToken = await fbUser.getIdToken();
    const res = await fetch('/api/auth/firebase-sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        idToken,
        firebaseUid: fbUser.uid,
        name: fbUser.displayName || '',
        email: fbUser.email || '',
        phone: fbUser.phoneNumber || '',
        avatar: fbUser.photoURL || '',
        provider: providerName,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Firebase sync failed');
    onAuthSuccess(data.token, data.user);
    onClose();
  };

  const handleGoogleAuth = async () => {
    resetMessages();
    if (!isFirebaseConfigured || !auth) {
      setError('Firebase is not configured yet. Add your Vayunotics Firebase project keys to client/.env.');
      return;
    }
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await syncFirebaseUser(result.user, 'google');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSendPhoneOtp = async (e) => {
    e.preventDefault();
    resetMessages();
    if (!phone.trim()) {
      setError('Enter a valid phone number.');
      return;
    }
    setLoading(true);
    try {
      if (isFirebaseConfigured && auth) {
        let fbFallbackReason = '';
        try {
          if (!window.recaptchaVerifier) {
            window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
              size: 'invisible',
            });
          }
          const confirmation = await signInWithPhoneNumber(auth, phone.trim(), window.recaptchaVerifier);
          setFirebaseConfirmation(confirmation);
          setOtpTarget(phone.trim());
          setInfo(`SMS OTP sent via Firebase to ${phone.trim()}.`);
          setMode('otp');
          return;
        } catch (fbErr) {
          if (fbErr?.code !== 'auth/operation-not-allowed' && fbErr?.code !== 'auth/billing-not-enabled') {
            throw fbErr;
          }
          fbFallbackReason = `Firebase SMS unavailable (${fbErr.code}). `;
        }
        const res = await fetch('/api/auth/otp/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier: phone.trim(), name }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to send OTP');
        setFirebaseConfirmation(null);
        setOtpTarget(phone.trim());
        setDevOtpHint(data.devOtp || '');
        setInfo(`${fbFallbackReason}${data.message}`);
        setMode('otp');
        return;
      }
      const res = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: phone.trim(), name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send OTP');
      setFirebaseConfirmation(null);
      setOtpTarget(phone.trim());
      setDevOtpHint(data.devOtp || '');
      setInfo(data.message);
      setMode('otp');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      if (firebaseConfirmation) {
        const result = await firebaseConfirmation.confirm(otp.trim());
        await syncFirebaseUser(result.user, 'phone');
      } else {
        const res = await fetch('/api/auth/otp/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier: otpTarget, otp: otp.trim() }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'OTP verification failed');
        onAuthSuccess(data.token, data.user);
        onClose();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-box auth-modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close">
          ✕
        </button>

        <h3 style={{ fontSize: 26, fontWeight: 900, marginBottom: 14 }}>
          {mode === 'login' && 'Sign In'}
          {mode === 'register' && 'Create Account'}
          {mode === 'phone' && 'Phone Number & OTP'}
          {mode === 'otp' && 'Verify 6-Digit OTP'}
        </h3>

        <div className="auth-tabs mono">
          <button
            type="button"
            className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              resetMessages();
              setMode('login');
            }}
          >
            LOGIN
          </button>
          <button
            type="button"
            className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              resetMessages();
              setMode('register');
            }}
          >
            REGISTER
          </button>
          <button
            type="button"
            className={`auth-tab ${mode === 'phone' ? 'active' : ''}`}
            onClick={() => {
              resetMessages();
              setMode('phone');
            }}
          >
            PHONE OTP
          </button>
        </div>

        {error && <div className="auth-alert error">{error}</div>}
        {info && <div className="auth-alert info">{info}</div>}
        {devOtpHint && mode === 'otp' && (
          <div className="auth-alert info mono">DEV OTP CODE: <b>{devOtpHint}</b></div>
        )}

        {mode === 'login' && (
          <form onSubmit={handleLogin} className="auth-form">
            <label>
              <span>EMAIL OR PHONE</span>
              <input
                type="text"
                required
                placeholder="Enter your email or phone"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
            </label>
            <label>
              <span>PASSWORD</span>
              <input
                type="password"
                required
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'SIGNING IN...' : 'SIGN IN →'}
            </button>
          </form>
        )}

        {mode === 'register' && (
          <form onSubmit={handleRegister} className="auth-form">
            <label>
              <span>FULL NAME</span>
              <input
                type="text"
                required
                placeholder="Enter your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <div className="auth-row">
              <label>
                <span>EMAIL</span>
                <input
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <label>
                <span>PHONE (OPTIONAL)</span>
                <CountryPhoneInput value={phone} onChange={setPhone} />
              </label>
            </div>
            <label>
              <span>COMPANY</span>
              <input
                type="text"
                placeholder="Organization / Lab"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
              />
            </label>
            <div className={`pw-wrap ${pwFocused || password.length > 0 ? 'has-rules' : ''}`}>
              <label>
                <span>PASSWORD</span>
                <input
                  type="password"
                  required
                  placeholder="Enter your password"
                  value={password}
                  onFocus={() => setPwFocused(true)}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              {(pwFocused || password.length > 0) && (
                <div className="pw-rules">
                  {pwRules.map((r) => (
                    <div key={r.key} className={`pw-rule ${r.ok ? 'valid' : ''}`}>
                      <span>{r.ok ? '✓' : '○'}</span>
                      <span>{r.label}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'CREATING ACCOUNT...' : 'REGISTER & SEND OTP →'}
            </button>
          </form>
        )}

        {mode === 'phone' && (
          <form onSubmit={handleSendPhoneOtp} className="auth-form">
            <label>
              <span>NAME (FOR NEW USERS)</span>
              <input
                type="text"
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label>
              <span>PHONE NUMBER</span>
              <CountryPhoneInput required value={phone} onChange={setPhone} />
            </label>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'SENDING OTP...' : 'SEND OTP CODE →'}
            </button>
          </form>
        )}

        {mode === 'otp' && (
          <form onSubmit={handleVerifyOtp} className="auth-form">
            <div className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>
              Verifying: <b>{otpTarget}</b>
            </div>
            <label>
              <span>6-DIGIT OTP CODE</span>
              <input
                type="text"
                required
                maxLength={6}
                placeholder="123456"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
              />
            </label>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'VERIFYING...' : 'VERIFY & CONTINUE →'}
            </button>
          </form>
        )}

        <div className="auth-divider mono">OR CONTINUE WITH</div>

        <div className="auth-social-row two-col">
          <button
            type="button"
            className="btn btn-ghost auth-social-btn"
            disabled={loading}
            onClick={handleGoogleAuth}
          >
            GOOGLE
          </button>
          <button
            type="button"
            className="btn btn-ghost auth-social-btn"
            disabled={loading}
            onClick={() => {
              resetMessages();
              setMode('phone');
            }}
          >
            PHONE OTP
          </button>
        </div>

        <div id="recaptcha-container" />
      </div>
    </div>
  );
}
