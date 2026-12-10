import { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { api } from '../api';
import { AlertFeed } from './AlertFeed';

const MT5AccessPanel = lazy(() =>
  import('./MT5AccessPanel').then((m) => ({ default: m.MT5AccessPanel }))
);

const fmtMoney = (val, showSign = false) => {
  if (val == null || Number.isNaN(Number(val))) return '—';
  const n = Number(val);
  const abs = Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (n < 0) return `-$${abs}`;
  if (showSign && n > 0) return `+$${abs}`;
  return `$${abs}`;
};

const MARKET_SESSIONS = [
  { name: 'Sydney', tz: 'Australia/Sydney', openHour: 8, closeHour: 17 },
  { name: 'Tokyo', tz: 'Asia/Tokyo', openHour: 9, closeHour: 18 },
  { name: 'London', tz: 'Europe/London', openHour: 8, closeHour: 17 },
  { name: 'New York', tz: 'America/New_York', openHour: 8, closeHour: 17 },
];

function getCityHourInfo(timeZone, now) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(now);
    const map = {};
    parts.forEach((p) => {
      map[p.type] = p.value;
    });
    const hour = Number(map.hour === '24' ? 0 : map.hour);
    const minute = Number(map.minute || 0);
    const isWeekend = map.weekday === 'Sat' || map.weekday === 'Sun';
    return { hourFloat: hour + minute / 60, isWeekend };
  } catch {
    return { hourFloat: now.getUTCHours() + now.getUTCMinutes() / 60, isWeekend: false };
  }
}

