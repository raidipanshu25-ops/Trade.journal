import React, { useState, useEffect } from 'react';
import { api, authApi } from '../api';
import { GoogleLogin } from '@react-oauth/google';

class GoogleBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback || null;
    return this.props.children;
  }
}

function PasswordStrength({ password }) {
  const getStrength = (pw) => {
    if (!pw) return { level: 0, label: '', color: '' };
    let score = 0;
    if (pw.length >= 6) score++;
    if (pw.length >= 10) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    if (score <= 1) return { level: 20, label: 'Weak', color: '#EF4444' };
    if (score <= 2) return { level: 45, label: 'Fair', color: '#F59E0B' };
    if (score <= 3) return { level: 68, label: 'Good', color: '#EAB308' };
    if (score <= 4) return { level: 85, label: 'Strong', color: '#A3E635' };
    return { level: 100, label: 'Very Strong', color: '#D4FF3F' };
  };
  const s = getStrength(password);
  if (!password) return null;
  return (
    <div style={{ marginTop: '8px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
        <span style={{ fontSize: '12.5px', color: '#9E9D95', fontFamily: 'var(--mono)' }}>Password strength</span>
        <span style={{ fontSize: '12.5px', color: s.color, fontWeight: 700, fontFamily: 'var(--mono)' }}>{s.label}</span>
      </div>
      <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.08)', borderRadius: '99px', overflow: 'hidden' }}>
        <div style={{ width: `${s.level}%`, height: '100%', background: s.color, borderRadius: '99px', transition: 'all 250ms ease' }} />
      </div>
    </div>
  );
}

function EyeIcon({ open }) {
  return open ? (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function BrandMark({ size = 38 }) {
  return (
    <div style={{
      width: size,
      height: size,
      borderRadius: Math.round(size * 0.24),
      background: 'linear-gradient(180deg, rgba(163, 230, 53, 0.14) 0%, rgba(16, 17, 13, 0.96) 100%)',
      border: '1px solid rgba(212, 255, 63, 0.34)',
      display: 'grid',
      placeItems: 'center',
      flexShrink: 0,
      boxShadow: 'inset 0 1px 0 rgba(212, 255, 63, 0.14), 0 0 18px rgba(212, 255, 63, 0.12)',
    }}>
      <svg viewBox="0 0 24 24" width={Math.round(size * 0.58)} height={Math.round(size * 0.58)} fill="none">
        <rect x="3" y="3" width="7" height="7" rx="1.5" stroke="#D4FF3F" strokeWidth="2" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" stroke="#ECEAE4" strokeOpacity="0.65" strokeWidth="2" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" stroke="#ECEAE4" strokeOpacity="0.65" strokeWidth="2" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" fill="#D4FF3F" fillOpacity="0.85" />
      </svg>
    </div>
  );
}

const PREVIEW_CELLS = Array.from({ length: 24 });

export function LoginPage({ onLogin, onBack, sessionExpired = false }) {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [tempToken, setTempToken] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [infoNote, setInfoNote] = useState(
    sessionExpired ? 'Your 3-day session has expired. Please sign in or sign up to continue.' : ''
  );
  const [loading, setLoading] = useState(false);
  const [googleClientId, setGoogleClientId] = useState(import.meta.env.VITE_GOOGLE_CLIENT_ID || '');

  useEffect(() => {
    if (sessionExpired) {
      setInfoNote('Your 3-day session has expired. Please sign in or sign up to continue.');
    }
  }, [sessionExpired]);

  useEffect(() => {
    if (!googleClientId) {
      api.getConfig()
        .then((cfg) => {
          if (cfg?.google_client_id) setGoogleClientId(cfg.google_client_id);
        })
        .catch(() => { });
    }
  }, [googleClientId]);

  const resetForm = () => {
    setUsername('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setTotpCode('');
    setError('');
    setInfoNote('');
  };

  const persistLogin = (token) => {
    localStorage.setItem('tj-auth-token', token);
    localStorage.setItem('tj-login-at', String(Date.now()));
    onLogin(token);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!password || !username) return;
    setLoading(true);
    setError('');
    setInfoNote('');
    try {
      const res = await authApi.login(username, password);
      if (res.requires_2fa) {
        setTempToken(res.temp_token);
        setMode('2fa');
        setTotpCode('');
      } else if (res.token) {
        persistLogin(res.token);
      }
    } catch (err) {
      setError(
        err.message.includes('401')
          ? 'Incorrect username or password.'
          : err.message.includes('403')
            ? 'Account has been deactivated.'
            : 'Sign in failed. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!username || !email || !password) return;
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    setError('');
    setInfoNote('');
    try {
      const res = await authApi.register(username, email, password);
      if (res.token) {
        persistLogin(res.token);
      }
    } catch (err) {
      if (err.message.includes('409')) setError('Username or email already taken');
      else if (err.message.includes('403')) setError('Registration is currently disabled');
      else setError('Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handle2FA = async (e) => {
    e.preventDefault();
    if (!totpCode || totpCode.length !== 6) return;
    setLoading(true);
    setError('');
    try {
      const res = await authApi.verify2FA(totpCode, tempToken);
      if (res.token) {
        persistLogin(res.token);
      }
    } catch {
      setError('Invalid 2FA code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    setLoading(true);
    setError('');
    try {
      const res = await authApi.googleLogin(credentialResponse.credential);
      if (res.token) {
        persistLogin(res.token);
      }
    } catch (err) {
      setError(
        err.message.includes('403')
          ? 'Your Google Account is not authorized.'
          : 'Google Sign-In failed.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="tj-login-shell">
      <style>{`
        .tj-login-shell {
          min-height: 100vh;
          background:
            radial-gradient(ellipse at 20% 0%, rgba(163, 230, 53, 0.06) 0%, transparent 52%),
            #09090A;
          color: #ECEAE4;
          font-family: var(--font, 'Familjen Grotesk', 'Inter', system-ui, sans-serif);
          display: flex;
          flex-direction: column;
          padding: 24px clamp(20px, 3.3vw, 48px) 32px;
        }
        .tj-login-topbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          min-height: 46px;
          margin-bottom: 22px;
          max-width: 1460px;
          width: 100%;
          margin-left: auto;
          margin-right: auto;
        }
        .tj-login-brand {
          display: inline-flex;
          align-items: center;
          gap: 12px;
          text-decoration: none;
          color: #FFFFFF;
        }
        .tj-login-wordmark {
          font-family: var(--font-display, 'Big Shoulders Display', Impact, sans-serif);
          font-size: 28px;
          font-weight: 900;
          letter-spacing: 0.02em;
          text-transform: uppercase;
          color: #FFFFFF;
          line-height: 0.9;
        }
        .tj-login-wordmark span {
          color: #D4FF3F;
        }
        .tj-login-back {
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid rgba(255, 255, 255, 0.16);
          color: #ECEAE4;
          padding: 8px 18px;
          border-radius: 999px;
          font-family: var(--mono, 'JetBrains Mono', monospace);
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: border-color 0.2s ease, color 0.2s ease, background 0.2s ease;
        }
        .tj-login-back:hover {
          background: rgba(212, 255, 63, 0.08);
          border-color: rgba(212, 255, 63, 0.45);
          color: #D4FF3F;
        }
        .tj-login-grid {
          flex: 1;
          display: grid;
          grid-template-columns: minmax(0, 0.94fr) minmax(0, 1.06fr);
          gap: 32px;
          align-items: stretch;
          max-width: 1460px;
          width: 100%;
          margin: 0 auto;
        }
        .tj-login-left {
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .tj-login-card {
          width: 100%;
          max-width: 470px;
          padding: 32px 30px;
          background:
            linear-gradient(180deg, rgba(163, 230, 53, 0.065) 0%, rgba(16, 17, 13, 0.96) 28%, rgba(11, 12, 11, 0.99) 100%) padding-box,
            linear-gradient(135deg, rgba(212, 255, 63, 0.28) 0%, rgba(255, 255, 255, 0.11) 48%, rgba(212, 255, 63, 0.16) 100%) border-box;
          border: 1px solid transparent;
          border-radius: 16px;
          box-shadow:
            inset 0 1px 0 rgba(212, 255, 63, 0.1),
            0 18px 46px rgba(0, 0, 0, 0.55);
        }
        .tj-auth-tabs {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 6px;
          padding: 4px;
          border-radius: 10px;
          background: #0B0C0A;
          border: 1px solid rgba(255, 255, 255, 0.1);
          margin-bottom: 22px;
        }
        .tj-auth-tab {
          height: 38px;
          border-radius: 7px;
          border: 1px solid transparent;
          background: transparent;
          color: #9E9D95;
          font-family: var(--mono, 'JetBrains Mono', monospace);
          font-size: 13px;
          font-weight: 600;
          letter-spacing: 0.02em;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .tj-auth-tab:hover {
          color: #ECEAE4;
        }
        .tj-auth-tab.active {
          background: rgba(212, 255, 63, 0.12);
          border-color: rgba(212, 255, 63, 0.38);
          color: #D4FF3F;
        }
        .tj-login-kicker {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          font-family: var(--mono, 'JetBrains Mono', monospace);
          font-size: 12px;
          font-weight: 600;
          color: #D4FF3F;
          letter-spacing: 0.04em;
          margin-bottom: 8px;
          text-transform: uppercase;
        }
        .tj-login-kicker i {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #D4FF3F;
          box-shadow: 0 0 8px #D4FF3F;
          display: inline-block;
        }
        .tj-login-title {
          font-family: var(--font-display, 'Big Shoulders Display', Impact, sans-serif);
          font-size: clamp(38px, 3.6vw, 48px);
          font-weight: 900;
          text-transform: uppercase;
          letter-spacing: 0.01em;
          line-height: 0.9;
          color: #FFFFFF;
          margin: 0 0 10px 0;
        }
        .tj-login-sub {
          font-size: 15.5px;
          color: #9E9D95;
          margin: 0 0 22px 0;
          line-height: 1.45;
        }
        .tj-oauth-row {
          display: grid;
          grid-template-columns: 1fr;
          margin-bottom: 18px;
        }
        .tj-oauth-btn {
          height: 44px;
          border-radius: 10px;
          border: 1px solid rgba(255, 255, 255, 0.16);
          background: #0B0C0A;
          color: #ECEAE4;
          font-size: 14.5px;
          font-weight: 600;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          cursor: pointer;
          transition: border-color 0.2s, background 0.2s, color 0.2s;
          font-family: inherit;
        }
        .tj-oauth-btn:hover {
          border-color: rgba(212, 255, 63, 0.38);
          background: #131510;
          color: #FFFFFF;
        }
        .tj-google-slot {
          height: 44px;
          border-radius: 10px;
          border: 1px solid rgba(255, 255, 255, 0.14);
          background: #0B0C0A;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
        }
        .tj-or-divider {
          display: flex;
          align-items: center;
          gap: 12px;
          margin: 0 0 18px 0;
          color: #8A8B83;
          font-family: var(--mono, 'JetBrains Mono', monospace);
          font-size: 12px;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
        .tj-or-divider::before,
        .tj-or-divider::after {
          content: "";
          flex: 1;
          height: 1px;
          background: rgba(255, 255, 255, 0.1);
        }
        .tj-field {
          margin-bottom: 16px;
        }
        .tj-field label {
          display: block;
          font-family: var(--mono, 'JetBrains Mono', monospace);
          font-size: 12.5px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: #BAB8B1;
          margin-bottom: 7px;
        }
        .tj-input-box {
          position: relative;
          display: flex;
          align-items: center;
        }
        .tj-input {
          width: 100%;
          height: 46px;
          padding: 0 14px;
          background: #0B0C0A;
          border: 1px solid rgba(255, 255, 255, 0.16);
          border-radius: 10px;
          color: #FFFFFF;
          font-size: 15.5px;
          font-family: inherit;
          outline: none;
          transition: border-color 0.2s, box-shadow 0.2s;
        }
        .tj-input::placeholder {
          color: #6B6D67;
        }
        .tj-input:focus {
          border-color: #D4FF3F;
          box-shadow: 0 0 0 2px rgba(212, 255, 63, 0.14);
        }
        .tj-eye-btn {
          position: absolute;
          right: 10px;
          background: none;
          border: none;
          color: #9E9D95;
          cursor: pointer;
          padding: 4px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: color 0.2s;
        }
        .tj-eye-btn:hover {
          color: #D4FF3F;
        }
        .tj-form-row-end {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin: -2px 0 18px 0;
        }
        .tj-link-btn {
          background: none;
          border: none;
          padding: 0;
          color: #D4FF3F;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          font-family: inherit;
        }
        .tj-link-btn:hover {
          color: #E4FF75;
          text-decoration: underline;
        }
        .tj-link-btn.muted {
          color: #9E9D95;
          font-weight: 500;
        }
        .tj-link-btn.muted:hover {
          color: #ECEAE4;
        }
        .tj-submit-btn {
          width: 100%;
          height: 48px;
          border-radius: 999px;
          border: none;
          background: #D4FF3F;
          color: #09090A;
          font-size: 16px;
          font-weight: 700;
          cursor: pointer;
          font-family: inherit;
          letter-spacing: 0.01em;
          transition: transform 0.25s cubic-bezier(.16, 1, .3, 1), box-shadow 0.25s ease, opacity 0.2s;
        }
        .tj-submit-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 10px 28px rgba(212, 255, 63, 0.28);
        }
        .tj-submit-btn:disabled {
          opacity: 0.42;
          cursor: not-allowed;
        }
        .tj-alert-err {
          background: rgba(239, 68, 68, 0.1);
          border: 1px solid rgba(239, 68, 68, 0.34);
          color: #FCA5A5;
          padding: 10px 14px;
          border-radius: 10px;
          font-size: 14px;
          margin-bottom: 14px;
        }
        .tj-alert-info {
          background: rgba(212, 255, 63, 0.08);
          border: 1px solid rgba(212, 255, 63, 0.32);
          color: #E6FF8F;
          padding: 10px 14px;
          border-radius: 10px;
          font-size: 13.5px;
          line-height: 1.45;
          margin-bottom: 14px;
        }
        .tj-session-note {
          margin-top: 14px;
          text-align: center;
          font-family: var(--mono, 'JetBrains Mono', monospace);
          font-size: 12px;
          color: #8A8B83;
        }

        /* ── Right Showcase Card (Updated Bento Cockpit Preview) ── */
        .tj-login-showcase {
          background:
            linear-gradient(180deg, rgba(163, 230, 53, 0.065) 0%, rgba(16, 17, 13, 0.96) 28%, rgba(11, 12, 11, 0.99) 100%) padding-box,
            linear-gradient(135deg, rgba(212, 255, 63, 0.24) 0%, rgba(255, 255, 255, 0.10) 48%, rgba(212, 255, 63, 0.14) 100%) border-box;
          border: 1px solid transparent;
          border-radius: 18px;
          padding: 34px 28px 26px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          overflow: hidden;
          min-height: 600px;
          box-shadow:
            inset 0 1px 0 rgba(212, 255, 63, 0.1),
            0 18px 46px rgba(0, 0, 0, 0.55);
        }
        .tj-showcase-copy {
          margin-bottom: 24px;
        }
        .tj-showcase-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 4px 12px;
          border-radius: 999px;
          font-family: var(--mono, 'JetBrains Mono', monospace);
          font-size: 11.5px;
          font-weight: 600;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          color: #D4FF3F;
          background: rgba(212, 255, 63, 0.08);
          border: 1px solid rgba(212, 255, 63, 0.34);
          margin-bottom: 14px;
        }
        .tj-showcase-h2 {
          font-family: var(--font-display, 'Big Shoulders Display', Impact, sans-serif);
          font-size: clamp(38px, 3.8vw, 56px);
          font-weight: 900;
          text-transform: uppercase;
          letter-spacing: -0.005em;
          line-height: 0.88;
          color: #FFFFFF;
          margin: 0 0 12px 0;
        }
        .tj-showcase-h2 em {
          font-style: normal;
          color: #D4FF3F;
        }
        .tj-showcase-sub {
          font-size: 15.5px;
          line-height: 1.5;
          color: #BAB8B1;
          max-width: 50ch;
          margin: 0;
        }

        /* ── Embedded Live Today Bento Mockup ── */
        .tj-mock-frame {
          background: #09090A;
          border: 1px solid rgba(212, 255, 63, 0.16);
          border-radius: 14px;
          padding: 16px;
          box-shadow: 0 20px 50px rgba(0, 0, 0, 0.65);
        }
        .tj-mock-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 12px;
        }
        .tj-mock-today {
          display: flex;
          align-items: baseline;
          gap: 10px;
        }
        .tj-mock-today strong {
          font-family: var(--font-display, 'Big Shoulders Display', Impact, sans-serif);
          font-size: 24px;
          font-weight: 900;
          letter-spacing: 0.02em;
          color: #FFFFFF;
        }
        .tj-mock-today span {
          font-family: var(--mono, 'JetBrains Mono', monospace);
          font-size: 11px;
          color: #9E9D95;
        }
        .tj-mock-live {
          font-family: var(--mono, 'JetBrains Mono', monospace);
          font-size: 10.5px;
          font-weight: 600;
          color: #D4FF3F;
          padding: 3px 10px;
          border-radius: 999px;
          border: 1px solid rgba(212, 255, 63, 0.34);
          background: rgba(212, 255, 63, 0.08);
        }
        .tj-mock-row {
          display: grid;
          grid-template-columns: 1fr 1.04fr;
          gap: 12px;
          margin-bottom: 12px;
        }
        .tj-mock-row.lower {
          grid-template-columns: 1.35fr 1fr;
          margin-bottom: 0;
        }
        .tj-mock-card {
          background: linear-gradient(180deg, rgba(163, 230, 53, 0.05) 0%, rgba(15, 16, 12, 0.96) 35%, rgba(11, 12, 11, 0.99) 100%);
          border: 1px solid rgba(212, 255, 63, 0.16);
          border-radius: 10px;
          padding: 12px 14px;
        }
        .tj-mock-chead {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 10px;
          font-size: 11.5px;
          font-weight: 600;
          color: #ECEAE4;
        }
        .tj-mock-chip {
          font-family: var(--mono, 'JetBrains Mono', monospace);
          font-size: 9.5px;
          color: #9E9D95;
          padding: 2px 7px;
          border-radius: 999px;
          border: 1px solid rgba(255, 255, 255, 0.12);
        }
        .tj-mock-chip.acid {
          color: #D4FF3F;
          border-color: rgba(212, 255, 63, 0.34);
          background: rgba(212, 255, 63, 0.08);
        }
        .tj-mock-big {
          font-family: var(--font-display, 'Big Shoulders Display', Impact, sans-serif);
          font-size: 42px;
          font-weight: 900;
          line-height: 0.85;
          color: #D4FF3F;
          margin-bottom: 8px;
        }
        .tj-mock-big span {
          font-family: var(--font, 'Familjen Grotesk', sans-serif);
          font-size: 15px;
          color: #9E9D95;
          margin-left: 2px;
        }
        .tj-mock-segs {
          display: grid;
          grid-template-columns: repeat(24, 1fr);
          gap: 3px;
          margin-bottom: 10px;
        }
        .tj-mock-segs i {
          height: 6px;
          border-radius: 2px;
          background: #1A1C18;
          display: block;
        }
        .tj-mock-segs i:first-child {
          background: #D4FF3F;
          box-shadow: 0 0 6px rgba(212, 255, 63, 0.45);
        }
        .tj-mock-foot {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          padding-top: 8px;
          border-top: 1px solid rgba(255, 255, 255, 0.08);
          font-family: var(--mono, 'JetBrains Mono', monospace);
          font-size: 10px;
          color: #FFFFFF;
        }
        .tj-mock-foot small {
          display: block;
          font-family: var(--font, 'Familjen Grotesk', sans-serif);
          font-size: 9px;
          color: #9E9D95;
          margin-bottom: 2px;
        }
        .tj-mock-srow {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 5px 0;
          border-bottom: 1px solid rgba(255, 255, 255, 0.07);
          font-size: 10.5px;
          color: #ECEAE4;
        }
        .tj-mock-srow span:last-child {
          font-family: var(--mono, 'JetBrains Mono', monospace);
          font-size: 9.5px;
          color: #9E9D95;
        }
        .tj-mock-bento {
          display: grid;
          grid-template-columns: 1fr 1fr;
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 8px;
          overflow: hidden;
        }
        .tj-mock-bcell {
          padding: 7px 9px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.07);
          font-family: var(--mono, 'JetBrains Mono', monospace);
          font-size: 11px;
          font-weight: 700;
          color: #FFFFFF;
        }
        .tj-mock-bcell:nth-child(odd) {
          border-right: 1px solid rgba(255, 255, 255, 0.07);
        }
        .tj-mock-bcell:nth-last-child(-n + 2) {
          border-bottom: none;
        }
        .tj-mock-bcell small {
          display: block;
          font-family: var(--font, 'Familjen Grotesk', sans-serif);
          font-size: 9px;
          font-weight: 500;
          color: #9E9D95;
          margin-bottom: 2px;
        }
        @media (max-width: 980px) {
          .tj-login-grid { grid-template-columns: 1fr; }
          .tj-login-showcase { display: none; }
        }
      `}</style>

      {/* Top Brand Bar */}
      <header className="tj-login-topbar">
        <div className="tj-login-brand">
          <BrandMark size={38} />
          <div className="tj-login-wordmark">
            TRADE<span>.JOURNAL</span>
          </div>
        </div>
        {onBack && (
          <button type="button" className="tj-login-back" onClick={onBack}>
            ← Back to Website
          </button>
        )}
      </header>

      {/* Main Split Grid */}
      <div className="tj-login-grid">
        {/* Left Auth Column */}
        <div className="tj-login-left">
          <div className="tj-login-card">
            {mode !== '2fa' && (
              <div className="tj-auth-tabs" role="tablist" aria-label="Authentication mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  className={`tj-auth-tab ${mode === 'login' ? 'active' : ''}`}
                  onClick={() => {
                    setMode('login');
                    resetForm();
                  }}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  className={`tj-auth-tab ${mode === 'register' ? 'active' : ''}`}
                  onClick={() => {
                    setMode('register');
                    resetForm();
                  }}
                >
                  Sign Up
                </button>
              </div>
            )}

            <div className="tj-login-kicker">
              <i aria-hidden="true" />
              <span>Trader Workspace Access</span>
            </div>

            <h1 className="tj-login-title">
              {mode === 'login' && 'Welcome Back'}
              {mode === 'register' && 'Create Account'}
              {mode === '2fa' && 'Two-Factor Auth'}
            </h1>
            <p className="tj-login-sub">
              {mode === 'login' && 'Sign in to access your MT5 telemetry and discipline controls.'}
              {mode === 'register' && 'Register a Trade.Journal account for your desk.'}
              {mode === '2fa' && 'Enter the 6-digit code from your authenticator app.'}
            </p>

            {/* Login Mode */}
            {mode === 'login' && (
              <form onSubmit={handleLogin}>
                <div className="tj-oauth-row">
                  {googleClientId ? (
                    <GoogleBoundary
                      fallback={
                        <button
                          type="button"
                          className="tj-oauth-btn"
                          onClick={() => setInfoNote('Google SSO unavailable right now — sign in with your username.')}
                        >
                          Continue with Google
                        </button>
                      }
                    >
                      <div className="tj-google-slot">
                        <GoogleLogin
                          onSuccess={handleGoogleSuccess}
                          onError={() => setError('Google Sign-In failed')}
                          theme="filled_black"
                          size="large"
                          text="signin_with"
                          shape="rectangular"
                          useOneTap={false}
                        />
                      </div>
                    </GoogleBoundary>
                  ) : (
                    <button
                      type="button"
                      className="tj-oauth-btn"
                      onClick={() =>
                        setInfoNote('Google SSO activates once GOOGLE_CLIENT_ID is set in backend .env. Use username & password below.')
                      }
                    >
                      <svg viewBox="0 0 24 24" width="16" height="16">
                        <path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z" />
                      </svg>
                      Continue with Google
                    </button>
                  )}
                </div>

                <div className="tj-or-divider">or with credentials</div>

                <div className="tj-field">
                  <label htmlFor="login-username">Username</label>
                  <input
                    id="login-username"
                    type="text"
                    className="tj-input"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      setError('');
                    }}
                    placeholder="Enter your username"
                    disabled={loading}
                    autoFocus
                  />
                </div>

                <div className="tj-field">
                  <label htmlFor="login-password">Password</label>
                  <div className="tj-input-box">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      className="tj-input"
                      style={{ paddingRight: '42px' }}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setError('');
                      }}
                      placeholder="Enter your password"
                      disabled={loading}
                    />
                    <button
                      type="button"
                      className="tj-eye-btn"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword((s) => !s)}
                    >
                      <EyeIcon open={showPassword} />
                    </button>
                  </div>
                </div>

                <div className="tj-form-row-end">
                  <button
                    type="button"
                    className="tj-link-btn muted"
                    onClick={() => {
                      setMode('register');
                      resetForm();
                    }}
                  >
                    New trader? Create account
                  </button>
                  <button
                    type="button"
                    className="tj-link-btn"
                    onClick={() =>
                      setInfoNote('Passwords are managed by your admin or via ADMIN_PASSWORD in backend .env.')
                    }
                  >
                    Forgot password?
                  </button>
                </div>

                {error && <div className="tj-alert-err">{error}</div>}
                {infoNote && <div className="tj-alert-info">{infoNote}</div>}

                <button
                  type="submit"
                  id="login-submit-btn"
                  className="tj-submit-btn"
                  disabled={loading || !username || !password}
                >
                  {loading ? 'Authenticating...' : 'Sign in →'}
                </button>
                <div className="tj-session-note">Session stays active for 3 days</div>
              </form>
            )}

            {/* Register Mode */}
            {mode === 'register' && (
              <form onSubmit={handleRegister}>
                <div className="tj-field">
                  <label htmlFor="register-username">Username</label>
                  <input
                    id="register-username"
                    type="text"
                    className="tj-input"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      setError('');
                    }}
                    placeholder="trader_pro"
                    disabled={loading}
                    autoFocus
                  />
                </div>

                <div className="tj-field">
                  <label htmlFor="register-email">Email</label>
                  <input
                    id="register-email"
                    type="email"
                    className="tj-input"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setError('');
                    }}
                    placeholder="you@domain.com"
                    disabled={loading}
                  />
                </div>

                <div className="tj-field">
                  <label htmlFor="register-password">Password</label>
                  <div className="tj-input-box">
                    <input
                      id="register-password"
                      type={showPassword ? 'text' : 'password'}
                      className="tj-input"
                      style={{ paddingRight: '42px' }}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setError('');
                      }}
                      placeholder="Create a password (min 6 chars)"
                      disabled={loading}
                    />
                    <button
                      type="button"
                      className="tj-eye-btn"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword((s) => !s)}
                    >
                      <EyeIcon open={showPassword} />
                    </button>
                  </div>
                  <PasswordStrength password={password} />
                </div>

                <div className="tj-field">
                  <label htmlFor="register-confirm">Confirm Password</label>
                  <div className="tj-input-box">
                    <input
                      id="register-confirm"
                      type={showConfirm ? 'text' : 'password'}
                      className="tj-input"
                      style={{ paddingRight: '42px' }}
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        setError('');
                      }}
                      placeholder="Confirm your password"
                      disabled={loading}
                    />
                    <button
                      type="button"
                      className="tj-eye-btn"
                      aria-label={showConfirm ? 'Hide password' : 'Show password'}
                      onClick={() => setShowConfirm((s) => !s)}
                    >
                      <EyeIcon open={showConfirm} />
                    </button>
                  </div>
                  {confirmPassword && password !== confirmPassword && (
                    <span style={{ fontSize: '13px', color: '#FCA5A5', marginTop: '5px', display: 'block' }}>
                      Passwords do not match
                    </span>
                  )}
                </div>

                <div className="tj-form-row-end">
                  <span style={{ fontSize: '13.5px', color: '#9E9D95' }}>Already registered?</span>
                  <button
                    type="button"
                    className="tj-link-btn"
                    onClick={() => {
                      setMode('login');
                      resetForm();
                    }}
                  >
                    Back to Sign in
                  </button>
                </div>

                {error && <div className="tj-alert-err">{error}</div>}
                {infoNote && <div className="tj-alert-info">{infoNote}</div>}

                <button
                  type="submit"
                  id="register-submit-btn"
                  className="tj-submit-btn"
                  disabled={loading || !username || !email || !password || password !== confirmPassword}
                >
                  {loading ? 'Creating Account...' : 'Create Account →'}
                </button>
                <div className="tj-session-note">Session stays active for 3 days</div>
              </form>
            )}

            {/* 2FA Mode */}
            {mode === '2fa' && (
              <form onSubmit={handle2FA}>
                <div className="tj-field">
                  <label htmlFor="totp-input">Authenticator Code</label>
                  <input
                    id="totp-input"
                    type="text"
                    maxLength={6}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="one-time-code"
                    className="tj-input"
                    style={{
                      height: '56px',
                      fontSize: '24px',
                      textAlign: 'center',
                      letterSpacing: '0.45em',
                      fontFamily: 'var(--mono)',
                      fontWeight: 700,
                    }}
                    value={totpCode}
                    onChange={(e) => {
                      setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                      setError('');
                    }}
                    placeholder="000000"
                    disabled={loading}
                    autoFocus
                  />
                </div>

                {error && <div className="tj-alert-err">{error}</div>}

                <button
                  type="submit"
                  id="totp-submit-btn"
                  className="tj-submit-btn"
                  disabled={loading || totpCode.length !== 6}
                >
                  {loading ? 'Verifying...' : 'Verify & Sign in →'}
                </button>

                <div style={{ textAlign: 'center', marginTop: '18px' }}>
                  <button
                    type="button"
                    className="tj-link-btn muted"
                    onClick={() => {
                      setMode('login');
                      resetForm();
                    }}
                  >
                    ← Back to sign in
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Right Showcase Panel (Updated Bento Cockpit Preview) */}
        <div className="tj-login-showcase">
          <div className="tj-showcase-copy">
            <div className="tj-showcase-eyebrow">THE TRADE.JOURNAL PLATFORM</div>
            <h2 className="tj-showcase-h2">
              A desk that <em>enforces</em> what you plan.
            </h2>
            <p className="tj-showcase-sub">
              Real-time MT5 telemetry, segmented daily loss budget, session caps, and AXIOM behavioral forensics in one workspace.
            </p>
          </div>

          <div className="tj-mock-frame" aria-hidden="true">
            <div className="tj-mock-top">
              <div className="tj-mock-today">
                <strong>TODAY</strong>
                <span>Live Desk · IST</span>
              </div>
              <span className="tj-mock-live">• LIVE · MT5 streaming</span>
            </div>

            <div className="tj-mock-row">
              <div className="tj-mock-card">
                <div className="tj-mock-chead">
                  <span>Daily loss budget</span>
                  <span className="tj-mock-chip">limit 0.8%</span>
                </div>
                <div className="tj-mock-big">
                  0.00<span>%</span>
                </div>
                <div className="tj-mock-segs">
                  {PREVIEW_CELLS.map((_, i) => (
                    <i key={i} />
                  ))}
                </div>
                <div className="tj-mock-foot">
                  <div>
                    <small>Session loss</small>
                    0.00 / 0.6%
                  </div>
                  <div>
                    <small>Trades today</small>
                    0 / 3
                  </div>
                  <div>
                    <small>Max lot</small>
                    0.5
                  </div>
                </div>
              </div>

              <div className="tj-mock-card">
                <div className="tj-mock-chead">
                  <span>Sessions</span>
                  <span className="tj-mock-chip acid">Active: Asia</span>
                </div>
                <div className="tj-mock-srow">
                  <span>Asia</span>
                  <span>05:30 - 12:00 · 0/1</span>
                </div>
                <div className="tj-mock-srow">
                  <span>London</span>
                  <span>13:00 - 16:30 · 0/1</span>
                </div>
                <div className="tj-mock-srow" style={{ borderBottom: 'none' }}>
                  <span>New York</span>
                  <span>19:00 - 22:00 · 0/1</span>
                </div>
              </div>
            </div>

            <div className="tj-mock-row lower">
              <div className="tj-mock-card">
                <div className="tj-mock-chead">
                  <span>Equity, last 30 days</span>
                  <span className="tj-mock-chip">+$47.82</span>
                </div>
                <svg viewBox="0 0 360 72" style={{ width: '100%', height: '66px', display: 'block' }}>
                  <defs>
                    <linearGradient id="tjLoginEqFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#A3E635" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="#A3E635" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M0 46 L26 52 L54 44 L82 40 L110 54 L138 36 L166 18 L194 42 L222 30 L250 19 L278 38 L306 24 L334 32 L356 26"
                    fill="none"
                    stroke="#ECEAE4"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M0 46 L26 52 L54 44 L82 40 L110 54 L138 36 L166 18 L194 42 L222 30 L250 19 L278 38 L306 24 L334 32 L356 26 L356 64 L0 64 Z"
                    fill="url(#tjLoginEqFill)"
                  />
                  <line x1="0" y1="64" x2="360" y2="64" stroke="#EF4444" strokeOpacity="0.6" strokeDasharray="4 5" />
                  <circle cx="356" cy="26" r="4" fill="#D4FF3F" />
                </svg>
              </div>

              <div className="tj-mock-card">
                <div className="tj-mock-chead">
                  <span>Session performance</span>
                </div>
                <div className="tj-mock-bento">
                  <div className="tj-mock-bcell">
                    <small>Net P&amp;L</small>
                    +0.00
                  </div>
                  <div className="tj-mock-bcell">
                    <small>Win rate</small>
                    0%
                  </div>
                  <div className="tj-mock-bcell">
                    <small>Risk / reward</small>
                    —
                  </div>
                  <div className="tj-mock-bcell">
                    <small>Total trades</small>
                    0
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
