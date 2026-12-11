import { useState, useEffect, useRef, useMemo, lazy, Suspense } from 'react';
import { api } from '../api';
import { StatCard } from './StatCard';
import { ScoreGauge } from './ScoreGauge';
import { AlertFeed } from './AlertFeed';
import { TradesTable } from './TradesTable';

const MT5AccessPanel = lazy(() =>
  import('./MT5AccessPanel').then((m) => ({ default: m.MT5AccessPanel }))
);

const BUDGET_SEGMENTS = 24;

/* ── Compact Click-to-Read Info Popover (Secondary Drawer) ─────────── */
function InfoTip({ title, lines = [] }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <span className="tj-info-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`tj-info-btn ${open ? 'active' : ''}`}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        aria-label={`Info: ${title}`}
        title={title}
      >
        i
      </button>
      {open && (
        <div
          className="tj-info-pop"
          role="dialog"
          aria-label={title}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="tj-info-pop-head">
            <span>{title}</span>
            <button
              type="button"
              className="tj-info-close"
              onClick={() => setOpen(false)}
              aria-label="Close"
            >
              ×
            </button>
          </div>
          <div className="tj-info-pop-body">
            {lines.filter(Boolean).map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </div>
        </div>
      )}
    </span>
  );
}

/* ── Time & Session Helpers ───────────────────────────────────────── */
function toMinutes(hhmm) {
  if (!hhmm || typeof hhmm !== 'string') return 0;
  const parts = hhmm.split(':');
  if (parts.length !== 2) return 0;
  return Number(parts[0]) * 60 + Number(parts[1]);
}