function MarketSessionsCard() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);

  const utcHour = now.getUTCHours() + now.getUTCMinutes() / 60;
  const nowPct = (utcHour / 24) * 100;

  const rows = MARKET_SESSIONS.map((s) => {
    const { hourFloat, isWeekend } = getCityHourInfo(s.tz, now);
    const isOpen = !isWeekend && hourFloat >= s.openHour && hourFloat < s.closeHour;
    // Offset relative to UTC so we place the bar cleanly on the 0..24h UTC track
    let offsetHours = hourFloat - utcHour;
    if (offsetHours > 12) offsetHours -= 24;
    if (offsetHours < -12) offsetHours += 24;

    const startUtc = (s.openHour - offsetHours + 24) % 24;
    const endUtc = (s.closeHour - offsetHours + 24) % 24;
    const segments =
      startUtc < endUtc
        ? [{ left: (startUtc / 24) * 100, width: ((endUtc - startUtc) / 24) * 100 }]
        : [
            { left: (startUtc / 24) * 100, width: ((24 - startUtc) / 24) * 100 },
            { left: 0, width: (endUtc / 24) * 100 },
          ];

    return { ...s, isOpen, segments };
  });

  const openCount = rows.filter((r) => r.isOpen).length;

  return (
    <div className="ff-glass-card">
      <div className="ff-card-head" style={{ marginBottom: '16px' }}>
        <h3 className="ff-card-title">Market Sessions</h3>
        <span
          className={`ff-trend-pill ${openCount > 0 ? 'up' : 'neutral'}`}
          style={{ gap: '6px', padding: '5px 11px' }}
        >
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: openCount > 0 ? '#0fc887' : '#8b8b90',
              boxShadow: openCount > 0 ? '0 0 8px #01ffa6' : 'none',
            }}
          />
          {openCount > 0 ? `Live · ${openCount} open` : 'Closed'}
        </span>
      </div>

      <div className="ff-sessions-list">
        {rows.map((r) => (
          <div key={r.name} className="ff-session-row">
            <span style={{ color: r.isOpen ? 'var(--text-0)' : 'var(--text-2)', fontWeight: r.isOpen ? 600 : 400 }}>
              {r.name}
            </span>
            <div className="ff-session-track">
              {r.segments.map((seg, idx) => (
                <div
                  key={idx}
                  className={`ff-session-bar ${r.isOpen ? 'open' : ''}`}
                  style={{ left: `${seg.left}%`, width: `${seg.width}%` }}
                />
              ))}
              <div className="ff-session-now" style={{ left: `${nowPct}%` }} />
            </div>
            <span
              style={{
                textAlign: 'right',
                fontSize: '11px',
                fontFamily: 'var(--mono)',
                color: r.isOpen ? '#0fc887' : 'var(--text-3)',
                fontWeight: 600,
              }}
            >
              {r.isOpen ? 'OPEN' : 'CLOSED'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ScoreIndexCard({ score, stats, discipline, analytics }) {
  const adv = analytics?.advanced_metrics || {};
  const sessionStats = discipline?.session_stats || [];
  const allWithin = sessionStats.length > 0 ? sessionStats.every((s) => s.within_limit) : true;
  const sessionScore = allWithin ? 92 : Math.max(25, score - 15);
  const revengeCount = stats?.revenge_trades_count ?? 0;
  const patienceScore =
    (stats?.avg_loss_duration_minutes || 0) > 0
      ? Math.min(100, Math.round(((stats?.avg_win_duration_minutes || 0) / stats.avg_loss_duration_minutes) * 55))
      : score;
  const winRateScore = Math.min(100, Math.round((adv.win_rate ?? stats?.win_rate ?? 50) * 1.2));
  const riskScore = Math.max(20, 100 - revengeCount * 20);
  const consistencyScore = Math.round(score);

  const axes = [
    { label: 'Sessions', val: sessionScore },
    { label: 'Risk Stop', val: riskScore },
    { label: 'Patience', val: patienceScore },
    { label: 'Win Rate', val: winRateScore },
    { label: 'Discipline', val: consistencyScore },
  ];

  const cx = 110;
  const cy = 104;
  const radius = 64;
  const count = axes.length;

  const getPoint = (i, rScale) => {
    const angle = (Math.PI * 2 * i) / count - Math.PI / 2;
    return [cx + Math.cos(angle) * radius * rScale, cy + Math.sin(angle) * radius * rScale];
  };

  const polyPoints = axes.map((a, i) => getPoint(i, Math.max(0.12, a.val / 100)).join(',')).join(' ');

  return (
    <div className="ff-glass-card" style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ marginBottom: '6px' }}>
        <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-2)' }}>
          Score Index
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginTop: '4px' }}>
          <span style={{ fontSize: '30px', fontWeight: 700, color: 'var(--text-0)', fontVariantNumeric: 'tabular-nums' }}>
            {Number(score ?? 100).toFixed(1)}
          </span>
          <span style={{ fontSize: '13px', color: 'var(--text-2)' }}>/ 100</span>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1 }}>
        <svg viewBox="0 0 220 210" style={{ width: '100%', maxWidth: '220px', height: 'auto' }}>
          {[0.33, 0.66, 1].map((ring) => (
            <polygon
              key={ring}
              points={axes.map((_, i) => getPoint(i, ring).join(',')).join(' ')}
              fill="none"
              stroke="rgba(255,255,255,0.09)"
              strokeWidth="1"
            />
          ))}
          {axes.map((_, i) => {
            const [x, y] = getPoint(i, 1);
            return (
              <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
            );
          })}
          <polygon
            points={polyPoints}
            fill="rgba(1, 255, 166, 0.2)"
            stroke="#01ffa6"
            strokeWidth="2"
          />
          {axes.map((a, i) => {
            const [px, py] = getPoint(i, Math.max(0.12, a.val / 100));
            const [lx, ly] = getPoint(i, 1.24);
            return (
              <g key={a.label}>
                <circle cx={px} cy={py} r="3.5" fill="#01ffa6" stroke="#000" strokeWidth="1.2" />
                <text
                  x={lx}
                  y={ly}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="rgba(252,251,252,0.72)"
                  fontSize="9.5"
                >
                  {a.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div style={{ textAlign: 'center', fontSize: '11.5px', color: 'var(--text-2)' }}>
        Live behavioral compliance across today’s rules.
      </div>
    </div>
  );
}

function PnLHeatmapCard({ calendar }) {
  const [range, setRange] = useState('90d');
  const [hoveredDay, setHoveredDay] = useState(null);

  const weeks = range === '7d' ? 1 : range === '1m' ? 5 : 13;

  const cells = useMemo(() => {
    const today = new Date();
    const totalDays = weeks * 7;
    const result = [];
    let maxAbs = 1;
    Object.values(calendar || {}).forEach((d) => {
      maxAbs = Math.max(maxAbs, Math.abs(d?.pnl || 0));
    });

    for (let i = totalDays - 1; i >= 0; i--) {
      const dt = new Date(today);
      dt.setDate(today.getDate() - i);
      const key = dt.toISOString().split('T')[0];
      const entry = calendar?.[key] || null;
      const pnl = entry?.pnl || 0;
      const intensity = entry ? Math.min(1, Math.max(0.25, Math.abs(pnl) / maxAbs)) : 0;
      result.push({
        key,
        pnl,
        trades: entry?.trades || 0,
        intensity,
        hasData: Boolean(entry),
      });
    }
    return result;
  }, [calendar, weeks]);

  return (
    <div className="ff-glass-card" style={{ display: 'flex', flexDirection: 'column' }}>
      <div className="ff-card-head">
        <div>
          <h3 className="ff-card-title">P&amp;L Heatmap</h3>
          <div style={{ fontSize: '11.5px', color: 'var(--text-2)', marginTop: '2px', minHeight: '16px' }}>
            {hoveredDay
              ? `${hoveredDay.key}: ${fmtMoney(hoveredDay.pnl, true)} (${hoveredDay.trades} trades)`
              : `Daily performance over the last ${range === '7d' ? '7 days' : range === '1m' ? 'month' : '90 days'}`}
          </div>
        </div>
        <div className="ff-seg-control">
          {[
            { id: '7d', label: '7D' },
            { id: '1m', label: '1M' },
            { id: '90d', label: '90D' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`ff-seg-btn ${range === opt.id ? 'active' : ''}`}
              onClick={() => setRange(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div
        className="ff-heatmap-grid"
        style={{ gridTemplateColumns: `repeat(${weeks}, minmax(12px, 1fr))`, marginTop: '6px' }}
      >
        {cells.map((cell) => {
          let bg = 'rgba(255, 255, 255, 0.05)';
          if (cell.hasData) {
            if (cell.pnl > 0) bg = `rgba(15, 200, 135, ${cell.intensity})`;
            else if (cell.pnl < 0) bg = `rgba(243, 49, 49, ${cell.intensity})`;
            else bg = 'rgba(255, 255, 255, 0.16)';
          }
          return (
            <div
              key={cell.key}
              className="ff-heat-cell"
              style={{ background: bg }}
              title={`${cell.key}: ${cell.hasData ? fmtMoney(cell.pnl, true) : 'No trades'}`}
              onMouseEnter={() => setHoveredDay(cell)}
              onMouseLeave={() => setHoveredDay(null)}
            />
          );
        })}
      </div>
    </div>
  );
}

export function ForexCalculatorModal({ open, onClose }) {
  const [balance, setBalance] = useState(10000);
  const [riskPct, setRiskPct] = useState(0.8);
  const [stopPips, setStopPips] = useState(20);
  const [pipVal, setPipVal] = useState(10);

  if (!open) return null;

  const riskUsd = (Number(balance) * Number(riskPct)) / 100;
  const lotSize = stopPips > 0 && pipVal > 0 ? riskUsd / (Number(stopPips) * Number(pipVal)) : 0;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '420px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 600 }}>Position Size Calculator</h3>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <div className="form-group">
          <label className="form-label">Account Balance ($)</label>
          <input className="form-input" type="number" value={balance} onChange={(e) => setBalance(e.target.value)} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div className="form-group">
            <label className="form-label">Risk (%)</label>
            <input className="form-input" type="number" step="0.1" value={riskPct} onChange={(e) => setRiskPct(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Stop Loss (Pips)</label>
            <input className="form-input" type="number" value={stopPips} onChange={(e) => setStopPips(e.target.value)} />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Pip Value per Standard Lot ($)</label>
          <input className="form-input" type="number" value={pipVal} onChange={(e) => setPipVal(e.target.value)} />
        </div>

        <div style={{
          marginTop: '8px',
          padding: '16px',
          borderRadius: '14px',
          background: 'rgba(1, 255, 166, 0.08)',
          border: '1px solid rgba(1, 255, 166, 0.25)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-2)', textTransform: 'uppercase' }}>Recommended Lot</div>
            <div style={{ fontSize: '26px', fontWeight: 700, color: '#01ffa6', fontFamily: 'var(--mono)' }}>
              {lotSize.toFixed(2)} lots
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '11px', color: 'var(--text-2)', textTransform: 'uppercase' }}>Risk Amount</div>
            <div style={{ fontSize: '18px', fontWeight: 600, color: 'var(--text-0)', fontFamily: 'var(--mono)' }}>
              {fmtMoney(riskUsd)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function FundedFirmHome({
  currentUser,
  account,
  positions,
  stats,
  journalStats,
  analytics,
  discipline,
  mt5Access,
  score,
  isConnectorActive,
  isMt5Active,
  isLockedOrOutOfSession,
  lockReason,
  sessionStarting,
  sessionMessage,
  hasDownloadedBefore,
  historyUpdatedCounter,
  onStartSession,
  onOpenOnboarding,
  onNavigate,
}) {
  const [chartType, setChartType] = useState('line');
  const [rightBottomTab, setRightBottomTab] = useState('volume'); // volume | alerts
  const [recentTrades, setRecentTrades] = useState([]);

  useEffect(() => {
    api.journalTrades({ limit: 6 })
      .then((rows) => {
        if (Array.isArray(rows)) setRecentTrades(rows);
      })
      .catch(() => {});
  }, [historyUpdatedCounter]);

  const adv = analytics?.advanced_metrics || {};
  const cumPnl = analytics?.cumulative_pnl || [];
  const symbolPerf = (analytics?.symbol_performance || []).slice(0, 7);
  const alerts = discipline?.alerts || [];

  const balance = account?.balance ?? null;
  const equity = account?.equity ?? null;
  const todayPnl = stats?.net_pnl ?? null;
  const winRate = adv.win_rate ?? stats?.win_rate ?? null;
  const avgWin = adv.avg_winning_trade ?? null;
  const avgLoss = adv.avg_losing_trade ?? null;
  const profitFactor = adv.profit_factor ?? journalStats?.overall?.profit_factor ?? null;
  const dailyLossPct = mt5Access?.daily_loss_pct ?? 0;

  return (
    <div className="ff-home">
      {/* ── Welcome / Connection Banner (Matches FundedFirm Hero Card) ── */}
      {(!isConnectorActive || isLockedOrOutOfSession) && (
        <div className="ff-glass-card ff-welcome-hero">
          <h2>
            Welcome{currentUser?.username ? ` ${currentUser.username}` : ' Trader'}
          </h2>
          <p className="ff-welcome-lead">
            {isLockedOrOutOfSession
              ? lockReason && lockReason.toLowerCase().includes('outside')
                ? 'Outside your configured trading session'
                : 'MT5 is locked to protect your trading discipline'
              : 'Are you ready to start your trading session?'}
          </p>
          <p className="ff-welcome-sub">
            {isLockedOrOutOfSession
              ? lockReason || 'Your journal telemetry remains active while MT5 stays locked until the next approved window.'
              : sessionMessage || 'Establish a live MT5 connection to stream real-time equity, enforce risk rules, and run AXIOM AI analysis.'}
          </p>
          <div className="ff-welcome-actions">
            <button
              type="button"
              className="ff-btn-solid-white"
              onClick={onStartSession}
              disabled={sessionStarting}
            >
              {sessionStarting
                ? sessionMessage || 'Connecting…'
                : isLockedOrOutOfSession
                ? 'Re-check Session'
                : 'Start Session & Connect MT5'}
            </button>
            {!isConnectorActive ? (
              <button type="button" className="ff-btn-dark-outline" onClick={onOpenOnboarding}>
                {hasDownloadedBefore ? 'Connector Settings' : 'First Time Setup'}
              </button>
            ) : (
              <button type="button" className="ff-btn-dark-outline" onClick={() => onNavigate('settings')}>
                Trading Rules
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── Main 2-Column Asymmetric Grid ── */}
      <div className="ff-main-grid">
        {/* Left Main Column */}
        <div className="ff-left-col">
          {/* 4-Card KPI Strip */}
          <div className="ff-kpi-grid">
            <div className="ff-kpi-card">
              <div className="ff-kpi-icon">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7">
                  <rect x="2" y="5" width="20" height="14" rx="2" />
                  <line x1="2" y1="10" x2="22" y2="10" />
                </svg>
              </div>
              <span className="ff-kpi-label">Account Balance</span>
              <span className="ff-kpi-value">{balance != null ? fmtMoney(balance) : '—'}</span>
              <div className="ff-kpi-foot">
                <span className={`ff-trend-pill ${(account?.profit ?? 0) >= 0 ? 'up' : 'down'}`}>
                  {equity != null ? `Eq: ${fmtMoney(equity)}` : 'Waiting MT5'}
                </span>
              </div>
            </div>

            <div className="ff-kpi-card">
              <div className="ff-kpi-icon">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7">
                  <line x1="12" y1="2" x2="12" y2="22" />
                  <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                </svg>
              </div>
              <span className="ff-kpi-label">Today&apos;s P&amp;L</span>
              <span
                className="ff-kpi-value"
                style={{
                  color:
                    todayPnl == null
                      ? 'var(--text-0)'
                      : todayPnl > 0
                      ? '#0fc887'
                      : todayPnl < 0
                      ? '#f33131'
                      : 'var(--text-0)',
                }}
              >
                {todayPnl != null ? fmtMoney(todayPnl, true) : '—'}
              </span>
              <div className="ff-kpi-foot">
                <span className={`ff-trend-pill ${(todayPnl ?? 0) >= 0 ? 'up' : 'down'}`}>
                  {stats?.total_trades ?? 0} trades today
                </span>
              </div>
            </div>

            <div className="ff-kpi-card">
              <div className="ff-kpi-icon">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7">
                  <polyline points="23 18 13.5 8.5 8.5 13.5 1 6" />
                  <polyline points="17 18 23 18 23 12" />
                </svg>
              </div>
              <span className="ff-kpi-label">Daily Loss Used</span>
              <span className="ff-kpi-value">{Number(dailyLossPct || 0).toFixed(2)}%</span>
              <div className="ff-kpi-foot">
                <span className={`ff-trend-pill ${dailyLossPct > 0.6 ? 'down' : 'neutral'}`}>
                  {stats?.open_position_count ?? positions.length} open now
                </span>
              </div>
            </div>

            <div className="ff-kpi-card">
              <div className="ff-kpi-icon">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7">
                  <path d="M18 20V10M12 20V4M6 20v-6" />
                </svg>
              </div>
              <span className="ff-kpi-label">Win Ratio</span>
              <span className="ff-kpi-value">{winRate != null ? `${Number(winRate).toFixed(1)}%` : '—'}</span>
              <div className="ff-kpi-foot">
                <span className="ff-trend-pill up">
                  PF {profitFactor != null ? profitFactor : '—'}
                </span>
                <span className="ff-kpi-note">
                  {adv.total_trades ? `${adv.total_trades} total` : 'Overall'}
                </span>
              </div>
            </div>
          </div>

          {/* Account Overview Chart Card */}
          <div className="ff-glass-card">
            <div className="ff-card-head">
              <h3 className="ff-card-title">Account Overview</h3>
              <div className="ff-seg-control" role="tablist" aria-label="Chart type">
                <button
                  type="button"
                  className={`ff-seg-btn ${chartType === 'line' ? 'active' : ''}`}
                  onClick={() => setChartType('line')}
                >
                  Line Chart
                </button>
                <button
                  type="button"
                  className={`ff-seg-btn ${chartType === 'bar' ? 'active' : ''}`}
                  onClick={() => setChartType('bar')}
                >
                  Bar Chart
                </button>
              </div>
            </div>

            <div className="ff-overview-strip">
              <div className="ff-overview-group">
                <div className="ff-overview-stat">
                  <span>Account Balance</span>
                  <strong>{balance != null ? fmtMoney(balance) : '—'}</strong>
                </div>
                <div className="ff-overview-stat">
                  <span>Equity</span>
                  <strong>{equity != null ? fmtMoney(equity) : '—'}</strong>
                </div>
              </div>
              <div className="ff-overview-group">
                <div className="ff-overview-stat">
                  <span>Average Win</span>
                  <strong style={{ color: '#0fc887' }}>{avgWin != null ? fmtMoney(avgWin) : '—'}</strong>
                </div>
                <div className="ff-overview-stat">
                  <span>Average Loss</span>
                  <strong style={{ color: '#f33131' }}>{avgLoss != null ? fmtMoney(Math.abs(avgLoss)) : '—'}</strong>
                </div>
                <div className="ff-overview-stat">
                  <span>Win Ratio</span>
                  <strong>{winRate != null ? `${Number(winRate).toFixed(2)}%` : '—'}</strong>
                </div>
                <div className="ff-overview-stat">
                  <span>Profit Factor</span>
                  <strong>{profitFactor != null ? profitFactor : '—'}</strong>
                </div>
              </div>
            </div>

            <div style={{ width: '100%', height: '240px' }}>
              {cumPnl.length === 0 ? (
                <div
                  style={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    color: 'var(--text-2)',
                    gap: '6px',
                  }}
                >
                  <div style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-1)' }}>No chart data yet</div>
                  <div style={{ fontSize: '12px' }}>The equity curve fills in once this account has closed trading history.</div>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  {chartType === 'line' ? (
                    <AreaChart data={cumPnl} margin={{ top: 8, right: 10, left: -12, bottom: 0 }}>
                      <defs>
                        <linearGradient id="ffOverviewArea" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#01ffa6" stopOpacity={0.28} />
                          <stop offset="100%" stopColor="#01ffa6" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 10 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          background: '#111216',
                          border: '1px solid rgba(255,255,255,0.14)',
                          borderRadius: '10px',
                          fontSize: '12px',
                        }}
                        formatter={(val) => [fmtMoney(val, true), 'Cumulative P&L']}
                      />
                      <Area
                        type="monotone"
                        dataKey="pnl"
                        stroke="#0fc887"
                        strokeWidth={2.2}
                        fill="url(#ffOverviewArea)"
                      />
                    </AreaChart>
                  ) : (
                    <BarChart data={cumPnl} margin={{ top: 8, right: 10, left: -12, bottom: 0 }}>
                      <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 10 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          background: '#111216',
                          border: '1px solid rgba(255,255,255,0.14)',
                          borderRadius: '10px',
                          fontSize: '12px',
                        }}
                        formatter={(val) => [fmtMoney(val, true), 'Daily P&L']}
                      />
                      <Bar dataKey="daily_pnl" radius={[6, 6, 0, 0]}>
                        {cumPnl.map((entry, idx) => (
                          <Cell
                            key={idx}
                            fill={(entry.daily_pnl ?? 0) >= 0 ? '#0fc887' : '#f33131'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  )}
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Mid Split: P&L Heatmap (6fr) + Score Index Radar (4fr) */}
          <div className="ff-mid-split">
            <PnLHeatmapCard calendar={analytics?.calendar || {}} />
            <ScoreIndexCard score={score} stats={stats} discipline={discipline} analytics={analytics} />
          </div>
        </div>

        {/* Right Side Rail */}
        <div className="ff-right-col">
          {/* MT5 Access Controller Card */}
          <Suspense fallback={<div className="ff-glass-card">Loading MT5 Access…</div>}>
            <MT5AccessPanel wsStatus={mt5Access} />
          </Suspense>

          {/* Compact Open Positions Card */}
          <div className="ff-glass-card">
            <div className="ff-card-head">
              <h3 className="ff-card-title">Open Positions</h3>
              <button
                type="button"
                className="ff-seg-btn"
                style={{ color: '#01ffa6', padding: '2px 6px' }}
                onClick={() => onNavigate('trades')}
              >
                View All
              </button>
            </div>

            {positions.length === 0 ? (
              <div style={{ padding: '20px 8px', textAlign: 'center', color: 'var(--text-2)', fontSize: '13px' }}>
                <div style={{ color: 'var(--text-1)', fontWeight: 500, marginBottom: '4px' }}>No open positions</div>
                Trades currently active in MT5 appear here.
              </div>
            ) : (
              <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {positions.slice(0, 5).map((pos) => (
                  <li key={pos.ticket} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: '50%',
                        background: 'rgba(255,255,255,0.06)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        display: 'grid',
                        placeItems: 'center',
                        fontSize: '10px',
                        fontWeight: 700,
                        fontFamily: 'var(--mono)',
                        color: 'var(--text-0)',
                        flexShrink: 0,
                      }}
                    >
                      {String(pos.symbol || 'FX').slice(0, 3)}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '13.5px', fontWeight: 500, color: 'var(--text-0)' }}>
                        {pos.symbol}
                      </div>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-2)', fontFamily: 'var(--mono)' }}>
                        {pos.type === 'BUY' ? 'Buy' : 'Sell'} {pos.volume} lots
                      </div>
                    </div>
                    <div
                      style={{
                        fontSize: '13.5px',
                        fontWeight: 600,
                        fontFamily: 'var(--mono)',
                        color: pos.profit >= 0 ? '#0fc887' : '#f33131',
                      }}
                    >
                      {fmtMoney(pos.profit, true)}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Market Sessions Live Timeline */}
          <MarketSessionsCard />
        </div>
      </div>

      {/* ── Bottom Row: Recent Trades + Currency Volume / Alerts ── */}
      <div className="ff-bottom-split">
        <div className="ff-glass-card">
          <div className="ff-card-head">
            <h3 className="ff-card-title">Recent Trades</h3>
            <button
              type="button"
              className="ff-seg-btn"
              style={{ color: '#01ffa6', padding: '2px 6px' }}
              onClick={() => onNavigate('history')}
            >
              View All
            </button>
          </div>

          {recentTrades.length === 0 ? (
            <div style={{ padding: '28px 12px', textAlign: 'center', color: 'var(--text-2)', fontSize: '13px' }}>
              <div style={{ color: 'var(--text-1)', fontWeight: 500, marginBottom: '4px' }}>No trades yet</div>
              Your closed trades appear here once synced.
            </div>
          ) : (
            <div style={{ width: '100%', overflowX: 'auto' }}>
              <table className="ff-rt-table">
                <thead>
                  <tr>
                    <th>Symbol</th>
                    <th>Type</th>
                    <th>Vol.</th>
                    <th>Open</th>
                    <th>Close</th>
                    <th>P&amp;L</th>
                  </tr>
                </thead>
                <tbody>
                  {recentTrades.map((t) => {
                    const isBuy = String(t.type || '').toUpperCase().includes('BUY');
                    return (
                      <tr key={t.position_id || t.ticket}>
                        <td>{t.symbol}</td>
                        <td>
                          <span className={`ff-chip-side ${isBuy ? 'buy' : 'sell'}`}>
                            {isBuy ? 'BUY' : 'SELL'}
                          </span>
                        </td>
                        <td>{t.volume}</td>
                        <td>{t.open_price != null ? Number(t.open_price).toFixed(2) : '—'}</td>
                        <td>{t.close_price != null ? Number(t.close_price).toFixed(2) : '—'}</td>
                        <td style={{ color: (t.profit ?? 0) >= 0 ? '#0fc887' : '#f33131' }}>
                          {fmtMoney(t.profit, true)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="ff-glass-card">
          <div className="ff-card-head">
            <h3 className="ff-card-title">
              {rightBottomTab === 'volume' ? 'Currency Volume' : 'Discipline Alerts'}
            </h3>
            <div className="ff-seg-control">
              <button
                type="button"
                className={`ff-seg-btn ${rightBottomTab === 'volume' ? 'active' : ''}`}
                onClick={() => setRightBottomTab('volume')}
              >
                Currency Volume
              </button>
              <button
                type="button"
                className={`ff-seg-btn ${rightBottomTab === 'alerts' ? 'active' : ''}`}
                onClick={() => setRightBottomTab('alerts')}
              >
                Alerts ({alerts.length})
              </button>
            </div>
          </div>

          {rightBottomTab === 'volume' ? (
            symbolPerf.length === 0 ? (
              <div style={{ padding: '28px 12px', textAlign: 'center', color: 'var(--text-2)', fontSize: '13px' }}>
                <div style={{ color: 'var(--text-1)', fontWeight: 500, marginBottom: '4px' }}>No symbol data yet</div>
                Trades by instrument appear here once history syncs.
              </div>
            ) : (
              <div style={{ width: '100%', height: '230px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={symbolPerf} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
                    <XAxis dataKey="symbol" tick={{ fill: '#8a8d93', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        background: '#14161A',
                        border: '1px solid rgba(255,255,255,0.14)',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                      formatter={(val, _, item) => [
                        `${val} trades · Net ${fmtMoney(item?.payload?.net_profit, true)}`,
                        item?.payload?.symbol,
                      ]}
                    />
                    <Bar dataKey="total_trades" radius={[8, 8, 0, 0]} maxBarSize={44}>
                      {symbolPerf.map((entry, idx) => (
                        <Cell
                          key={idx}
                          fill={entry.net_profit >= 0 ? '#3FE0A8' : '#F33131'}
                          fillOpacity={idx === 0 ? 0.95 : 0.72}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )
          ) : (
            <AlertFeed alerts={alerts} />
          )}
        </div>
      </div>
    </div>
  );
}
