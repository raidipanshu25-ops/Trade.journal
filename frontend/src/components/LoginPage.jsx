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
    if (score <= 1) return { level: 20, label: 'Weak', color: '#F33131' };
    if (score <= 2) return { level: 40, label: 'Fair', color: '#FBBF24' };
    if (score <= 3) return { level: 60, label: 'Good', color: '#FBBF24' };
    if (score <= 4) return { level: 80, label: 'Strong', color: '#37B793' };
    return { level: 100, label: 'Very Strong', color: '#01FFA6' };
  };
  const s = getStrength(password);
  if (!password) return null;
  return (
    <div style={{ marginTop: '8px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
        <span style={{ fontSize: '11px', color: '#8A8D93' }}>Password strength</span>
        <span style={{ fontSize: '11px', color: s.color, fontWeight: 600 }}>{s.label}</span>
      </div>
      <div style={{ width: '100%', height: '3px', background: 'rgba(255,255,255,0.08)', borderRadius: '99px', overflow: 'hidden' }}>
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

export function BrandMark({ size = 32 }) {
  return (
    <div style={{
      width: size,
      height: size,
      borderRadius: Math.round(size * 0.25),
      background: 'linear-gradient(135deg, #164e3f 0%, #0b2b22 100%)',
      border: '1px solid rgba(1, 255, 166, 0.35)',
      display: 'grid',
      placeItems: 'center',
      flexShrink: 0,
      boxShadow: '0 0 20px rgba(1, 255, 166, 0.14)',
    }}>
      <svg viewBox="0 0 24 24" width={Math.round(size * 0.62)} height={Math.round(size * 0.62)} fill="none">
        <circle cx="8" cy="6.5" r="2" fill="#01FFA6" />
        <circle cx="14.5" cy="6.5" r="2" fill="#9AFCD7" fillOpacity="0.65" />
        <circle cx="8" cy="12" r="2" fill="#01FFA6" />
        <circle cx="14.5" cy="12" r="2" fill="#01FFA6" />
        <circle cx="8" cy="17.5" r="2" fill="#01FFA6" />
      </svg>
    </div>
  );
}

export function LoginPage({ onLogin, onBack }) {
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
  const [infoNote, setInfoNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleClientId, setGoogleClientId] = useState(import.meta.env.VITE_GOOGLE_CLIENT_ID || '');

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
        localStorage.setItem('tj-auth-token', res.token);
        onLogin(res.token);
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
        localStorage.setItem('tj-auth-token', res.token);
        onLogin(res.token);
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
        localStorage.setItem('tj-auth-token', res.token);
        onLogin(res.token);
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
        localStorage.setItem('tj-auth-token', res.token);
        onLogin(res.token);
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
    <div className="ff-login-shell">
      <style>{`
        .ff-login-shell {
          min-height: 100vh;
          background: #000000;
          color: #FCFBFC;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
          display: flex;
          flex-direction: column;
          padding: 24px 32px;
        }
        .ff-login-topbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          height: 40px;
          margin-bottom: 12px;
        }
        .ff-login-brand {
          display: inline-flex;
          align-items: center;
          gap: 11px;
          text-decoration: none;
          color: #FFFFFF;
        }
        .ff-login-wordmark {
          font-size: 19px;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          color: #FFFFFF;
          line-height: 1;
        }
        .ff-login-wordmark strong {
          font-weight: 800;
        }
        .ff-login-wordmark span {
          font-weight: 300;
          color: rgba(252, 251, 252, 0.85);
        }
        .ff-login-back {
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid rgba(255, 255, 255, 0.12);
          color: rgba(252, 251, 252, 0.8);
          padding: 7px 14px;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s ease;
          font-family: inherit;
        }
        .ff-login-back:hover {
          background: rgba(255, 255, 255, 0.09);
          color: #FFFFFF;
        }
        .ff-login-grid {
          flex: 1;
          display: grid;
          grid-template-columns: 1fr 1.04fr;
          gap: 32px;
          align-items: stretch;
          max-width: 1460px;
          width: 100%;
          margin: 0 auto;
        }
        .ff-login-left {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px 16px;
        }
        .ff-login-form-wrap {
          width: 100%;
          max-width: 404px;
        }
        .ff-login-title {
          font-size: 28px;
          font-weight: 700;
          letter-spacing: -0.025em;
          color: #FFFFFF;
          margin: 0 0 6px 0;
        }
        .ff-login-sub {
          font-size: 14px;
          color: #8A8D93;
          margin: 0 0 26px 0;
        }
        .ff-oauth-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
          margin-bottom: 20px;
        }
        .ff-oauth-btn {
          height: 44px;
          border-radius: 8px;
          border: 1px solid rgba(255, 255, 255, 0.14);
          background: #060708;
          color: #FCFBFC;
          font-size: 13.5px;
          font-weight: 500;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          cursor: pointer;
          transition: border-color 0.2s, background 0.2s;
          font-family: inherit;
          position: relative;
          overflow: hidden;
        }
        .ff-oauth-btn:hover {
          border-color: rgba(255, 255, 255, 0.28);
          background: #0e1013;
        }
        .ff-google-slot {
          height: 44px;
          border-radius: 8px;
          border: 1px solid rgba(255, 255, 255, 0.14);
          background: #060708;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          position: relative;
        }
        .ff-or-divider {
          display: flex;
          align-items: center;
          gap: 14px;
          margin: 0 0 20px 0;
          color: #8A8D93;
          font-size: 12.5px;
        }
        .ff-or-divider::before,
        .ff-or-divider::after {
          content: "";
          flex: 1;
          height: 1px;
          background: rgba(255, 255, 255, 0.1);
        }
        .ff-field {
          margin-bottom: 16px;
        }
        .ff-field label {
          display: block;
          font-size: 13px;
          font-weight: 500;
          color: #E5E7EB;
          margin-bottom: 7px;
        }
        .ff-input-box {
          position: relative;
          display: flex;
          align-items: center;
        }
        .ff-input {
          width: 100%;
          height: 44px;
          padding: 0 14px;
          background: #07080A;
          border: 1px solid rgba(255, 255, 255, 0.14);
          border-radius: 8px;
          color: #FFFFFF;
          font-size: 14px;
          font-family: inherit;
          outline: none;
          transition: border-color 0.2s, box-shadow 0.2s;
        }
        .ff-input::placeholder {
          color: #6B7280;
        }
        .ff-input:focus {
          border-color: #3FE0A8;
          box-shadow: 0 0 0 2px rgba(63, 224, 168, 0.14);
        }
        .ff-eye-btn {
          position: absolute;
          right: 10px;
          background: none;
          border: none;
          color: #8A8D93;
          cursor: pointer;
          padding: 4px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: color 0.2s;
        }
        .ff-eye-btn:hover {
          color: #FFFFFF;
        }
        .ff-form-row-end {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin: -4px 0 18px 0;
        }
        .ff-mint-link {
          background: none;
          border: none;
          padding: 0;
          color: #46DDB0;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          font-family: inherit;
        }
        .ff-mint-link:hover {
          color: #67F2C6;
          text-decoration: underline;
        }
        .ff-submit-btn {
          width: 100%;
          height: 46px;
          border-radius: 8px;
          border: none;
          background: linear-gradient(135deg, #56E3B6 0%, #34D399 100%);
          color: #FFFFFF;
          font-size: 14.5px;
          font-weight: 600;
          cursor: pointer;
          font-family: inherit;
          transition: transform 0.2s, box-shadow 0.2s, opacity 0.2s;
          box-shadow: 0 4px 20px rgba(52, 211, 153, 0.22);
        }
        .ff-submit-btn:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 8px 28px rgba(52, 211, 153, 0.34);
        }
        .ff-submit-btn:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }
        .ff-alert-err {
          background: rgba(243, 49, 49, 0.1);
          border: 1px solid rgba(243, 49, 49, 0.3);
          color: #FCA5A5;
          padding: 10px 13px;
          border-radius: 8px;
          font-size: 13px;
          margin-bottom: 14px;
        }
        .ff-alert-info {
          background: rgba(1, 255, 166, 0.08);
          border: 1px solid rgba(1, 255, 166, 0.25);
          color: #99F6E4;
          padding: 10px 13px;
          border-radius: 8px;
          font-size: 12.5px;
          margin-bottom: 14px;
        }

        /* ── Right Showcase Card ── */
        .ff-login-showcase {
          background: linear-gradient(180deg, #0D0E12 0%, #090A0D 100%);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 20px;
          padding: 46px 0 0 46px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          overflow: hidden;
          position: relative;
          min-height: 600px;
        }
        .ff-showcase-copy {
          padding-right: 46px;
          margin-bottom: 32px;
        }
        .ff-showcase-eyebrow {
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: #3FE0A8;
          margin-bottom: 12px;
        }
        .ff-showcase-h2 {
          font-size: clamp(26px, 2.5vw, 36px);
          font-weight: 700;
          letter-spacing: -0.025em;
          line-height: 1.15;
          color: #FFFFFF;
          margin: 0 0 12px 0;
        }
        .ff-showcase-sub {
          font-size: 15px;
          line-height: 1.55;
          color: #8A8D93;
          max-width: 440px;
          margin: 0;
        }

        /* ── Embedded Dashboard Window Mockup ── */
        .ff-mockup-window {
          background: #060708;
          border-top: 1px solid rgba(255, 255, 255, 0.1);
          border-left: 1px solid rgba(255, 255, 255, 0.1);
          border-top-left-radius: 14px;
          padding: 14px 16px 0 16px;
          flex: 1;
          display: flex;
          flex-direction: column;
          box-shadow: 0 24px 60px rgba(0, 0, 0, 0.7);
        }
        .ff-mockup-dots {
          display: flex;
          gap: 6px;
          padding-bottom: 12px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.06);
          margin-bottom: 12px;
        }
        .ff-mockup-dots span {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.18);
        }
        .ff-mockup-body {
          display: grid;
          grid-template-columns: 128px 1fr;
          gap: 14px;
          flex: 1;
        }
        .ff-mockup-side {
          border-right: 1px solid rgba(255, 255, 255, 0.06);
          padding-right: 10px;
          font-size: 10px;
          color: #6B7280;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .ff-mockup-side-sec {
          font-size: 8.5px;
          letter-spacing: 0.08em;
          color: #4B5563;
          margin-top: 6px;
          text-transform: uppercase;
        }
        .ff-mockup-side-item {
          padding: 4px 7px;
          border-radius: 6px;
          white-space: nowrap;
        }
        .ff-mockup-side-item.active {
          background: linear-gradient(180deg, #0b0b0b 0%, #0a1a14 45%, #0b3d2b 100%);
          color: #FFFFFF;
          border: 1px solid rgba(255, 255, 255, 0.14);
        }
        .ff-mockup-main {
          display: flex;
          flex-direction: column;
          gap: 10px;
          padding-right: 12px;
        }
        .ff-mockup-card {
          background: rgba(255, 255, 255, 0.025);
          border: 1px solid rgba(255, 255, 255, 0.07);
          border-radius: 10px;
          padding: 12px 14px;
        }
        .ff-mockup-card-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 10px;
          font-size: 11px;
          font-weight: 600;
          color: #E5E7EB;
        }
        .ff-mockup-pills {
          display: flex;
          background: rgba(255, 255, 255, 0.05);
          border-radius: 99px;
          padding: 2px;
          gap: 2px;
          font-size: 8.5px;
        }
        .ff-mockup-pills span {
          padding: 3px 8px;
          border-radius: 99px;
          color: #9CA3AF;
        }
        .ff-mockup-pills span.on {
          background: #FFFFFF;
          color: #000000;
          font-weight: 600;
        }
        .ff-mockup-kpis {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 10px;
        }
        .ff-mockup-kpi-l {
          font-size: 7.5px;
          color: #6B7280;
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }
        .ff-mockup-kpi-v {
          font-size: 11px;
          font-weight: 700;
          color: #FFFFFF;
          margin-top: 2px;
        }
        .ff-mockup-bars {
          display: flex;
          align-items: flex-end;
          gap: 14px;
          height: 76px;
          padding-top: 12px;
          position: relative;
        }
        .ff-mockup-bar {
          flex: 1;
          border-radius: 6px 6px 0 0;
          background: linear-gradient(180deg, rgba(1, 255, 166, 0.25) 0%, rgba(1, 255, 166, 0.06) 100%);
        }
        .ff-mockup-bar.hi {
          background: linear-gradient(180deg, #4FE3B5 0%, #10B981 100%);
          box-shadow: 0 0 22px rgba(1, 255, 166, 0.28);
        }
        .ff-mockup-tooltip {
          position: absolute;
          right: 26%;
          top: 6px;
          background: #14161A;
          border: 1px solid rgba(255, 255, 255, 0.14);
          border-radius: 6px;
          padding: 4px 8px;
          font-size: 9px;
          color: #FFFFFF;
          box-shadow: 0 8px 20px rgba(0, 0, 0, 0.6);
        }
        @media (max-width: 960px) {
          .ff-login-grid { grid-template-columns: 1fr; }
          .ff-login-showcase { display: none; }
        }
      `}</style>

      {/* Top Brand Bar */}
      <header className="ff-login-topbar">
        <div className="ff-login-brand">
          <BrandMark size={30} />
          <div className="ff-login-wordmark">
            <strong>TRADE</strong><span>.JOURNAL</span>
          </div>
        </div>
        {onBack && (
          <button type="button" className="ff-login-back" onClick={onBack}>
            ← Back to Website
          </button>
        )}
      </header>

      {/* Main Split Grid */}
      <div className="ff-login-grid">
        {/* Left Auth Column */}
        <div className="ff-login-left">
          <div className="ff-login-form-wrap">
            <h1 className="ff-login-title">
              {mode === 'login' && 'Welcome Back'}
              {mode === 'register' && 'Create Account'}
              {mode === '2fa' && 'Two-Factor Auth'}
            </h1>
            <p className="ff-login-sub">
              {mode === 'login' && 'Welcome back! Please enter your details.'}
              {mode === 'register' && 'Set up your personal Trade.Journal workspace.'}
              {mode === '2fa' && 'Enter the 6-digit code from your authenticator app.'}
            </p>

            {/* Login Mode */}
            {mode === 'login' && (
              <form onSubmit={handleLogin}>
                <div className="ff-oauth-row">
                  {googleClientId ? (
                    <GoogleBoundary
                      fallback={
                        <button
                          type="button"
                          className="ff-oauth-btn"
                          onClick={() => setInfoNote('Google SSO unavailable right now — please sign in with username.')}
                        >
                          Google
                        </button>
                      }
                    >
                      <div className="ff-google-slot">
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
                      className="ff-oauth-btn"
                      onClick={() =>
                        setInfoNote('Google SSO activates once GOOGLE_CLIENT_ID is set in backend .env. Use username & password below.')
                      }
                    >
                      <svg viewBox="0 0 24 24" width="16" height="16">
                        <path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z" />
                      </svg>
                      Google
                    </button>
                  )}

                  <button
                    type="button"
                    className="ff-oauth-btn"
                    onClick={() => {
                      setMode('register');
                      resetForm();
                    }}
                  >
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                      <circle cx="8.5" cy="7" r="4" />
                      <line x1="20" y1="8" x2="20" y2="14" />
                      <line x1="23" y1="11" x2="17" y2="11" />
                    </svg>
                    Sign Up
                  </button>
                </div>

                <div className="ff-or-divider">or</div>

                <div className="ff-field">
                  <label htmlFor="login-username">Username</label>
                  <input
                    id="login-username"
                    type="text"
                    className="ff-input"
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

                <div className="ff-field">
                  <label htmlFor="login-password">Password</label>
                  <div className="ff-input-box">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      className="ff-input"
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
                      className="ff-eye-btn"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword((s) => !s)}
                    >
                      <EyeIcon open={showPassword} />
                    </button>
                  </div>
                </div>

                <div className="ff-form-row-end">
                  <button
                    type="button"
                    className="ff-mint-link"
                    style={{ color: '#8A8D93' }}
                    onClick={() => {
                      setMode('register');
                      resetForm();
                    }}
                  >
                    Create account
                  </button>
                  <button
                    type="button"
                    className="ff-mint-link"
                    onClick={() =>
                      setInfoNote('Passwords are managed by your admin or via ADMIN_PASSWORD in backend .env.')
                    }
                  >
                    Forgot Password?
                  </button>
                </div>

                {error && <div className="ff-alert-err">{error}</div>}
                {infoNote && <div className="ff-alert-info">{infoNote}</div>}

                <button
                  type="submit"
                  id="login-submit-btn"
                  className="ff-submit-btn"
                  disabled={loading || !username || !password}
                >
                  {loading ? 'Authenticating...' : 'Sign in'}
                </button>
              </form>
            )}

            {/* Register Mode */}
            {mode === 'register' && (
              <form onSubmit={handleRegister}>
                <div className="ff-field">
                  <label htmlFor="register-username">Username</label>
                  <input
                    id="register-username"
                    type="text"
                    className="ff-input"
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

                <div className="ff-field">
                  <label htmlFor="register-email">Email</label>
                  <input
                    id="register-email"
                    type="email"
                    className="ff-input"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setError('');
                    }}
                    placeholder="Enter your email"
                    disabled={loading}
                  />
                </div>

                <div className="ff-field">
                  <label htmlFor="register-password">Password</label>
                  <div className="ff-input-box">
                    <input
                      id="register-password"
                      type={showPassword ? 'text' : 'password'}
                      className="ff-input"
                      style={{ paddingRight: '42px' }}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setError('');
                      }}
                      placeholder="Create a password"
                      disabled={loading}
                    />
                    <button
                      type="button"
                      className="ff-eye-btn"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword((s) => !s)}
                    >
                      <EyeIcon open={showPassword} />
                    </button>
                  </div>
                  <PasswordStrength password={password} />
                </div>

                <div className="ff-field">
                  <label htmlFor="register-confirm">Confirm Password</label>
                  <div className="ff-input-box">
                    <input
                      id="register-confirm"
                      type={showConfirm ? 'text' : 'password'}
                      className="ff-input"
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
                      className="ff-eye-btn"
                      aria-label={showConfirm ? 'Hide password' : 'Show password'}
                      onClick={() => setShowConfirm((s) => !s)}
                    >
                      <EyeIcon open={showConfirm} />
                    </button>
                  </div>
                  {confirmPassword && password !== confirmPassword && (
                    <span style={{ fontSize: '12px', color: '#F33131', marginTop: '5px', display: 'block' }}>
                      Passwords do not match
                    </span>
                  )}
                </div>

                <div className="ff-form-row-end">
                  <span style={{ fontSize: '12.5px', color: '#8A8D93' }}>Already registered?</span>
                  <button
                    type="button"
                    className="ff-mint-link"
                    onClick={() => {
                      setMode('login');
                      resetForm();
                    }}
                  >
                    Back to Sign in
                  </button>
                </div>

                {error && <div className="ff-alert-err">{error}</div>}

                <button
                  type="submit"
                  id="register-submit-btn"
                  className="ff-submit-btn"
                  disabled={loading || !username || !email || !password || password !== confirmPassword}
                >
                  {loading ? 'Creating Account...' : 'Create Account'}
                </button>
              </form>
            )}

            {/* 2FA Mode */}
            {mode === '2fa' && (
              <form onSubmit={handle2FA}>
                <div className="ff-field">
                  <label htmlFor="totp-input">Authenticator Code</label>
                  <input
                    id="totp-input"
                    type="text"
                    maxLength={6}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="one-time-code"
                    className="ff-input"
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

                {error && <div className="ff-alert-err">{error}</div>}

                <button
                  type="submit"
                  id="totp-submit-btn"
                  className="ff-submit-btn"
                  disabled={loading || totpCode.length !== 6}
                >
                  {loading ? 'Verifying...' : 'Verify & Sign in'}
                </button>

                <div style={{ textAlign: 'center', marginTop: '18px' }}>
                  <button
                    type="button"
                    className="ff-mint-link"
                    style={{ color: '#8A8D93' }}
                    onClick={() => {
                      setMode('login');
                      resetForm();
                    }}
                  >
                    ← Back to login
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Right Showcase Panel (Matches Uploaded Mockup) */}
        <div className="ff-login-showcase">
          <div className="ff-showcase-copy">
            <div className="ff-showcase-eyebrow">THE TRADE.JOURNAL PLATFORM</div>
            <h2 className="ff-showcase-h2">Your trading desk, reimagined.</h2>
            <p className="ff-showcase-sub">
              Live MT5 analytics, AI discipline enforcement and session forensics in one dashboard, on desktop and mobile.
            </p>
          </div>

          <div className="ff-mockup-window" aria-hidden="true">
            <div className="ff-mockup-dots">
              <span />
              <span />
              <span />
            </div>

            <div className="ff-mockup-body">
              {/* Mock Sidebar */}
              <div className="ff-mockup-side">
                <div className="ff-mockup-side-item active">Home</div>
                <div className="ff-mockup-side-item">Positions</div>
                <div className="ff-mockup-side-item">MT5 Accounts</div>
                <div className="ff-mockup-side-sec">ANALYTICS</div>
                <div className="ff-mockup-side-item">Account Analysis</div>
                <div className="ff-mockup-side-item">AI Coach</div>
                <div className="ff-mockup-side-item">Chart Vision</div>
                <div className="ff-mockup-side-sec">DISCIPLINE</div>
                <div className="ff-mockup-side-item">Rule Engine</div>
                <div className="ff-mockup-side-item">48H Locker</div>
                <div className="ff-mockup-side-sec">HELP</div>
                <div className="ff-mockup-side-item">Settings</div>
              </div>

              {/* Mock Dashboard */}
              <div className="ff-mockup-main">
                <div className="ff-mockup-card">
                  <div className="ff-mockup-card-head">
                    <span>Account Overview</span>
                    <div className="ff-mockup-pills">
                      <span className="on">Line Chart</span>
                      <span>Bar Chart</span>
                    </div>
                  </div>
                  <div className="ff-mockup-kpis">
                    <div>
                      <div className="ff-mockup-kpi-l">Account Balance</div>
                      <div className="ff-mockup-kpi-v">$99,949.70</div>
                    </div>
                    <div>
                      <div className="ff-mockup-kpi-l">Equity</div>
                      <div className="ff-mockup-kpi-v">$100,488.58</div>
                    </div>
                    <div>
                      <div className="ff-mockup-kpi-l">Average Win</div>
                      <div className="ff-mockup-kpi-v">$321.16</div>
                    </div>
                    <div>
                      <div className="ff-mockup-kpi-l">Win Ratio</div>
                      <div className="ff-mockup-kpi-v">61.58%</div>
                    </div>
                  </div>
                  <svg viewBox="0 0 360 88" style={{ width: '100%', height: '84px', display: 'block' }}>
                    <defs>
                      <linearGradient id="ffLoginChart" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#01FFA6" stopOpacity="0.28" />
                        <stop offset="100%" stopColor="#01FFA6" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M0 74 L24 68 L48 71 L74 52 L100 56 L124 44 L148 49 L172 32 L198 37 L224 26 L252 34 L278 19 L306 25 L334 12 L360 16"
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                    <path
                      d="M0 74 L24 68 L48 71 L74 52 L100 56 L124 44 L148 49 L172 32 L198 37 L224 26 L252 34 L278 19 L306 25 L334 12 L360 16 L360 88 L0 88 Z"
                      fill="url(#ffLoginChart)"
                    />
                  </svg>
                </div>

                <div className="ff-mockup-card" style={{ paddingBottom: 0 }}>
                  <div className="ff-mockup-card-head" style={{ marginBottom: 4 }}>
                    <span>Currency Volume</span>
                  </div>
                  <div className="ff-mockup-bars">
                    <div className="ff-mockup-bar" style={{ height: '32%' }} />
                    <div className="ff-mockup-bar" style={{ height: '48%' }} />
                    <div className="ff-mockup-bar" style={{ height: '40%' }} />
                    <div className="ff-mockup-bar hi" style={{ height: '82%' }} />
                    <div className="ff-mockup-bar" style={{ height: '55%' }} />
                    <div className="ff-mockup-tooltip">
                      <div style={{ fontWeight: 700 }}>$30,154.00</div>
                      <div style={{ color: '#3FE0A8', fontSize: '8px' }}>XAUUSD · 42 lots</div>
                    </div>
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