function getTzClockParts(tzName = 'Asia/Kolkata') {
  const now = new Date();
  try {
    const dayStr = new Intl.DateTimeFormat('en-GB', {
      timeZone: tzName,
      weekday: 'short',
      day: '2-digit',
      month: 'short',
    })
      .format(now)
      .replace(',', '');

    const timeParts = new Intl.DateTimeFormat('en-GB', {
      timeZone: tzName,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(now);

    const h = Number(timeParts.find((p) => p.type === 'hour')?.value ?? now.getHours());
    const m = Number(timeParts.find((p) => p.type === 'minute')?.value ?? now.getMinutes());
    const hhmm = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    const tzShort = tzName === 'Asia/Kolkata' ? 'IST' : tzName.split('/').pop();
    return { dateLabel: dayStr, hhmm, mins: h * 60 + m, tzShort };
  } catch {
    const h = now.getHours();
    const m = now.getMinutes();
    const hhmm = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    return { dateLabel: now.toDateString().slice(0, 10), hhmm, mins: h * 60 + m, tzShort: 'LOCAL' };
  }
}

/* ── 30-Day Clean Equity Sparkline SVG ────────────────────────────── */
function EquitySparkChart({ series = [], dailyLossLimitPct = 0.8, hoverIdx, onHoverIdx }) {
  const W = 560;
  const H = 205;
  const PAD_X = 8;
  const PAD_TOP = 16;
  const LIMIT_Y = H - 28;

  const vals = series.map((p) => p.val);
  let minV = Math.min(...vals, 0);
  let maxV = Math.max(...vals, 0);
  if (Math.abs(maxV - minV) < 1e-6) {
    minV -= 50;
    maxV += 50;
  }
  const pad = (maxV - minV) * 0.14;
  const lo = minV - pad;
  const hi = maxV + pad;
  const usableH = LIMIT_Y - 22 - PAD_TOP;

  const coords = series.map((pt, idx) => {
    const x = PAD_X + (idx / Math.max(series.length - 1, 1)) * (W - PAD_X * 2);
    const norm = (pt.val - lo) / (hi - lo);
    const y = PAD_TOP + (1 - norm) * usableH;
    return { ...pt, x, y };
  });

  const pathD = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');
  const areaD = `${pathD} L ${coords[coords.length - 1].x.toFixed(1)} ${LIMIT_Y - 12} L ${coords[0].x.toFixed(1)} ${LIMIT_Y - 12} Z`;
  const lastCoord = coords[coords.length - 1];
  const hovered = hoverIdx !== null && coords[hoverIdx] ? coords[hoverIdx] : null;

  return (
    <div className="tj-eq-svg-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="tj-eq-svg" preserveAspectRatio="none">
        <defs>
          <linearGradient id="tjEqFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#A3E635" stopOpacity="0.28" />
            <stop offset="68%" stopColor="#A3E635" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#A3E635" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Subtle horizontal reference gridlines */}
        {[0.22, 0.55, 0.88].map((ratio) => {
          const gy = PAD_TOP + ratio * usableH;
          return (
            <line
              key={ratio}
              x1={PAD_X}
              y1={gy}
              x2={W - PAD_X}
              y2={gy}
              stroke="rgba(255, 255, 255, 0.05)"
              strokeWidth="1"
              strokeDasharray="3 5"
            />
          );
        })}

        {/* Olive-Lime Gradient Fill & Crisp White Equity Line */}
        <path d={areaD} fill="url(#tjEqFill)" />
        <path
          d={pathD}
          fill="none"
          stroke="#ECEAE4"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Active endpoint dot */}
        {lastCoord && (
          <>
            <circle cx={lastCoord.x} cy={lastCoord.y} r="7.5" fill="#D4FF3F" fillOpacity="0.24" />
            <circle cx={lastCoord.x} cy={lastCoord.y} r="3.8" fill="#D4FF3F" />
          </>
        )}

        {/* Dashed red daily loss limit line */}
        <line
          x1={PAD_X}
          y1={LIMIT_Y}
          x2={W - PAD_X}
          y2={LIMIT_Y}
          stroke="#EF4444"
          strokeOpacity="0.65"
          strokeWidth="1.25"
          strokeDasharray="4 6"
        />
        <text
          x={W - PAD_X}
          y={LIMIT_Y + 18}
          textAnchor="end"
          fill="#D96B6B"
          fontSize="12.5"
          fontFamily="var(--mono)"
          fontWeight="600"
        >
          -{dailyLossLimitPct}% limit
        </text>

        {/* Interactive hover hairline */}
        {hovered && (
          <>
            <line
              x1={hovered.x}
              y1={8}
              x2={hovered.x}
              y2={LIMIT_Y - 6}
              stroke="rgba(212, 255, 63, 0.35)"
              strokeWidth="1.25"
              strokeDasharray="3 3"
            />
            <circle cx={hovered.x} cy={hovered.y} r="4.5" fill="#D4FF3F" stroke="#09090A" strokeWidth="2" />
          </>
        )}

        {/* Invisible hover hit targets */}
        {coords.map((c, idx) => {
          const colW = (W - PAD_X * 2) / Math.max(coords.length, 1);
          return (
            <rect
              key={idx}
              x={Math.max(0, c.x - colW / 2)}
              y={0}
              width={colW}
              height={H}
              fill="transparent"
              style={{ cursor: 'crosshair' }}
              onMouseEnter={() => onHoverIdx(idx)}
              onMouseLeave={() => onHoverIdx(null)}
            />
          );
        })}
      </svg>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════
   Main 2x2 Bento Today Dashboard
   ════════════════════════════════════════════════════════════════════ */
export function DashboardHome({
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
  isRuleLocked,
  lockReason,
  sessionStarting,
  sessionMessage,
  mt5Mode,
  onStartSession,
  onDismissSessionMessage,
  onOpenOnboarding,
  onRefresh,
}) {
  const [settings, setSettings] = useState(null);
  const [accessState, setAccessState] = useState(mt5Access || null);
  const [clock, setClock] = useState(() => getTzClockParts('Asia/Kolkata'));
  const [hoverIdx, setHoverIdx] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [actionBusy, setActionBusy] = useState('');
  const [actionToast, setActionToast] = useState('');

  useEffect(() => {
    if (mt5Access) setAccessState(mt5Access);
  }, [mt5Access]);

  useEffect(() => {
    api.getSettings().then(setSettings).catch(() => {});
    if (!mt5Access) {
      api.mt5AccessStatus().then(setAccessState).catch(() => {});
    }
  }, [mt5Access]);

  useEffect(() => {
    const tz = settings?.timezone || 'Asia/Kolkata';
    setClock(getTzClockParts(tz));
    const t = setInterval(() => setClock(getTzClockParts(tz)), 15000);
    return () => clearInterval(t);
  }, [settings?.timezone]);

  const showToast = (msg) => {
    setActionToast(msg);
    setTimeout(() => setActionToast(''), 4000);
  };

  /* ── Session Windows & Trade Quotas ────────────────────────────── */
  const sessionsCfg = settings?.sessions || accessState?.sessions || {
    asia: { start: '05:30', end: '12:00', enabled: true, max_trades: 1 },
    london: { start: '13:00', end: '16:30', enabled: true, max_trades: 1 },
    newyork: { start: '19:00', end: '22:00', enabled: true, max_trades: 1 },
  };

  const orderedSessions = useMemo(() => {
    return Object.entries(sessionsCfg)
      .filter(([, cfg]) => cfg?.enabled !== false)
      .map(([name, cfg]) => ({
        name,
        fullName: name === 'newyork' ? 'New York' : name.charAt(0).toUpperCase() + name.slice(1),
        start: cfg.start || '00:00',
        end: cfg.end || '23:59',
        startMins: toMinutes(cfg.start || '00:00'),
        endMins: toMinutes(cfg.end || '23:59'),
        maxTrades: cfg.max_trades ?? 1,
        taken: accessState?.sessions?.[name]?.trades_taken ?? accessState?.session_entries?.[name] ?? 0,
        blocked: Boolean(accessState?.sessions?.[name]?.blocked_by_loss),
      }))
      .sort((a, b) => a.startMins - b.startMins);
  }, [sessionsCfg, accessState]);

  const activeSession = orderedSessions.find(
    (s) => clock.mins >= s.startMins && clock.mins < s.endMins
  );
  const nextSession =
    orderedSessions.find((s) => s.startMins > clock.mins) || orderedSessions[0] || null;

  /* ── Budget Metrics ────────────────────────────────────────────── */
  const maxDailyLossPct = settings?.max_daily_loss_pct ?? 0.8;
  const dailyLossPct = Number(accessState?.daily_loss_pct ?? 0);
  const lossFillPct = maxDailyLossPct > 0 ? Math.min(100, (dailyLossPct / maxDailyLossPct) * 100) : 0;
  const filledSegCount = Math.floor((lossFillPct / 100) * BUDGET_SEGMENTS);
  const budgetTone = lossFillPct >= 80 ? 'danger' : lossFillPct >= 50 ? 'warn' : 'ok';

  const maxSessionLossPct = settings?.max_session_loss_pct ?? 0.6;
  const sessionLossPct = Number(accessState?.session_loss_pct ?? 0);
  const sessionMaxSum = orderedSessions.reduce((acc, s) => acc + (s.maxTrades || 1), 0);
  const maxTradesDay = settings?.max_trades_per_day ?? (sessionMaxSum || 3);
  const tradesToday = accessState?.total_entries ?? stats.total_trades ?? 0;
  const maxLotSize = settings?.max_lot_size ?? 0.5;

  /* ── Session Performance 2x3 Grid ──────────────────────────────── */
  const dStats = journalStats?.daily;
  const netPnlNum = stats.net_pnl != null ? Number(stats.net_pnl) : Number(dStats?.net_pnl ?? 0);
  const netPnlFormatted = `${netPnlNum >= 0 ? '+' : '-'}${Math.abs(netPnlNum).toFixed(2)}`;
  const winRateVal = stats.win_rate != null ? `${stats.win_rate}%` : dStats ? `${dStats.win_rate}%` : '0%';
  const rrVal = dStats && dStats.trades > 0 && dStats.rr_ratio != null ? String(dStats.rr_ratio) : '—';
  const expVal = dStats && dStats.trades > 0 && dStats.expectancy != null ? `$${dStats.expectancy}` : '—';
  const pfVal = dStats && dStats.trades > 0 && dStats.profit_factor != null ? String(dStats.profit_factor) : '—';

  /* ── Equity Series ─────────────────────────────────────────────── */
  const equitySeries = useMemo(() => {
    const list = Array.isArray(analytics?.cumulative_pnl) ? analytics.cumulative_pnl.slice(-30) : [];
    if (list.length >= 2) {
      return list.map((pt) => ({
        date: pt.date || '',
        val: Number(pt.cumulative_pnl ?? pt.pnl ?? 0),
      }));
    }
    if (list.length === 1) {
      return [
        { date: 'Start', val: 0 },
        { date: list[0].date || 'Today', val: Number(list[0].cumulative_pnl ?? list[0].pnl ?? 0) },
      ];
    }
    return [
      { date: '30d ago', val: 0 },
      { date: '15d ago', val: 0 },
      { date: 'Today', val: Number(netPnlNum || 0) },
    ];
  }, [analytics?.cumulative_pnl, netPnlNum]);

  const displayEqPoint =
    hoverIdx !== null && equitySeries[hoverIdx]
      ? equitySeries[hoverIdx]
      : equitySeries[equitySeries.length - 1];

  /* ── Actions ───────────────────────────────────────────────────── */
  const handleForceOpen = async () => {
    setActionBusy('force');
    try {
      const res = await api.mt5AccessOverride('open');
      if (res?.state) setAccessState(res.state);
      await onStartSession?.();
      showToast('MT5 override opened');
    } catch (err) {
      showToast(err?.message || 'Force open failed');
    } finally {
      setActionBusy('');
    }
  };

  const handleForceClose = async () => {
    setActionBusy('close');
    try {
      const res = await api.mt5AccessOverride('close');
      if (res?.state) setAccessState(res.state);
      showToast('MT5 closed via override');
    } catch (err) {
      showToast(err?.message || 'Force close failed');
    } finally {
      setActionBusy('');
    }
  };

  const handleReset = async () => {
    if (!window.confirm('Reset daily MT5 access counters and manual overrides?')) return;
    setActionBusy('reset');
    try {
      const res = await api.mt5AccessReset();
      if (res?.state) setAccessState(res.state);
      onRefresh?.();
      showToast('Daily state reset');
    } catch (err) {
      showToast(err?.message || 'Reset failed');
    } finally {
      setActionBusy('');
    }
  };

  const nowLeftPct = Math.min(99, Math.max(1, (clock.mins / 1440) * 100));

  return (
    <div className="tj-cockpit">
      {/* ── Top Clean Header Row ── */}
      <header className="tj-today-header">
        <div className="tj-today-left">
          <h1>Today</h1>
          <span className="tj-today-date">
            {clock.dateLabel}, {clock.hhmm} {clock.tzShort}
          </span>
        </div>

        <div className="tj-today-right">
          {isMt5Active ? (
            <div className="tj-status-pill open" title={`MT5 live (${mt5Mode || 'local'} mode)`}>
              <span className="tj-status-dot" />
              <span>LIVE · MT5 streaming</span>
            </div>
          ) : (
            <button
              type="button"
              className={`tj-status-pill ${isRuleLocked ? 'locked' : 'connect'}`}
              onClick={onStartSession}
              disabled={sessionStarting}
              id="start-session-btn"
              title={lockReason || 'Click to connect MetaTrader 5'}
            >
              <span className="tj-status-dot" />
              <span>
                {sessionStarting
                  ? 'SYNC · Connecting…'
                  : isRuleLocked
                  ? `LOCKED · ${activeSession ? 'Rule limit' : 'Out of session'}`
                  : 'CONNECT MT5'}
              </span>
            </button>
          )}
        </div>
      </header>

      {(actionToast || sessionMessage) && (
        <div className={`tj-inline-notice ${(sessionMessage || actionToast).includes('⚠️') ? 'warn' : ''}`}>
          <span>{sessionMessage || actionToast}</span>
          <button
            type="button"
            className="tj-inline-notice-close"
            aria-label="Dismiss message"
            onClick={() => {
              setActionToast('');
              onDismissSessionMessage?.();
            }}
          >
            ×
          </button>
        </div>
      )}

      {/* ── Upper Bento Row: Daily Loss Budget + Sessions ── */}
      <section className="tj-upper-grid" aria-label="Daily budget and trading sessions">
        {/* Card 1: Daily loss budget */}
        <div className="tj-card-box tj-budget-card">
          <div className="tj-card-head">
            <h2 className="tj-card-title">Daily loss budget</h2>
            <span className="tj-pill-chip">limit {maxDailyLossPct}%</span>
          </div>

          <div className="tj-budget-hero">
            <div className="tj-budget-val-row">
              <span className={`tj-budget-big tone-${budgetTone}`}>
                {dailyLossPct.toFixed(2)}
              </span>
              <span className="tj-budget-pct">%</span>
            </div>
            <div className="tj-budget-sub">
              used of {maxDailyLossPct}% allowed
            </div>
          </div>

          {/* 24-Segment LED Progress Track */}
          <div className="tj-seg-track" aria-label={`Daily loss used ${lossFillPct.toFixed(0)}%`}>
            {Array.from({ length: BUDGET_SEGMENTS }).map((_, i) => {
              const isLit = i < filledSegCount;
              const isStarter = filledSegCount === 0 && i === 0;
              return (
                <span
                  key={i}
                  className={`tj-seg-cell ${isLit ? `lit tone-${budgetTone}` : ''} ${
                    isStarter ? 'starter' : ''
                  }`}
                />
              );
            })}
          </div>

          {/* Hairline-divided 3-Stat Footer */}
          <div className="tj-budget-foot">
            <div className="tj-foot-stat">
              <span className="tj-foot-k">Session loss</span>
              <span className="tj-foot-v">
                {sessionLossPct.toFixed(2)} / {maxSessionLossPct}%
              </span>
            </div>
            <div className="tj-foot-stat">
              <span className="tj-foot-k">Trades today</span>
              <span className="tj-foot-v">
                {tradesToday} / {maxTradesDay}
              </span>
            </div>
            <div className="tj-foot-stat">
              <span className="tj-foot-k">Max lot</span>
              <span className="tj-foot-v">{maxLotSize}</span>
            </div>
          </div>
        </div>

        {/* Card 2: Sessions */}
        <div className="tj-card-box tj-sessions-card">
          <div className="tj-card-head">
            <h2 className="tj-card-title">Sessions</h2>
            <span className="tj-pill-chip accent">
              {activeSession
                ? `Active: ${activeSession.fullName}`
                : nextSession
                ? `Next: ${nextSession.fullName} ${nextSession.start}`
                : 'No sessions'}
            </span>
          </div>

          <div className="tj-sessions-list">
            {orderedSessions.map((s) => {
              const isNow = activeSession?.name === s.name;
              const hasEnded = !isNow && clock.mins >= s.endMins;
              let statusLabel = 'Upcoming';
              let statusTone = 'upcoming';
              if (s.blocked) {
                statusLabel = 'Blocked';
                statusTone = 'blocked';
              } else if (isNow) {
                statusLabel = 'Live';
                statusTone = 'live';
              } else if (hasEnded) {
                statusLabel = 'Ended';
                statusTone = 'ended';
              }

              return (
                <div key={s.name} className="tj-session-row">
                  <span className="tj-session-name">{s.fullName}</span>
                  <div className="tj-session-right">
                    <span className="tj-session-window">
                      {s.start} - {s.end}
                    </span>
                    <span className="tj-session-quota">
                      {s.taken}/{s.maxTrades}
                    </span>
                    <span className={`tj-session-pill ${statusTone}`}>{statusLabel}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 24-Hour Mini Timeline */}
          <div className="tj-mini-timeline">
            <div className="tj-now-pin" style={{ left: `${nowLeftPct}%` }}>
              <span className="tj-now-label">now {clock.hhmm}</span>
              <span className="tj-now-line" />
            </div>

            <div className="tj-timeline-track">
              {orderedSessions.map((s) => {
                const leftPct = (s.startMins / 1440) * 100;
                const spanMins = Math.max(30, s.endMins - s.startMins);
                const widthPct = Math.min(100 - leftPct, (spanMins / 1440) * 100);
                const isNow = activeSession?.name === s.name;
                return (
                  <div
                    key={s.name}
                    className={`tj-session-block ${isNow ? 'active' : ''}`}
                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    title={`${s.fullName}: ${s.start}-${s.end} (${s.taken}/${s.maxTrades})`}
                  />
                );
              })}
            </div>

            <div className="tj-timeline-axis">
              <span>00</span>
              <span>06</span>
              <span>12</span>
              <span>18</span>
              <span>24</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Lower Asymmetric Bento Row: Equity Curve + Session Performance ── */}
      <section className="tj-lower-grid" aria-label="Equity curve and session performance">
        {/* Card 3: Equity, last 30 days */}
        <div className="tj-card-box tj-equity-col">
          <div className="tj-card-head">
            <h2 className="tj-card-title">Equity, last 30 days</h2>
            {displayEqPoint && (
              <span className="tj-pill-chip">
                {displayEqPoint.date} · {displayEqPoint.val >= 0 ? '+' : '-'}$
                {Math.abs(displayEqPoint.val).toFixed(2)}
              </span>
            )}
          </div>
          <EquitySparkChart
            series={equitySeries}
            dailyLossLimitPct={maxDailyLossPct}
            hoverIdx={hoverIdx}
            onHoverIdx={setHoverIdx}
          />
        </div>

        {/* Card 4: Session performance (2x3 Bento Grid + Action Buttons) */}
        <div className="tj-card-box tj-metrics-col">
          <div className="tj-card-head">
            <h2 className="tj-card-title">Session performance</h2>
          </div>

          <div className="tj-perf-bento">
            <div className="tj-perf-cell">
              <span className="tj-perf-k">Net P&amp;L</span>
              <span
                className={`tj-perf-v ${
                  netPnlNum > 0 ? 'pos' : netPnlNum < 0 ? 'neg' : ''
                }`}
              >
                {netPnlFormatted}
              </span>
            </div>

            <div className="tj-perf-cell">
              <span className="tj-perf-k">Win rate</span>
              <span className="tj-perf-v">{winRateVal}</span>
            </div>

            <div className="tj-perf-cell">
              <span className="tj-perf-k">Risk / reward</span>
              <span className="tj-perf-v">{rrVal}</span>
            </div>

            <div className="tj-perf-cell">
              <span className="tj-perf-k">Expectancy</span>
              <span className="tj-perf-v">{expVal}</span>
            </div>

            <div className="tj-perf-cell">
              <span className="tj-perf-k">Profit factor</span>
              <span className="tj-perf-v">{pfVal}</span>
            </div>

            <div className="tj-perf-cell">
              <span className="tj-perf-k">Total trades</span>
              <span className="tj-perf-v">{tradesToday}</span>
            </div>
          </div>

          <div className="tj-metrics-actions">
            {mt5Mode === 'sync' && !isConnectorActive && onOpenOnboarding && (
              <button type="button" className="tj-action-pill" onClick={onOpenOnboarding}>
                Setup connector
              </button>
            )}
            <button
              type="button"
              className="tj-action-pill"
              onClick={handleReset}
              disabled={actionBusy === 'reset'}
              id="mt5-reset-day"
            >
              {actionBusy === 'reset' ? 'Resetting…' : 'Reset'}
            </button>
            {isMt5Active ? (
              <button
                type="button"
                className="tj-action-pill danger"
                onClick={handleForceClose}
                disabled={actionBusy === 'close'}
                id="mt5-force-close"
              >
                {actionBusy === 'close' ? 'Closing…' : 'Force close...'}
              </button>
            ) : (
              <button
                type="button"
                className="tj-action-pill accent"
                onClick={handleForceOpen}
                disabled={actionBusy === 'force'}
                id="mt5-force-open"
              >
                {actionBusy === 'force' ? 'Opening…' : 'Force open...'}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ── Expandable Details Drawer (Positions, Discipline & Access Log) ── */}
      <div className="tj-expand-center">
        <button
          type="button"
          className={`tj-expand-btn ${showDetails ? 'open' : ''}`}
          onClick={() => setShowDetails((v) => !v)}
          aria-expanded={showDetails}
        >
          <span>{showDetails ? 'Hide live positions & discipline' : 'Show live positions & discipline'}</span>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>
      </div>

      {showDetails && (
        <div className="tj-details-drawer">
          <div className="card" style={{ marginBottom: '18px' }}>
            <div className="card-header">
              <span className="card-title">
                Open Positions
                <InfoTip
                  title="Live Positions"
                  lines={['Streams open MT5 positions over WebSocket with 2s REST fallback.']}
                />
              </span>
            </div>
            <TradesTable positions={positions} />
          </div>

          <div className="content-grid" style={{ marginBottom: '18px' }}>
            <div className="card">
              <div className="card-header">
                <span className="card-title">
                  Discipline Score
                  <InfoTip
                    title="Scoring Formula"
                    lines={['Starts at 100. Deducts -40 out-of-session, -25 critical, -10 warning.']}
                  />
                </span>
              </div>
              <ScoreGauge score={score} />
            </div>

            <div className="card">
              <div className="card-header">
                <span className="card-title">Alert Feed</span>
              </div>
              <AlertFeed alerts={discipline?.alerts || []} />
            </div>
          </div>

          <div className="stats-grid" style={{ marginBottom: '18px' }}>
            <StatCard
              title="Patience Ratio"
              value={
                (stats.avg_loss_duration_minutes || 0) > 0
                  ? ((stats.avg_win_duration_minutes || 0) / stats.avg_loss_duration_minutes).toFixed(2)
                  : (stats.avg_win_duration_minutes || 0) > 0
                  ? '∞'
                  : '—'
              }
              type={(stats.avg_loss_duration_minutes || 0) > 0 && (stats.avg_win_duration_minutes || 0) / stats.avg_loss_duration_minutes > 1 ? 'profit' : 'loss'}
            />
            <StatCard
              title="Revenge Trades"
              value={stats.revenge_trades_count ?? 0}
              type={(stats.revenge_trades_count || 0) > 0 ? 'loss' : 'profit'}
            />
            <StatCard
              title="Avg Win Hold"
              value={`${stats.avg_win_duration_minutes ?? 0}m`}
              type="neutral"
            />
            <StatCard
              title="Account Equity"
              value={account ? `$${Number(account.equity || 0).toLocaleString()}` : '—'}
              type={account?.profit >= 0 ? 'profit' : account?.profit < 0 ? 'loss' : 'neutral'}
            />
          </div>

          <Suspense fallback={null}>
            <MT5AccessPanel wsStatus={accessState} />
          </Suspense>
        </div>
      )}
    </div>
  );
}
