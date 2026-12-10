import { useState } from 'react';
import { BrandMark } from './LoginPage';

const icons = {
  dashboard: (
    <svg viewBox="0 0 24 24">
      <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1z" />
    </svg>
  ),
  trades: (
    <svg viewBox="0 0 24 24">
      <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
      <polyline points="16 7 22 7 22 13" />
    </svg>
  ),
  history: (
    <svg viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 15.5 14" />
    </svg>
  ),
  discipline: (
    <svg viewBox="0 0 24 24">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  ),
  analysis: (
    <svg viewBox="0 0 24 24">
      <path d="M12 3a9 9 0 1 0 9 9" />
      <path d="M12 7v5l3 2" />
      <path d="M19 3v4M17 5h4" />
    </svg>
  ),
  chartvision: (
    <svg viewBox="0 0 24 24">
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
      <circle cx="12" cy="13" r="4" />
    </svg>
  ),
  accountAnalysis: (
    <svg viewBox="0 0 24 24">
      <path d="M18 20V10M12 20V4M6 20v-6" />
    </svg>
  ),
  mt5accounts: (
    <svg viewBox="0 0 24 24">
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <line x1="2" y1="10" x2="22" y2="10" />
      <circle cx="7" cy="15" r="1" fill="currentColor" />
    </svg>
  ),
  settings: (
    <svg viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  ),
  admin: (
    <svg viewBox="0 0 24 24">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  website: (
    <svg viewBox="0 0 24 24">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  ),
  logout: (
    <svg viewBox="0 0 24 24">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  ),
};

export function Sidebar({
  activePage,
  onNavigate,
  mt5Connected,
  aiAvailable,
  alertCount,
  currentUser,
  onLogout,
  onShowLanding,
  onStartSession,
  sessionStarting = false,
  collapsed = false,
  onToggleCollapse,
  mobileOpen = false,
  onCloseMobile,
}) {
  const [analyticsOpen, setAnalyticsOpen] = useState(true);

  const mainItems = [
    { id: 'dashboard', label: 'Home', icon: 'dashboard' },
    { id: 'trades', label: 'Positions', icon: 'trades' },
    { id: 'history', label: 'History', icon: 'history' },
    { id: 'discipline', label: 'Discipline', icon: 'discipline', badge: alertCount },
    { id: 'mt5accounts', label: 'MT5 Accounts', icon: 'mt5accounts' },
    { id: 'settings', label: 'Settings', icon: 'settings' },
  ];

  if (currentUser?.role === 'admin') {
    mainItems.push({ id: 'admin', label: 'Admin Panel', icon: 'admin' });
  }

  const analyticsItems = [
    { id: 'accountAnalysis', label: 'Account Analysis', icon: 'accountAnalysis' },
    { id: 'analysis', label: 'AI Coach', icon: 'analysis' },
    { id: 'chartvision', label: 'Chart Vision', icon: 'chartvision' },
  ];

  const handleNav = (id) => {
    onNavigate(id);
    if (onCloseMobile) onCloseMobile();
  };

  return (
    <aside
      className={`sidebar ff-sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'open' : ''}`}
      id="sidebar"
    >
      {/* Brand Header + Straddling Collapse Toggle */}
      <div className="ff-sidebar-head" title="Trade.Journal">
        <BrandMark size={30} />
        {!collapsed && (
          <div className="ff-sidebar-wordmark">
            <strong>TRADE</strong><span>.JOURNAL</span>
          </div>
        )}
        {onToggleCollapse && (
          <button
            type="button"
            className="ff-collapse-btn"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={onToggleCollapse}
          >
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              {collapsed ? <polyline points="9 18 15 12 9 6" /> : <polyline points="15 18 9 12 15 6" />}
            </svg>
          </button>
        )}
      </div>

      {/* Primary Mint CTA Pill (FundedFirm style) */}
      <div className="ff-sidebar-cta-wrap">
        <button
          type="button"
          className="ff-sidebar-cta"
          onClick={() => {
            if (mt5Connected) {
              handleNav('analysis');
            } else if (onStartSession) {
              onStartSession();
            } else {
              handleNav('mt5accounts');
            }
          }}
          disabled={sessionStarting}
          title={mt5Connected ? 'Open AI Coach' : 'Start MT5 Trading Session'}
        >
          <span style={{ fontSize: '15px', lineHeight: 1 }}>+</span>
          {!collapsed && (
            <span>
              {sessionStarting ? 'Connecting…' : mt5Connected ? 'AI Session Review' : 'Start Session'}
            </span>
          )}
        </button>
      </div>

      {/* Nav List */}
      <nav className="ff-sidebar-nav">
        {!collapsed && (
          <div className="ff-nav-section-btn" style={{ cursor: 'default', paddingTop: '4px' }}>
            <span>MAIN</span>
          </div>
        )}

        {mainItems.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`ff-nav-item ${activePage === item.id ? 'active' : ''}`}
            onClick={() => handleNav(item.id)}
            id={`nav-${item.id}`}
            title={collapsed ? item.label : undefined}
            aria-current={activePage === item.id ? 'page' : undefined}
          >
            <span className="ff-nav-item-icon">{icons[item.icon]}</span>
            {!collapsed && <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.label}</span>}
            {!collapsed && item.badge > 0 && (
              <span className="nav-item-badge" style={{ marginRight: 0 }}>{item.badge}</span>
            )}
          </button>
        ))}

        {/* Collapsible ANALYTICS section (matches FundedFirm) */}
        {!collapsed ? (
          <button
            type="button"
            className="ff-nav-section-btn"
            onClick={() => setAnalyticsOpen((v) => !v)}
            aria-expanded={analyticsOpen}
          >
            <span>ANALYTICS</span>
            <svg
              viewBox="0 0 24 24"
              width="12"
              height="12"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              style={{
                transform: analyticsOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 180ms ease',
              }}
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
        ) : (
          <div style={{ height: '1px', background: 'var(--border)', margin: '8px 6px' }} />
        )}

        {(analyticsOpen || collapsed) &&
          analyticsItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`ff-nav-item ${activePage === item.id ? 'active' : ''}`}
              onClick={() => handleNav(item.id)}
              id={`nav-${item.id}`}
              title={collapsed ? item.label : undefined}
              aria-current={activePage === item.id ? 'page' : undefined}
            >
              <span className="ff-nav-item-icon">{icons[item.icon]}</span>
              {!collapsed && <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.label}</span>}
            </button>
          ))}

        {/* Bottom Utilities */}
        <div style={{ marginTop: 'auto', paddingTop: '14px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
          {onShowLanding && (
            <button
              type="button"
              className="ff-nav-item"
              onClick={() => {
                if (onCloseMobile) onCloseMobile();
                onShowLanding();
              }}
              id="nav-view-website"
              title="View public website"
            >
              <span className="ff-nav-item-icon">{icons.website}</span>
              {!collapsed && <span>View Website</span>}
            </button>
          )}
          {onLogout && currentUser && (
            <button
              type="button"
              className="ff-nav-item"
              onClick={onLogout}
              id="sidebar-logout"
              title="Sign out"
            >
              <span className="ff-nav-item-icon">{icons.logout}</span>
              {!collapsed && <span>Logout</span>}
            </button>
          )}
        </div>
      </nav>

      {/* Compact Live Status Footer */}
      <div className="sidebar-footer" style={{ padding: collapsed ? '12px 10px' : '12px 18px' }}>
        <div style={{ display: 'flex', flexDirection: collapsed ? 'column' : 'row', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
          <div className="connection-status" title={`MT5 ${mt5Connected ? 'Online' : 'Offline'}`}>
            <div className={`connection-dot ${mt5Connected ? 'connected' : ''}`} />
            {!collapsed && <span>MT5 {mt5Connected ? 'Online' : 'Offline'}</span>}
          </div>
          <div className="connection-status" title={`AI Coach ${aiAvailable ? 'Ready' : 'No Key'}`}>
            <div className={`connection-dot ${aiAvailable ? 'connected' : ''}`} />
            {!collapsed && <span>AI {aiAvailable ? 'Ready' : 'Off'}</span>}
          </div>
        </div>
      </div>
    </aside>
  );
}
