import { useState, useEffect, useMemo, useCallback, lazy, Suspense, useRef } from 'react';
import { useDashboard, useLiveData } from './hooks';
import { Sidebar } from './components/Sidebar';
import { StatCard } from './components/StatCard';
import { ScoreGauge } from './components/ScoreGauge';
import { AlertFeed } from './components/AlertFeed';
import { TradesTable } from './components/TradesTable';
import { AIPanel } from './components/AIPanel';
import { LoginPage } from './components/LoginPage';
import { LandingPage } from './components/LandingPage';
import { MorningRitual } from './components/MorningRitual';
import { PreTradeGate } from './components/PreTradeGate';
import { PostTradeReflection } from './components/PostTradeReflection';
import { DashboardHome } from './components/DashboardHome';

import { applyThemePreset, applyBgPreset, applyAccentPreset, applyTextPreset } from './utils/theme';
import { api, authApi } from './api';

// ── Lazy-load heavy page components ──────────────────────────────────
// These are only fetched from the server when the user first navigates
// to that page, keeping the initial JS bundle lean.
const SettingsPage    = lazy(() => import('./components/SettingsPage').then(m => ({ default: m.SettingsPage })));
const HistoryPage     = lazy(() => import('./components/HistoryPage').then(m => ({ default: m.HistoryPage })));
const ChartVisionPage = lazy(() => import('./components/ChartVisionPage').then(m => ({ default: m.ChartVisionPage })));
const AccountAnalysis = lazy(() => import('./components/AccountAnalysis').then(m => ({ default: m.AccountAnalysis })));
const MT5AccountsPage = lazy(() => import('./components/MT5AccountsPage').then(m => ({ default: m.MT5AccountsPage })));
const AdminPage       = lazy(() => import('./components/AdminPage').then(m => ({ default: m.AdminPage })));
const OnboardingWizard = lazy(() => import('./components/OnboardingWizard').then(m => ({ default: m.OnboardingWizard })));

// Fallback shown while a lazy chunk is loading
function PageLoader() {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      minHeight: '60vh', color: 'var(--text-2)', fontFamily: 'var(--mono)',
      fontSize: '0.82rem', gap: '10px',
    }}>
      <div className="loading-overlay-spinner" style={{ width: 20, height: 20 }} />
      Loading…
    </div>
  );
}

