import { useState } from 'react';

/**
 * Sidebar — Compact icon rail with enlarged logo, hover tooltips, live indicators, and hide toggle.
 */

const icons = {
  dashboard: (
    <svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>
  ),
  trades: (
    <svg viewBox="0 0 24 24"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17" /><polyline points="16 7 22 7 22 13" /></svg>
  ),
  history: (
    <svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" /><polyline points="12 7 12 12 15.5 14" /></svg>
  ),
  discipline: (
    <svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
  ),
  analysis: (
    <svg viewBox="0 0 24 24"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" /></svg>
  ),
  accountAnalysis: (
    <svg viewBox="0 0 24 24"><path d="M18 20V10M12 20V4M6 20v-6" /></svg>
  ),
  chartvision: (
    <svg viewBox="0 0 24 24" fill="none"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" /></svg>
  ),
  mt5accounts: (
    <svg viewBox="0 0 24 24" fill="none"><path d="M12 2v6" /><path d="M9 4v4" /><path d="M15 4v4" /><path d="M7 8h10v3a5 5 0 0 1-10 0V8z" /><path d="M12 16v5" /></svg>
  ),
  settings: (
    <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>
  ),
  admin: (
    <svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>
  ),
};

export function Sidebar({
  activePage,
  onNavigate,
  mt5Connected,
  alertCount,
  currentUser,
  onLogout,
  onShowLanding,
  mobileOpen = false,
  onCloseMobile,
  hidden = false,
  onToggleHide,
}) {
  const [hoveredTip, setHoveredTip] = useState(null);

  const navItems = [
    {
      id: 'dashboard',
      label: 'Today',
      icon: 'dashboard',
      liveTag: mt5Connected ? 'LIVE' : 'STANDBY',
      liveTone: mt5Connected ? 'acid' : 'muted',
    },
    {
      id: 'trades',
      label: 'Positions',
      icon: 'trades',
      liveTag: mt5Connected ? 'LIVE' : undefined,
      liveTone: mt5Connected ? 'acid' : undefined,
    },
    {
      id: 'history',
      label: 'History',
      icon: 'history',
      liveTag: 'Log',
    },
    {
      id: 'discipline',
      label: 'Discipline',
      icon: 'discipline',
      badge: alertCount,
      liveTag: alertCount > 0 ? `${alertCount} alert${alertCount > 1 ? 's' : ''}` : 'Guard',
      liveTone: alertCount > 0 ? 'danger' : 'muted',
    },
    { id: 'analysis', label: 'AXIOM AI Coach', icon: 'analysis' },
    { id: 'accountAnalysis', label: 'Account Analysis', icon: 'accountAnalysis' },
    { id: 'chartvision', label: 'Chart Vision', icon: 'chartvision' },
    {
      id: 'mt5accounts',
      label: 'MT5 Accounts',
      icon: 'mt5accounts',
      liveTag: mt5Connected ? 'LIVE' : 'Connect',
      liveTone: mt5Connected ? 'acid' : 'amber',
    },
    { id: 'settings', label: 'Settings', icon: 'settings' },
  ];

  if (currentUser?.role === 'admin') {
    navItems.push({ id: 'admin', label: 'Admin', icon: 'admin' });
  }

  const handleSelect = (id) => {
    setHoveredTip(null);
    onNavigate(id);
    if (onCloseMobile) onCloseMobile();
  };

  const showTip = (e, label, liveTag, liveTone = 'muted') => {
    const rect = e.currentTarget.getBoundingClientRect();
    setHoveredTip({
      top: rect.top + rect.height / 2,
      label,
      liveTag,
      liveTone,
    });
  };

  const hideTip = () => setHoveredTip(null);

  return (
    <>
      <aside
        className={`sidebar tj-rail ${mobileOpen ? 'open' : ''} ${hidden ? 'desktop-hidden' : ''}`}
        id="sidebar"
        aria-hidden={hidden && !mobileOpen ? 'true' : undefined}
      >
        {/* Centered Enlarged Logo + Brand Wordmark -> navigates to Landing Page */}
        <div className="tj-rail-head">
          <button
            type="button"
            className="tj-rail-brand"
            onClick={() => {
              hideTip();
              if (onCloseMobile) onCloseMobile();
              if (onShowLanding) {
                onShowLanding();
              } else {
                handleSelect('dashboard');
              }
            }}
            aria-label="Trade.Journal"
          >
            <span className="tj-rail-logo-sq">
              <svg viewBox="0 0 24 24" className="tj-rail-logo-svg" aria-hidden="true">
                <line x1="7" y1="4.5" x2="7" y2="19.5" />
                <rect x="4" y="7.5" width="6" height="8" rx="1.2" />
                <line x1="17" y1="3.5" x2="17" y2="20.5" />
                <rect x="14" y="6.5" width="6" height="10" rx="1.2" />
              </svg>
              <span className={`tj-rail-logo-dot ${mt5Connected ? 'online' : ''}`} />
            </span>
            <span className="tj-rail-wordmark">
              Trade<span className="tj-rail-wordmark-dot">.</span>Journal
            </span>
          </button>
        </div>

        {/* Spaced Icon Navigation Rail */}
        <nav className="tj-rail-nav" aria-label="Primary navigation">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`tj-rail-btn ${activePage === item.id ? 'active' : ''}`}
              onClick={() => handleSelect(item.id)}
              onMouseEnter={(e) => showTip(e, item.label, item.liveTag, item.liveTone)}
              onMouseLeave={hideTip}
              onFocus={(e) => showTip(e, item.label, item.liveTag, item.liveTone)}
              onBlur={hideTip}
              id={`nav-${item.id}`}
              aria-label={item.label}
              aria-current={activePage === item.id ? 'page' : undefined}
            >
              <span className="tj-rail-icon">{icons[item.icon]}</span>
              <span className="tj-rail-mobile-label">{item.label}</span>
              {item.badge > 0 && <span className="tj-rail-badge" />}
            </button>
          ))}
        </nav>

        {/* Bottom Utility Actions (Hide + Sign out) */}
        <div className="tj-rail-foot">
          {onToggleHide && (
            <button
              type="button"
              className="tj-rail-btn"
              onClick={() => {
                hideTip();
                onToggleHide();
              }}
              onMouseEnter={(e) => showTip(e, 'Hide menu')}
              onMouseLeave={hideTip}
              onFocus={(e) => showTip(e, 'Hide menu')}
              onBlur={hideTip}
              id="sidebar-hide-btn"
              aria-label="Hide menu"
            >
              <span className="tj-rail-icon">
                <svg viewBox="0 0 24 24">
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <line x1="9" y1="3" x2="9" y2="21" />
                  <polyline points="16 15 13 12 16 9" />
                </svg>
              </span>
              <span className="tj-rail-mobile-label">Hide menu</span>
            </button>
          )}

          {onLogout && currentUser && (
            <button
              type="button"
              className="tj-rail-btn"
              onClick={() => {
                hideTip();
                onLogout();
              }}
              onMouseEnter={(e) => showTip(e, 'Sign out', currentUser.username)}
              onMouseLeave={hideTip}
              onFocus={(e) => showTip(e, 'Sign out', currentUser.username)}
              onBlur={hideTip}
              id="sidebar-logout"
              aria-label="Sign out"
            >
              <span className="tj-rail-icon">
                <svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
              </span>
              <span className="tj-rail-mobile-label">Sign out</span>
            </button>
          )}
        </div>
      </aside>

      {/* Floating Hover Tooltip Pill beside Icon Rail */}
      {hoveredTip && !hidden && (
        <div
          className="tj-rail-tooltip"
          style={{ top: hoveredTip.top }}
          role="tooltip"
        >
          <span className="tj-rail-tip-name">{hoveredTip.label}</span>
          {hoveredTip.liveTag && (
            <span className={`tj-rail-tip-tag tone-${hoveredTip.liveTone || 'muted'}`}>
              {hoveredTip.liveTone === 'acid' && <i className="tj-rail-tip-dot" />}
              {hoveredTip.liveTag}
            </span>
          )}
        </div>
      )}
    </>
  );
}