function App() {
  const [page, setPage] = useState('dashboard');
  const dash = useDashboard();  // lightweight: health + loading status only
  const live = useLiveData();   // WebSocket: positions, account, discipline, stats — everything

  // ── Theme (preset-based — defaults to LandingPage Editorial palette) ─
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('tj-preset') || localStorage.getItem('tj-theme');
    return !saved || saved === 'fundedfirm' ? 'landing' : saved;
  });
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarHidden, setSidebarHidden] = useState(
    () => localStorage.getItem('tj-sidebar-hidden') === 'true'
  );

  const toggleSidebarHidden = useCallback(() => {
    setSidebarHidden((prev) => {
      const next = !prev;
      localStorage.setItem('tj-sidebar-hidden', String(next));
      return next;
    });
  }, []);

  // Apply theme once on mount and whenever it changes (single effect, no duplicate)
  useEffect(() => {
    applyThemePreset(theme);
    localStorage.setItem('tj-preset', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => setTheme(prev => {
    if (prev === 'light') return 'landing';
    return 'light';
  }), []);

  // ── Authentication ────────────────────────────────────────────────
  // Health check confirms whether auth is required and validates saved token
  const [isAuthenticated, setIsAuthenticated] = useState(
    () => Boolean(localStorage.getItem('tj-auth-token'))
  );

  useEffect(() => {
    const handleAuthExpired = () => setIsAuthenticated(false);
    window.addEventListener('auth-expired', handleAuthExpired);

    api.health().then(health => {
      if (!health.auth_required) {
        setIsAuthenticated(true);
      } else if (localStorage.getItem('tj-auth-token')) {
        api.getSettings()
          .then(() => setIsAuthenticated(true))
          .catch(() => {
            localStorage.removeItem('tj-auth-token');
            setIsAuthenticated(false);
          });
      } else {
        setIsAuthenticated(false);
      }
    }).catch(() => { /* Backend unreachable — keep current auth state */ });

    return () => window.removeEventListener('auth-expired', handleAuthExpired);
  }, []);

  // ── Current user ──────────────────────────────────────────────────
  const [currentUser, setCurrentUser] = useState(null);

  const fetchCurrentUser = useCallback(() => {
    if (localStorage.getItem('tj-auth-token')) {
      authApi.getMe().then(setCurrentUser).catch(() => setCurrentUser(null));
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) fetchCurrentUser();
  }, [isAuthenticated, fetchCurrentUser]);

  const handleLogout = useCallback(async () => {
    try { await authApi.logout(); } catch {}
    localStorage.removeItem('tj-auth-token');
    setIsAuthenticated(false);
    setCurrentUser(null);
  }, []);

  // ── Morning Ritual gate ──────────────────────────────────────────
  const [ritualRequired, setRitualRequired] = useState(false);
  const [ritualSettings, setRitualSettings] = useState(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    api.getRitual().then(r => {
      if (!r.completed) setRitualRequired(true);
    }).catch(() => {});
    api.getSettings().then(s => setRitualSettings(s)).catch(() => {});
  }, [isAuthenticated]);

  // ── Onboarding / MT5 Connector state ──────────────────────────────
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingDismissed, setOnboardingDismissed] = useState(
    () => localStorage.getItem('tj-onboarding-dismissed') === 'true'
  );
  const [syncToken, setSyncToken] = useState('');
  const [syncStatus, setSyncStatus] = useState({ connected: false, last_sync: null });
  const [appConfig, setAppConfig] = useState({});

  useEffect(() => {
    if (!isAuthenticated) return;
    // Fetch config, sync token, and sync status
    api.getConfig().then(setAppConfig).catch(() => {});
    api.getSyncToken().then(data => {
      setSyncToken(data.sync_token || '');
      // If no sync token and no trades, show onboarding
      if (!data.has_token && !onboardingDismissed) {
        setShowOnboarding(true);
      }
    }).catch(() => {});
    api.getSyncStatus().then(data => {
      setSyncStatus(data);
    }).catch(() => {});
  }, [isAuthenticated, onboardingDismissed]);

  // ── Session & 1-Click Connection Handlers ─────────────────────────
  const [sessionStarting, setSessionStarting] = useState(false);
  const [sessionMessage, setSessionMessage]   = useState('');
  const hasDownloadedBefore = Boolean(
    localStorage.getItem('tj-connector-downloaded') === 'true' || syncToken
  );

  const handleStartSession = useCallback(async () => {
    setSessionStarting(true);
    setSessionMessage('Connecting to MT5...');
    const activeMode = appConfig.mt5_mode || dash.mt5Mode;

    try {
      // 1. In local desktop mode, connect directly via the FastAPI backend
      if (activeMode === 'local') {
        const res = await api.startSession();
        if (res && (res.status === 'connected' || res.mt5_connected)) {
          setSessionMessage('✅ MT5 Connected successfully!');
          setTimeout(() => {
            setSessionStarting(false);
            setSessionMessage('');
            dash.refresh();
          }, 1500);
          return;
        }
        setSessionMessage(`⚠️ ${res?.detail || 'Could not connect MT5. Check terminal installation or Force Open.'}`);
        setTimeout(() => {
          setSessionStarting(false);
          setSessionMessage('');
          dash.refresh();
        }, 4500);
        return;
      }

      // 2. Sync mode: check local connector HTTP bridge (127.0.0.1:18500) first
      const localPing = await api.pingLocalConnector();
      if (localPing && localPing.ok) {
        setSessionMessage('Local agent active! Launching MT5...');
        if (syncToken) {
          await api.syncTokenToLocalConnector(syncToken, window.location.origin);
        }
        await api.startLocalSession({ sync_token: syncToken, backend_url: window.location.origin });
        await api.startSession();
        setTimeout(() => {
          setSessionStarting(false);
          setSessionMessage('');
          dash.refresh();
        }, 2000);
        return;
      }

      // 3. Try backend WS relay in case agent WebSocket is open even if 18500 wasn't reachable
      try {
        const res = await api.startSession();
        if (res && res.status === 'session_starting') {
          setSessionMessage('Signal sent to your PC connector...');
          setTimeout(() => {
            setSessionStarting(false);
            setSessionMessage('');
            dash.refresh();
          }, 2500);
          return;
        }
      } catch (_) {}

      // 4. Launch via registered Windows protocol handler (tjconnector://start)
      setSessionMessage('Launching MT5 Connector on your PC...');
      api.launchConnectorProtocol(syncToken, window.location.origin);

      // Poll port 18500 for up to 6 seconds to detect the newly started connector
      let detected = false;
      for (let attempt = 1; attempt <= 6; attempt++) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        const ping = await api.pingLocalConnector();
        if (ping && ping.ok) {
          detected = true;
          setSessionMessage('Connector detected! Connecting MT5...');
          if (syncToken) {
            await api.syncTokenToLocalConnector(syncToken, window.location.origin);
          }
          await api.startLocalSession({ sync_token: syncToken, backend_url: window.location.origin });
          await api.startSession();
          break;
        }
      }

      if (detected) {
        setTimeout(() => {
          setSessionStarting(false);
          setSessionMessage('');
          dash.refresh();
        }, 2000);
      } else {
        setSessionMessage('Connector not running — use "First Time Setup" to download and start run_connector.bat.');
        setTimeout(() => {
          setSessionStarting(false);
          setSessionMessage('');
          dash.refresh();
        }, 4500);
      }
    } catch (err) {
      console.error('Session start error:', err);
      setSessionMessage(`⚠️ ${err?.message || 'Could not start MT5 connection.'}`);
      setTimeout(() => {
        setSessionStarting(false);
        setSessionMessage('');
      }, 4000);
    }
  }, [dash, appConfig.mt5_mode, syncToken]);

  // ── Pre-Trade Gate ────────────────────────────────────────────────
  const [preTradeGateOpen, setPreTradeGateOpen] = useState(false);
  const preTradeCallbackRef = useRef(null);

  // Expose a global hook for the MT5 access panel to trigger the gate
  useEffect(() => {
    window.__openPreTradeGate = (callback) => {
      preTradeCallbackRef.current = callback;
      setPreTradeGateOpen(true);
    };
    return () => { window.__openPreTradeGate = null; };
  }, []);

  // ── Post-Trade Reflection ────────────────────────────────────────
  const [reflectionTrade, setReflectionTrade] = useState(null);
  const prevClosedTicketsRef = useRef(new Set());

  // Detect newly closed trades via position count drop + historyUpdatedCounter
  useEffect(() => {
    if (!isAuthenticated) return;
    // Check recent closed positions from history
    api.todayDeals().then(deals => {
      if (!Array.isArray(deals)) return;
      // Find the most recent closed deal that hasn't been reflected on
      const reflected = JSON.parse(localStorage.getItem('tj-reflected-tickets') || '[]');
      const pending = deals.find(d => d.entry === 1 && !reflected.includes(String(d.ticket)));
      if (pending) {
        setReflectionTrade(pending);
      }
    }).catch(() => {});
  }, [live.historyUpdatedCounter, isAuthenticated]);

  const handleReflectionDone = useCallback((ticket) => {
    const reflected = JSON.parse(localStorage.getItem('tj-reflected-tickets') || '[]');
    reflected.push(String(ticket));
    localStorage.setItem('tj-reflected-tickets', JSON.stringify(reflected.slice(-100)));
    setReflectionTrade(null);
  }, []);

  // ── Derived data (memoised — recalculates only when source changes) ─
  const positions     = live.positions;
  const account       = live.account;
  const isConnectorActive = Boolean(
    live.connectorConnected ||
    ((appConfig.mt5_mode || dash.mt5Mode) === 'local') ||
    syncStatus.connector_connected ||
    syncStatus.connected
  );
  const isMt5Active = Boolean(
    live.mt5Connected ||
    ((appConfig.mt5_mode || dash.mt5Mode) === 'local' && (live.connected || dash.mt5Connected))
  );
  const mt5Connected  = isMt5Active;
  const lockReason    = live.lockReason || syncStatus.lock_reason || '';
  const isRuleLocked  = Boolean(
    live.mt5Status === 'locked' ||
    live.mt5Status === 'out_of_session' ||
    live.mt5Status === 'rule_violated' ||
    live.mt5Access?.enforce_close_active
  );
  const isLockedOrOutOfSession = isConnectorActive && !isMt5Active && isRuleLocked;
  const isMt5DisconnectedOnly = !isMt5Active && !isRuleLocked;
  const stats         = live.dailyStats  || {};
  const journalStats  = live.journalStats || null;

  const alertCount = useMemo(
    () => live.discipline?.alerts?.length || 0,
    [live.discipline?.alerts]
  );

  const score = useMemo(
    () => live.discipline?.score ?? 100,
    [live.discipline?.score]
  );

  const violationsPopup = useMemo(
    () => live.discipline?.violations_popup || [],
    [live.discipline?.violations_popup]
  );

  // ── Violation popup dismissal ────────────────────────────────────
  const [popupDismissed, setPopupDismissed] = useState(false);
  const [lastViolationKey, setLastViolationKey] = useState('');

  const violationKey = useMemo(
    () => violationsPopup.map(v => v.rule).sort().join(','),
    [violationsPopup]
  );

  useEffect(() => {
    if (violationKey !== lastViolationKey) {
      setPopupDismissed(false);
      setLastViolationKey(violationKey);
    }
  }, [violationKey, lastViolationKey]);

  // ── Landing / Login gate ────────────────────────────────────────
  const [showLanding, setShowLanding] = useState(true);

  if (showLanding) {
    return <LandingPage onGetStarted={() => setShowLanding(false)} />;
  }

  if (!isAuthenticated) {
    return <LoginPage onLogin={() => setIsAuthenticated(true)} onBack={() => setShowLanding(true)} />;
  }

  if (ritualRequired) {
    return <MorningRitual settings={ritualSettings} onComplete={() => setRitualRequired(false)} />;
  }

  if (showOnboarding && !onboardingDismissed && appConfig.mt5_mode === 'sync') {
    return (
      <Suspense fallback={<PageLoader />}>
        <OnboardingWizard
          syncToken={syncToken}
          isConnected={syncStatus.connected}
          onComplete={() => {
            setShowOnboarding(false);
            localStorage.setItem('tj-onboarding-dismissed', 'true');
            setOnboardingDismissed(true);
          }}
          onSkip={() => {
            setShowOnboarding(false);
            localStorage.setItem('tj-onboarding-dismissed', 'true');
            setOnboardingDismissed(true);
          }}
        />
      </Suspense>
    );
  }

  return (
    <div className={`app-layout ${sidebarHidden ? 'sidebar-hidden' : ''}`}>
      <Sidebar
        activePage={page}
        onNavigate={setPage}
        mt5Connected={mt5Connected}
        aiAvailable={dash.aiAvailable}
        alertCount={alertCount}
        theme={theme}
        onToggleTheme={toggleTheme}
        currentUser={currentUser}
        onLogout={handleLogout}
        onShowLanding={() => setShowLanding(true)}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        hidden={sidebarHidden}
        onToggleHide={toggleSidebarHidden}
      />

      {sidebarHidden && (
        <button
          type="button"
          className="tj-show-sidebar-btn"
          onClick={toggleSidebarHidden}
          title="Show menu"
          aria-label="Show sidebar menu"
          id="sidebar-show-btn"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <line x1="9" y1="3" x2="9" y2="21" />
            <polyline points="13 9 16 12 13 15" />
          </svg>
          <span>Menu</span>
        </button>
      )}

      {mobileNavOpen && (
        <div
          className="tj-mobile-backdrop"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      <main className="main-content">
        <button
          type="button"
          className="tj-mobile-nav-trigger"
          onClick={() => setMobileNavOpen((v) => !v)}
          aria-label="Open menu"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>
        {/* ===== Pre-Trade Gate Modal ===== */}
        {preTradeGateOpen && (
          <PreTradeGate
            onSubmit={(entry, moodFlagged) => {
              setPreTradeGateOpen(false);
              if (preTradeCallbackRef.current) {
                preTradeCallbackRef.current(true, moodFlagged);
                preTradeCallbackRef.current = null;
              }
            }}
            onCancel={() => {
              setPreTradeGateOpen(false);
              if (preTradeCallbackRef.current) {
                preTradeCallbackRef.current(false, false);
                preTradeCallbackRef.current = null;
              }
            }}
          />
        )}

        {/* ===== Post-Trade Reflection Modal ===== */}
        {reflectionTrade && (
          <PostTradeReflection
            trade={reflectionTrade}
            onSubmit={() => handleReflectionDone(reflectionTrade?.ticket)}
            onSkip={() => handleReflectionDone(reflectionTrade?.ticket)}
          />
        )}

        {/* ===== Violations Popup Modal ===== */}
        {page === 'dashboard' && violationsPopup.length > 0 && !popupDismissed && (
          <div className="violation-overlay" onClick={() => setPopupDismissed(true)}>
            <div className="violation-modal" onClick={(e) => e.stopPropagation()}>
              <div className="violation-modal-header">
                <div className="violation-modal-icon">
                  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                    <line x1="12" y1="9" x2="12" y2="13"/>
                    <line x1="12" y1="17" x2="12.01" y2="17"/>
                  </svg>
                </div>
                <h2>⚠️ Rule Violation{violationsPopup.length > 1 ? 's' : ''} Detected</h2>
                <button className="violation-close" onClick={() => setPopupDismissed(true)}>✕</button>
              </div>
              <div className="violation-modal-body">
                {violationsPopup.map((v, i) => (
                  <div key={i} className={`violation-item violation-${v.severity}`}>
                    <div className="violation-item-title">{v.title}</div>
                    <div className="violation-item-detail">{v.detail}</div>
                    <div className="violation-item-action">{v.action}</div>
                  </div>
                ))}
              </div>
              <div className="violation-modal-footer">
                <div className="violation-reminder">
                  <strong>Remember:</strong> Discipline is the edge. Every violation erodes your consistency.
                  Protect your capital — trade only within your rules.
                </div>
                <button className="violation-dismiss-btn" onClick={() => setPopupDismissed(true)}>
                  I Understand — Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ----------------------------- Dashboard ----------------------------- */}
        {page === 'dashboard' && (
          <DashboardHome
            account={account}
            positions={positions}
            stats={stats}
            journalStats={journalStats}
            analytics={live.analytics}
            discipline={live.discipline}
            mt5Access={live.mt5Access}
            score={score}
            isConnectorActive={isConnectorActive}
            isMt5Active={isMt5Active}
            isRuleLocked={isRuleLocked}
            lockReason={lockReason}
            sessionStarting={sessionStarting}
            sessionMessage={sessionMessage}
            wsStatus={live.wsStatus}
            mt5Mode={appConfig.mt5_mode || dash.mt5Mode}
            onStartSession={handleStartSession}
            onOpenOnboarding={() => {
              setOnboardingDismissed(false);
              localStorage.removeItem('tj-onboarding-dismissed');
              setShowOnboarding(true);
            }}
            onRefresh={dash.refresh}
          />
        )}

        {/* ----------------------------- Trades ----------------------------- */}
        {page === 'trades' && (
          <div>
            <div className="page-header">
              <h2>Active Trades</h2>
              <div className={`ws-indicator ${live.wsStatus}`}>
                <span className="ws-dot" />
                <span className="ws-label">{live.wsStatus === 'open' ? '1s LIVE' : '2s POLL'}</span>
              </div>
            </div>
            <div className="card">
              <TradesTable positions={positions} />
            </div>
            {account && (
              <div className="stats-grid" style={{ marginTop: 'var(--space-xl)' }}>
                <StatCard title="Balance" value={`$${account.balance.toLocaleString()}`} type="neutral" />
                <StatCard title="Equity" value={`$${account.equity.toLocaleString()}`} type={account.profit >= 0 ? 'profit' : 'loss'} />
                <StatCard title="Margin" value={`$${account.margin.toLocaleString()}`} type="neutral" />
                <StatCard title="Free Margin" value={`$${account.free_margin.toLocaleString()}`} type="neutral" />
                <StatCard title="Leverage" value={`1:${account.leverage}`} type="neutral" />
                <StatCard title="Floating P&L" value={`${account.profit >= 0 ? '+' : ''}${account.profit?.toFixed(2)}`} type={account.profit >= 0 ? 'profit' : 'loss'} />
              </div>
            )}
          </div>
        )}

        {/* ----------------------------- History ----------------------------- */}
        {page === 'history' && (
          <Suspense fallback={<PageLoader />}>
            <HistoryPage mt5Connected={mt5Connected} historyUpdatedCounter={live.historyUpdatedCounter} />
          </Suspense>
        )}

        {/* ----------------------------- Account Analysis ----------------------------- */}
        {page === 'accountAnalysis' && (
          <div>
            <div className="page-header">
              <h2>Account Analysis</h2>
            </div>
            <Suspense fallback={<PageLoader />}>
              <AccountAnalysis analytics={live.analytics} account={account} />
            </Suspense>
          </div>
        )}

        {/* ----------------------------- Discipline ----------------------------- */}
        {page === 'discipline' && (
          <div>
            <div className="page-header">
              <h2>Discipline Monitor</h2>
            </div>

            <div className="content-grid">
              <div className="card">
                <div className="card-header">
                  <span className="card-title">Today's Score</span>
                </div>
                <ScoreGauge score={score} />
                <div style={{ textAlign: 'center', marginTop: 'var(--space-md)' }}>
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-2)', fontFamily: 'var(--mono)' }}>
                    {live.discipline?.total_violations || 0} violations detected
                  </span>
                </div>
              </div>

              <div className="card">
                <div className="card-header">
                  <span className="card-title">Session Breakdown</span>
                </div>
                {live.discipline?.session_stats?.length ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
                    {live.discipline.session_stats.map(s => (
                      <div
                        key={s.session_name}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '12px 14px',
                          borderRadius: 'var(--radius-m)',
                          background: s.within_limit ? 'var(--green-dim)' : 'var(--red-dim)',
                          border: `1px solid ${s.within_limit ? 'var(--green-border)' : 'var(--red-border)'}`,
                        }}
                      >
                        <span style={{ fontWeight: 600, color: 'var(--text-0)', textTransform: 'capitalize' }}>{s.session_name}</span>
                        <span style={{
                          fontWeight: 700,
                          fontFamily: 'var(--mono)',
                          color: s.within_limit ? 'var(--green)' : 'var(--red)',
                        }}>
                          {s.trade_count} trades
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <p>Session data will appear once you connect to MT5.</p>
                  </div>
                )}
              </div>
            </div>

            <div className="card" style={{ marginTop: 'var(--space-lg)' }}>
              <div className="card-header">
                <span className="card-title">All Alerts</span>
                <button className="btn btn-secondary" onClick={dash.refresh} id="refresh-alerts-btn">
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="23 4 23 10 17 10"/>
                    <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
                  </svg>
                  Refresh
                </button>
              </div>
              <AlertFeed alerts={live.discipline?.alerts || []} />
            </div>
          </div>
        )}

        {/* ----------------------------- AI Analysis ----------------------------- */}
        {page === 'analysis' && (
          <div>
            <div className="page-header">
              <h2>AI Trading Coach</h2>
            </div>
            <AIPanel aiAvailable={dash.aiAvailable} />
          </div>
        )}

        {/* ----------------------------- Chart Vision ----------------------------- */}
        {page === 'chartvision' && (
          <Suspense fallback={<PageLoader />}>
            <ChartVisionPage />
          </Suspense>
        )}

        {/* ----------------------------- Settings ----------------------------- */}
        {page === 'settings' && (
          <Suspense fallback={<PageLoader />}>
            <SettingsPage theme={theme} onToggleTheme={toggleTheme} currentUser={currentUser} onLogout={handleLogout} onUserUpdate={fetchCurrentUser} />
          </Suspense>
        )}

        {/* ----------------------------- MT5 Accounts ----------------------------- */}
        {page === 'mt5accounts' && (
          <Suspense fallback={<PageLoader />}>
            <MT5AccountsPage />
          </Suspense>
        )}

        {/* ----------------------------- Admin Panel ----------------------------- */}
        {page === 'admin' && currentUser?.role === 'admin' && (
          <Suspense fallback={<PageLoader />}>
            <AdminPage />
          </Suspense>
        )}

        {/* Loading overlay */}
        {dash.loading && (
          <div className="loading-overlay">
            <div className="loading-overlay-content">
              <div className="loading-overlay-spinner" />
              <p style={{ color: 'var(--text-2)', fontFamily: 'var(--mono)', fontSize: '0.82rem' }}>Connecting to MT5...</p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
