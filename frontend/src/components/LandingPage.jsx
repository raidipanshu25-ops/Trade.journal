import { useState, useEffect, useRef, useCallback } from 'react';

const SYSTEMS = [
  {
    num: '01',
    role: 'Hardware Gatekeeper',
    name: 'MT5 Access',
    title: 'Closes MetaTrader 5 the moment a rule breaks',
    desc: 'Every 30 seconds, the controller audits session windows, daily loss limits, and trade counts. If you break your own plan, MT5 locks until the next approved session.',
    tags: ['30s Watchdog', 'Session Lock', 'Win32 Control'],
  },
  {
    num: '02',
    role: 'Behavioral Forensics',
    name: 'AXIOM AI',
    title: 'Radical honesty across every closed session',
    desc: 'Evaluates your session through Mark Douglas probabilities, Van Tharp R-multiples, disposition effect, revenge gaps, and fractional entry sizing.',
    tags: ['AgentRouter', 'R-Multiples', 'Tilt Autopsy'],
  },
  {
    num: '03',
    role: 'Multimodal Vision',
    name: 'Chart Vision',
    title: 'SMC & ICT structure grading from any chart',
    desc: 'Upload any screenshot to map BOS/CHoCH, unmitigated order blocks, fair value gaps, buy/sell liquidity sweeps, and A–F setup quality before entry.',
    tags: ['Order Blocks', 'FVG Scan', 'Liquidity Map'],
  },
  {
    num: '04',
    role: 'Anti-Tilt Guardrail',
    name: '48H Locker',
    title: 'Tighten risk instantly. Wait 48 hours to loosen.',
    desc: 'Lowering daily loss or max trades applies immediately. Raising limits mid-drawdown queues a 48-hour mandatory cooling-off timer you cannot bypass.',
    tags: ['Asymmetric Rules', 'Cooldown Timer', 'Zero Tilt'],
  },
  {
    num: '05',
    role: 'Real-Time Telemetry',
    name: 'Live Sync',
    title: '1-second WebSocket positions & equity feed',
    desc: 'Streams open positions, floating P&L, margin, and closed deals directly from desktop MT5 or MetaAPI Cloud into one unified command center.',
    tags: ['WebSocket', 'Local Connector', 'MetaAPI Cloud'],
  },
  {
    num: '06',
    role: 'Live Scoring',
    name: 'Discipline',
    title: '100-point daily report card for execution',
    desc: 'Automatic point deductions for out-of-session entries (-40), lot breaches (-25), session caps (-25), and sub-15-minute revenge trades (-10).',
    tags: ['Score Gauge', 'Revenge Filter', 'Audit Log'],
  },
];

const STACK_ITEMS = [
  { name: 'MT5 Sync', sup: 'live ws' },
  { name: 'AXIOM AI', sup: 'forensics' },
  { name: 'Chart Vision', sup: 'smc / ict' },
  { name: 'Rule Locker', sup: '48h lock' },
  { name: 'Morning Ritual', sup: 'pre-trade' },
  { name: 'Web Terminal', sup: 'execution' },
];

const RULES_IMPACT = [
  {
    tag: 'RULE 01 · CAPS',
    title: 'Session Trade Limits',
    meta: 'Asia · London · New York',
    desc: 'Define exact trade windows and per-session caps. Hit your max trades and MT5 locks until the next session opens.',
  },
  {
    tag: 'RULE 02 · DRAWDOWN',
    title: '0.8% Daily Loss Stop',
    meta: 'Capital Preservation',
    desc: 'Hard daily loss ceiling monitored continuously. Once breached, New York and remaining sessions lock for the day.',
  },
  {
    tag: 'RULE 03 · TIMING',
    title: 'Out-of-Session Block',
    meta: '-40 Discipline Penalty',
    desc: 'Eliminates impulsive midnight and dead-zone trades with immediate enforcement and full audit logging.',
  },
  {
    tag: 'RULE 04 · COOLDOWN',
    title: '15-Min Revenge Gap',
    meta: 'Emotional Circuit Breaker',
    desc: 'Flags rapid re-entries opened under 5–15 minutes after a loss before tilt turns one red trade into a blown week.',
  },
  {
    tag: 'RULE 05 · SIZING',
    title: 'Fractional Entry & Lot Guard',
    meta: '40–60% Initial Size',
    desc: 'Tracks XAUUSD and FX lot ceilings in real time and flags full-size impulsive entries on the first impulse.',
  },
  {
    tag: 'RULE 06 · AUDIT',
    title: 'Logged Emergency Override',
    meta: 'Zero Hidden Exceptions',
    desc: 'Every manual force-open is permanently timestamped and surfaced in your weekly review—exposing every time you fought your plan.',
  },
];

const QUOTES = [
  {
    text: 'You don’t build trading discipline by trying harder after a loss. You build it by making the wrong action impossible until the right action becomes automatic.',
    author: 'AXIOM Core Protocol',
    role: 'Behavioral Risk Architecture',
  },
  {
    text: 'Most journals only tell you why you blew an account yesterday. Trade.Journal shuts down the terminal before the revenge trade ever hits the order book.',
    author: 'MT5 Access Controller',
    role: '30-Second Watchdog Engine',
  },
];

const TICKER_ITEMS = [
  'XAUUSD',
  'DISCIPLINE',
  'EURUSD',
  'RISK CONTROL',
  'SMC / ICT',
  'MT5 SYNC',
  'ZERO REVENGE',
  'AXIOM AI',
  'EXPECTANCY',
  'PROP READY',
];

const STATEMENT_WORDS = [
  { t: 'Most', a: false },
  { t: 'trading', a: false },
  { t: 'journals', a: false },
  { t: 'only', a: true },
  { t: 'record', a: false },
  { t: 'losses', a: false },
  { t: 'after', a: false },
  { t: 'the', a: false },
  { t: 'damage', a: false },
  { t: 'is', a: false },
  { t: 'done.', a: false },
  { t: 'Trade.Journal', a: false },
  { t: 'pairs', a: false },
  { t: 'real-time', a: true },
  { t: 'MT5', a: false },
  { t: 'enforcement', a: false },
  { t: 'with', a: false },
  { t: 'AI', a: false },
  { t: 'forensics', a: false },
  { t: 'so', a: false },
  { t: 'discipline', a: true },
  { t: 'becomes', a: false },
  { t: 'automatic.', a: true },
];

export function LandingPage({ onGetStarted }) {
  const [loaderPct, setLoaderPct] = useState(0);
  const [loaderDone, setLoaderDone] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeQuote, setActiveQuote] = useState(0);
  const [quotesPaused, setQuotesPaused] = useState(false);
  const [marqueePaused, setMarqueePaused] = useState(false);
  const [activeCardIdx, setActiveCardIdx] = useState(1);
  const [heroSlide, setHeroSlide] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [heroSysIdx, setHeroSysIdx] = useState(1);
  const [revealedWords, setRevealedWords] = useState(0);
  const [cursorLabel, setCursorLabel] = useState('');
  const [cursorBig, setCursorBig] = useState(false);

  const rootRef = useRef(null);
  const dotsCanvasRef = useRef(null);
  const heroRef = useRef(null);
  const heroBar0Ref = useRef(null);
  const heroBar1Ref = useRef(null);
  const heroElapsedRef = useRef(0);
  const heroSysRailRef = useRef(null);
  const statementRef = useRef(null);
  const workSectionRef = useRef(null);
  const workPinRef = useRef(null);
  const trackRef = useRef(null);
  const cursorRef = useRef(null);
  const magRef = useRef(null);

  // ── 1. Fast Acid Loader Curtain (0 -> 100) ─────────────────────────
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setLoaderPct(100);
      setLoaderDone(true);
      setRevealedWords(STATEMENT_WORDS.length);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const duration = 680;

    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setLoaderPct(Math.round(eased * 100));
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setTimeout(() => setLoaderDone(true), 140);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // ── 2. Interactive Dot-Matrix Particle Hero ("TRADE / JOURNAL") ────
  useEffect(() => {
    const cv = dotsCanvasRef.current;
    const hero = heroRef.current;
    if (!cv || !hero) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0;
    let H = 0;
    let dpr = 1;
    let pts = [];
    let mx = -9999;
    let my = -9999;
    let t0 = performance.now();
    let lastW = 0;
    let visible = true;
    let raf = 0;

    const build = (settled = false) => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth;
      H = cv.clientHeight;
      if (!W || !H) return;
      cv.width = W * dpr;
      cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const mob = W < 760;
      const gap = mob ? 5 : 8;
      const off = document.createElement('canvas');
      off.width = W;
      off.height = H;
      const oc = off.getContext('2d');
      oc.fillStyle = '#fff';
      oc.textBaseline = 'alphabetic';

      const lines = ['TRADE', 'JOURNAL'];
      let fs = mob ? W * 0.42 : H * 0.43;
      const fontFamily = '"Big Shoulders Display", Impact, "Arial Black", sans-serif';
      oc.font = `900 ${fs}px ${fontFamily}`;
      const maxW = Math.max(...lines.map((l) => oc.measureText(l).width)) || 1;
      const targetW = mob ? (W - 40) * (H < 600 ? 0.84 : 0.96) : W * 0.56;
      fs *= targetW / maxW;
      oc.font = `900 ${fs}px ${fontFamily}`;

      const lh = fs * 0.82;
      const metaEl = hero.querySelector('.lp-hero-meta');
      const top = mob
        ? (metaEl ? metaEl.offsetTop - 32 - 2 * lh + fs * 0.08 : H * 0.36)
        : H * 0.1;

      const padX = mob ? 20 : Math.min(48, Math.max(20, W * 0.03334));
      lines.forEach((l, i) => {
        oc.fillText(l, padX, top + lh * (i + 1) - fs * 0.08);
      });

      const data = oc.getImageData(0, 0, W, H).data;
      pts = [];
      for (let y = 0; y < H; y += gap) {
        for (let x = 0; x < W; x += gap) {
          if (data[(y * W + x) * 4 + 3] > 128) {
            const st = reduce || settled;
            pts.push({
              hx: x,
              hy: y,
              x: st ? x : x + (Math.random() - 0.5) * W * 0.55,
              y: st ? y : H + Math.random() * H * 0.45,
              vx: 0,
              vy: 0,
              dl: (x / W) * 0.85 + Math.random() * 0.22,
              r: mob ? 1.45 : 2.15,
            });
          }
        }
      }
      lastW = W;
      t0 = settled ? performance.now() - 10000 : performance.now();
    };

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const el = (performance.now() - t0) / 1000;
      const R = W < 760 ? 60 : 135;

      for (const p of pts) {
        if (!reduce) {
          const active = el > p.dl + 0.25 ? 0.065 : 0;
          let ax = (p.hx - p.x) * active;
          let ay = (p.hy - p.y) * active;
          const dx = p.x - mx;
          const dy = p.y - my;
          const dd = dx * dx + dy * dy;
          if (dd < R * R) {
            const f = (1 - Math.sqrt(dd) / R) * 7.5;
            const a = Math.atan2(dy, dx);
            ax += Math.cos(a) * f;
            ay += Math.sin(a) * f;
          }
          p.vx = (p.vx + ax) * 0.82;
          p.vy = (p.vy + ay) * 0.82;
          p.x += p.vx;
          p.y += p.vy;
        }
        const off = Math.hypot(p.x - p.hx, p.y - p.hy);
        ctx.fillStyle = off > 6 ? '#D4FF3F' : '#ECEAE4';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, 6.28318);
        ctx.fill();
      }

      raf = !reduce && visible ? requestAnimationFrame(draw) : 0;
    };

    const go = () => {
      build(false);
      if (raf) cancelAnimationFrame(raf);
      draw();
    };

    if (document.fonts && document.fonts.load) {
      document.fonts.load('900 100px "Big Shoulders Display"').then(go, go);
    } else {
      go();
    }

    const obs = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible && !raf && !reduce && pts.length) {
        raf = requestAnimationFrame(draw);
      }
    });
    obs.observe(cv);

    let rt = null;
    const onResize = () => {
      clearTimeout(rt);
      rt = setTimeout(() => {
        if (cv.clientWidth === lastW && cv.clientHeight === H) return;
        build(cv.clientWidth === lastW);
        if (reduce || !raf) draw();
      }, 200);
    };
    window.addEventListener('resize', onResize);

    const onPointerMove = (e) => {
      const r = cv.getBoundingClientRect();
      mx = e.clientX - r.left;
      my = e.clientY - r.top;
    };
    const onPointerLeave = () => {
      mx = -9999;
      my = -9999;
    };
    hero.addEventListener('pointermove', onPointerMove);
    hero.addEventListener('pointerleave', onPointerLeave);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      clearTimeout(rt);
      obs.disconnect();
      window.removeEventListener('resize', onResize);
      hero.removeEventListener('pointermove', onPointerMove);
      hero.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  // ── 3. Scroll-Driven Statement Word Reveal & Horizontal Work Track ─
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setRevealedWords(STATEMENT_WORDS.length);
      return;
    }

    let rafId = 0;

    const onScroll = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;

        // Word-by-word illumination
        const stEl = statementRef.current;
        if (stEl) {
          const rect = stEl.getBoundingClientRect();
          const vh = window.innerHeight || 800;
          const start = vh * 0.86;
          const end = vh * 0.28;
          const progress = Math.min(1, Math.max(0, (start - rect.top) / (start - end)));
          setRevealedWords(Math.round(progress * STATEMENT_WORDS.length));
        }

        // Horizontal pinned track on desktop
        const workEl = workSectionRef.current;
        const trackEl = trackRef.current;
        if (workEl && trackEl && window.innerWidth > 760) {
          const rect = workEl.getBoundingClientRect();
          const vh = window.innerHeight || 800;
          const totalScroll = Math.max(1, workEl.offsetHeight - vh);
          const scrolled = Math.min(totalScroll, Math.max(0, -rect.top));
          const progress = scrolled / totalScroll;
          const maxShift = Math.max(0, trackEl.scrollWidth - window.innerWidth + 48);
          trackEl.style.transform = `translate3d(${-progress * maxShift}px, 0, 0)`;
          const idx = Math.min(SYSTEMS.length, Math.max(1, Math.round(progress * (SYSTEMS.length - 1)) + 1));
          setActiveCardIdx(idx);
        } else if (trackEl && window.innerWidth <= 760) {
          trackEl.style.transform = 'none';
        }
      });
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // ── 4. Scroll Reveal Observer (.lp-rv) ─────────────────────────────
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const els = root.querySelectorAll('.lp-rv');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      els.forEach((el) => el.classList.add('in'));
      return;
    }

    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, []);

  // ── 5. Quote Auto-Rotator ──────────────────────────────────────────
  useEffect(() => {
    if (quotesPaused) return;
    const id = setInterval(() => {
      setActiveQuote((q) => (q + 1) % QUOTES.length);
    }, 6500);
    return () => clearInterval(id);
  }, [quotesPaused]);

  // ── 6. Custom Acid Cursor + Magnetic CTA Button ────────────────────
  useEffect(() => {
    const canHover = window.matchMedia('(hover: hover)').matches;
    if (!canHover) return;
    const cur = cursorRef.current;
    if (!cur) return;

    let cx = -100;
    let cy = -100;
    let tx = -100;
    let ty = -100;
    let raf = 0;

    const loop = () => {
      cx += (tx - cx) * 0.22;
      cy += (ty - cy) * 0.22;
      cur.style.transform = `translate3d(${cx}px, ${cy}px, 0) translate(-50%, -50%)`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const onMove = (e) => {
      tx = e.clientX;
      ty = e.clientY;
      const target = e.target.closest?.('[data-cur]');
      if (target) {
        setCursorBig(true);
        setCursorLabel(target.getAttribute('data-cur') || 'OPEN');
      } else {
        setCursorBig(false);
        setCursorLabel('');
      }
    };

    const mag = magRef.current;
    const onMagMove = (e) => {
      if (!mag) return;
      const r = mag.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) * 0.32;
      const dy = (e.clientY - (r.top + r.height / 2)) * 0.32;
      mag.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    };
    const onMagLeave = () => {
      if (mag) mag.style.transform = 'translate3d(0, 0, 0)';
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    mag?.addEventListener('pointermove', onMagMove);
    mag?.addEventListener('pointerleave', onMagLeave);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      mag?.removeEventListener('pointermove', onMagMove);
      mag?.removeEventListener('pointerleave', onMagLeave);
    };
  }, []);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  const scrollToSection = useCallback((id) => {
    setMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const stepWorkCard = useCallback((dir) => {
    const workEl = workSectionRef.current;
    if (!workEl || window.innerWidth <= 760) return;
    const vh = window.innerHeight || 800;
    const totalScroll = Math.max(1, workEl.offsetHeight - vh);
    const nextIdx = Math.min(SYSTEMS.length, Math.max(1, activeCardIdx + dir));
    const targetProgress = (nextIdx - 1) / (SYSTEMS.length - 1);
    const top = workEl.offsetTop + targetProgress * totalScroll;
    window.scrollTo({ top, behavior: 'smooth' });
  }, [activeCardIdx]);

  // ── 7. Hero Showcase 5-Second Auto-Slider & Progress Slidebar ──────
  useEffect(() => {
    const f0 = heroBar0Ref.current;
    const f1 = heroBar1Ref.current;
    if (f0) f0.style.transform = 'scaleX(0)';
    if (f1) f1.style.transform = 'scaleX(0)';
    if (!loaderDone) return;

    const activeBar = heroSlide === 0 ? f0 : f1;
    if (activeBar) {
      activeBar.style.transform = `scaleX(${Math.min(1, heroElapsedRef.current / 5000)})`;
    }
    if (heroPaused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let raf = 0;
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(100, Math.max(0, now - last));
      last = now;
      heroElapsedRef.current += dt;
      const pct = Math.min(1, heroElapsedRef.current / 5000);
      if (activeBar) activeBar.style.transform = `scaleX(${pct})`;
      if (heroElapsedRef.current >= 5000) {
        heroElapsedRef.current = 0;
        setHeroSlide((s) => (s === 0 ? 1 : 0));
        return;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [loaderDone, heroPaused, heroSlide]);

  const goToHeroSlide = useCallback((idx) => {
    const target = ((idx % 2) + 2) % 2;
    heroElapsedRef.current = 0;
    if (heroBar0Ref.current) heroBar0Ref.current.style.transform = 'scaleX(0)';
    if (heroBar1Ref.current) heroBar1Ref.current.style.transform = 'scaleX(0)';
    setHeroSlide(target);
  }, []);

  const getHeroSysCardStep = (rail) => {
    const firstCard = rail.firstElementChild;
    return (firstCard ? firstCard.offsetWidth : 340) + 20;
  };

  const stepHeroSystemCard = useCallback((dir) => {
    const rail = heroSysRailRef.current;
    if (!rail) return;
    const step = getHeroSysCardStep(rail);
    const nextIdx = Math.min(SYSTEMS.length, Math.max(1, heroSysIdx + dir));
    setHeroSysIdx(nextIdx);
    rail.scrollTo({ left: (nextIdx - 1) * step, behavior: 'smooth' });
  }, [heroSysIdx]);

  const handleHeroSysScroll = useCallback(() => {
    const rail = heroSysRailRef.current;
    if (!rail) return;
    const step = getHeroSysCardStep(rail);
    const idx = Math.min(SYSTEMS.length, Math.max(1, Math.round(rail.scrollLeft / step) + 1));
    setHeroSysIdx(idx);
  }, []);

  /** Render one system feature card cleanly across both the hero slide and lower systems showcase. */
  const renderSystemCard = (sys, extraClass = '', tabIndex = undefined) => (
    <button
      key={sys.num}
      type="button"
      className={extraClass ? `lp-card ${extraClass}` : 'lp-card'}
      onClick={onGetStarted}
      data-cur="OPEN"
      tabIndex={tabIndex}
    >
      <div className="top">
        <span>{sys.role}</span>
        <span>{sys.num} / {String(SYSTEMS.length).padStart(2, '0')}</span>
      </div>
      <span className="idx">{sys.num}</span>
      <div>
        <h3>{sys.name}</h3>
        <p className="ttl">{sys.title}</p>
        <p className="ds">{sys.desc}</p>
        <div className="rs">
          {sys.tags.map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
        </div>
      </div>
    </button>
  );

  return (
    <div ref={rootRef} className="lp-root" id="lp-top">
      <style>{`
        .lp-root {
          --lp-bg: #09090A;
          --lp-panel: #141416;
          --lp-bone: #ECEAE4;
          --lp-smoke: #BAB8B1;
          --lp-dim: #46464D;
          --lp-acid: #D4FF3F;
          --lp-d: "Big Shoulders Display", Impact, "Arial Black", sans-serif;
          --lp-b: "Familjen Grotesk", "Inter", system-ui, sans-serif;
          --lp-m: "JetBrains Mono", monospace;
          --lp-pad: clamp(20px, 3.334vw, 48px);
          --lp-ease: cubic-bezier(.16, 1, .3, 1);

          background: var(--lp-bg);
          color: var(--lp-bone);
          font-family: var(--lp-b);
          font-size: clamp(17.5px, 1.18vw, 19.5px);
          line-height: 1.55;
          min-height: 100vh;
          overflow-x: clip;
          position: relative;
          -webkit-font-smoothing: antialiased;
        }
        .lp-root *, .lp-root *::before, .lp-root *::after {
          box-sizing: border-box;
        }
        .lp-root ::selection {
          background: var(--lp-acid);
          color: var(--lp-bg);
        }
        .lp-pad {
          padding-left: var(--lp-pad);
          padding-right: var(--lp-pad);
        }
        .lp-disp {
          font-family: var(--lp-d);
          font-weight: 900;
          text-transform: uppercase;
          line-height: 0.84;
          letter-spacing: -0.005em;
        }
        .lp-kick {
          display: flex;
          align-items: center;
          gap: 12px;
          font-size: clamp(16px, 1.25vw, 19px);
          color: #D6D4CE;
          font-weight: 500;
        }
        .lp-kick i {
          width: 9px;
          height: 9px;
          background: var(--lp-acid);
          display: inline-block;
          flex-shrink: 0;
        }
        .lp-kick b {
          font-family: var(--lp-d);
          font-weight: 800;
          font-size: 26px;
          color: var(--lp-bone);
          letter-spacing: 0.02em;
        }

        /* ── Loader ── */
        .lp-loader {
          position: fixed;
          inset: 0;
          z-index: 90;
          background: var(--lp-acid);
          color: var(--lp-bg);
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          padding: var(--lp-pad);
          transition: transform 0.75s var(--lp-ease), visibility 0.75s;
        }
        .lp-loader.done {
          transform: translateY(-102%);
          visibility: hidden;
          pointer-events: none;
        }
        .lp-loader .n {
          font-family: var(--lp-d);
          font-weight: 900;
          font-size: clamp(120px, 22vw, 300px);
          line-height: 0.8;
          font-variant-numeric: tabular-nums;
        }
        .lp-loader .t {
          font-size: 16px;
          max-width: 24ch;
          padding-bottom: 12px;
          font-weight: 500;
        }

        /* ── Top Nav (difference blend) ── */
        .lp-nav {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          z-index: 40;
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px var(--lp-pad);
          mix-blend-mode: difference;
          color: #ffffff;
          gap: 24px;
        }
        .lp-nav .me {
          background: none;
          border: none;
          color: inherit;
          cursor: pointer;
          font-family: var(--lp-d);
          font-weight: 800;
          font-size: clamp(25px, 1.9vw, 28px);
          line-height: 36px;
          text-transform: uppercase;
          letter-spacing: 0.03em;
          padding: 0;
        }
        .lp-nav ul {
          display: flex;
          align-items: center;
          gap: clamp(22px, 2.4vw, 36px);
          list-style: none;
          font-size: clamp(16px, 1.32vw, 18.5px);
          font-weight: 500;
          letter-spacing: 0.015em;
          margin: 0;
          padding: 0;
        }
        .lp-nav-btn {
          background: none;
          border: none;
          color: inherit;
          font: inherit;
          cursor: pointer;
          position: relative;
          display: inline-block;
          overflow: hidden;
          padding: 0;
          line-height: 1.3;
        }
        .lp-nav-btn span {
          display: block;
          transition: transform 0.5s var(--lp-ease);
        }
        .lp-nav-btn::after {
          content: attr(data-t);
          position: absolute;
          left: 0;
          top: 100%;
          color: var(--lp-acid);
          transition: transform 0.5s var(--lp-ease);
        }
        .lp-nav-btn:hover span,
        .lp-nav-btn:hover::after {
          transform: translateY(-100%);
        }
        .lp-nav-cta {
          background: #ffffff;
          color: #09090A;
          border: none;
          border-radius: 999px;
          padding: 9px 22px;
          font-family: var(--lp-b);
          font-size: clamp(15px, 1.18vw, 17px);
          font-weight: 700;
          letter-spacing: 0.01em;
          cursor: pointer;
          transition: transform 0.3s var(--lp-ease), background 0.3s;
        }
        .lp-nav-cta:hover {
          transform: translateY(-1px);
          background: var(--lp-acid);
        }

        /* ── Mobile Toggle & Drawer ── */
        .lp-mtog {
          all: unset;
          display: none;
          align-items: center;
          gap: 10px;
          cursor: pointer;
          font-family: var(--lp-d);
          font-weight: 800;
          font-size: 20px;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          line-height: 1;
          padding: 8px 0 8px 12px;
          margin: -8px 0;
        }
        .lp-mtog .sq {
          width: 9px;
          height: 9px;
          background: var(--lp-acid);
          transition: transform 0.7s var(--lp-ease);
        }
        .lp-mtog .lb {
          display: block;
          height: 1em;
          overflow: hidden;
        }
        .lp-mtog .lb span {
          display: block;
          height: 1em;
          line-height: 1;
          transition: transform 0.7s var(--lp-ease);
        }
        .lp-mtog.open .lb span { transform: translateY(-100%); }
        .lp-mtog.open .sq { transform: rotate(225deg); }

        .lp-mnav {
          position: fixed;
          inset: 0;
          z-index: 35;
          background: var(--lp-bg);
          display: flex;
          flex-direction: column;
          padding: 88px var(--lp-pad) 28px;
          overflow-y: auto;
        }
        .lp-mn-k {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 16px;
          color: var(--lp-smoke);
          padding-bottom: 16px;
        }
        .lp-mn-k span {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .lp-mn-k i {
          width: 8px;
          height: 8px;
          background: var(--lp-acid);
          display: inline-block;
        }
        .lp-mn-l {
          list-style: none;
          border-top: 1px solid #222226;
          margin: 0;
          padding: 0;
        }
        .lp-mn-l li {
          border-bottom: 1px solid #222226;
        }
        .lp-mn-l button {
          all: unset;
          width: 100%;
          box-sizing: border-box;
          display: grid;
          grid-template-columns: 36px 1fr auto;
          align-items: center;
          padding: 13px 0 9px;
          color: var(--lp-bone);
          cursor: pointer;
        }
        .lp-mn-n {
          font-size: 15px;
          color: var(--lp-acid);
          font-variant-numeric: tabular-nums;
          align-self: start;
          padding-top: 6px;
        }
        .lp-mn-t {
          display: block;
          font-family: var(--lp-d);
          font-weight: 900;
          text-transform: uppercase;
          font-size: clamp(44px, 12.4vw, 64px);
          line-height: 0.86;
          letter-spacing: -0.005em;
          transition: transform 0.5s var(--lp-ease), color 0.3s;
        }
        .lp-mn-a {
          font-size: 22px;
          color: var(--lp-acid);
          opacity: 0;
          transform: translateX(-10px);
          transition: opacity 0.3s, transform 0.5s var(--lp-ease);
        }
        .lp-mn-l button:hover .lp-mn-t {
          color: var(--lp-acid);
          transform: translateX(10px);
        }
        .lp-mn-l button:hover .lp-mn-a {
          opacity: 1;
          transform: none;
        }
        .lp-mn-f {
          margin-top: auto;
          padding-top: 28px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
          flex-wrap: wrap;
        }

        /* ── Hero ── */
        .lp-hero {
          position: relative;
          height: 100svh;
          min-height: 620px;
          overflow: clip;
        }
        .lp-hero-slider-track {
          display: flex;
          width: 200%;
          height: 100%;
          transition: transform 0.85s var(--lp-ease);
          will-change: transform;
        }
        .lp-hero-slide {
          flex: 0 0 50%;
          width: 50%;
          height: 100%;
          position: relative;
          overflow: hidden;
        }
        .lp-hero-bg-art {
          position: absolute;
          right: -6vw;
          top: 0;
          height: 100%;
          width: min(62vw, 900px);
          z-index: 0;
          pointer-events: none;
          opacity: 0.42;
          mask-image: radial-gradient(ellipse at 65% 45%, #000 32%, transparent 78%);
          -webkit-mask-image: radial-gradient(ellipse at 65% 45%, #000 32%, transparent 78%);
        }
        .lp-dots {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          display: block;
          z-index: 1;
        }
        .lp-hero-meta {
          position: absolute;
          left: var(--lp-pad);
          right: var(--lp-pad);
          bottom: clamp(74px, 8.8vh, 100px);
          z-index: 2;
          display: grid;
          grid-template-columns: 1.25fr 1fr 1fr auto;
          gap: 24px;
          align-items: end;
          font-size: 16px;
        }
        .lp-hero-meta .lead {
          font-family: var(--lp-d);
          font-weight: 800;
          font-size: clamp(28px, 2.7vw, 42px);
          text-transform: uppercase;
          line-height: 0.94;
          letter-spacing: 0.005em;
        }
        .lp-hero-meta .lead em {
          font-style: normal;
          color: var(--lp-acid);
        }
        .lp-hero-meta p {
          color: rgba(236, 234, 228, 0.9);
          font-size: clamp(17px, 1.38vw, 20.5px);
          line-height: 1.5;
          letter-spacing: 0.005em;
          max-width: 34ch;
          margin: 0;
        }
        .lp-hero-actions {
          display: flex;
          align-items: center;
          gap: 18px;
        }
        .lp-hero-launch {
          background: var(--lp-acid);
          color: var(--lp-bg);
          border: none;
          padding: 13px 26px;
          border-radius: 999px;
          font-family: var(--lp-b);
          font-size: 16px;
          font-weight: 700;
          cursor: pointer;
          transition: transform 0.35s var(--lp-ease), box-shadow 0.35s;
          white-space: nowrap;
        }
        .lp-hero-launch:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 28px rgba(212, 255, 63, 0.25);
        }
        .lp-scroll {
          display: flex;
          align-items: center;
          gap: 10px;
          color: #D4D2CC;
          font-size: 16px;
          font-weight: 500;
        }
        .lp-scroll i {
          width: 1px;
          height: 44px;
          background: var(--lp-dim);
          position: relative;
          overflow: hidden;
          display: block;
        }
        .lp-scroll i::after {
          content: "";
          position: absolute;
          left: 0;
          top: -100%;
          width: 1px;
          height: 100%;
          background: var(--lp-acid);
          animation: lp-drip 2s var(--lp-ease) infinite;
        }
        @keyframes lp-drip {
          to { top: 100%; }
        }

        /* ── Hero Slide 02: Systems That Protect Edge ── */
        .lp-hs {
          display: flex;
          flex-direction: column;
          justify-content: center;
          padding-top: clamp(76px, 9.5vh, 102px);
          padding-bottom: clamp(68px, 8.5vh, 92px);
        }
        .lp-hs-head {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 24px;
          margin-bottom: clamp(18px, 2.6vh, 30px);
        }
        .lp-hs-head h2 {
          font-size: clamp(44px, 5.4vw, 88px);
          margin: 0;
        }
        .lp-hs-rail {
          display: flex;
          gap: 20px;
          padding: 0 var(--lp-pad);
          overflow-x: auto;
          scroll-snap-type: x proximity;
          scrollbar-width: none;
          -ms-overflow-style: none;
        }
        .lp-hs-rail::-webkit-scrollbar {
          display: none;
        }
        .lp-hs-card {
          flex: 0 0 clamp(295px, 26vw, 410px);
          height: clamp(315px, 47svh, 445px);
          padding: clamp(20px, 2vw, 26px);
          scroll-snap-align: start;
        }
        .lp-hs-card .top {
          font-size: 16.5px;
        }
        .lp-hs-card .idx {
          font-size: clamp(68px, 7.2vw, 120px);
        }
        .lp-hs-card h3 {
          font-size: clamp(32px, 3vw, 48px);
          margin: 0 0 8px 0;
        }
        .lp-hs-card .ttl {
          font-size: 19px;
          line-height: 1.3;
          margin: 0 0 8px 0;
        }
        .lp-hs-card .ds {
          font-size: 16.5px;
          line-height: 1.5;
        }
        .lp-hs-card:hover .ds {
          max-height: 120px;
        }

        /* ── Persistent 5s Progress Slidebar ── */
        .lp-hero-slidebar {
          position: absolute;
          left: var(--lp-pad);
          right: var(--lp-pad);
          bottom: clamp(14px, 2vh, 22px);
          z-index: 6;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          padding-top: 10px;
          border-top: 1px solid rgba(255, 255, 255, 0.09);
          background: linear-gradient(180deg, rgba(9, 9, 10, 0) 0%, rgba(9, 9, 10, 0.78) 100%);
        }
        .lp-hsb-tabs {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
          flex: 1;
          max-width: 520px;
        }
        .lp-hsb-tab {
          background: none;
          border: none;
          padding: 0;
          color: var(--lp-smoke);
          cursor: pointer;
          text-align: left;
          display: flex;
          flex-direction: column;
          gap: 6px;
          font-family: var(--lp-b);
          transition: color 0.25s;
        }
        .lp-hsb-tab:hover,
        .lp-hsb-tab.active {
          color: var(--lp-bone);
        }
        .lp-hsb-meta {
          display: flex;
          align-items: baseline;
          gap: 9px;
          font-size: 16.5px;
          font-weight: 500;
          letter-spacing: 0.02em;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .lp-hsb-meta b {
          font-family: var(--lp-m);
          font-size: 15.5px;
          font-weight: 700;
          color: var(--lp-smoke);
          transition: color 0.25s;
        }
        .lp-hsb-tab.active .lp-hsb-meta b {
          color: var(--lp-acid);
        }
        .lp-hsb-track {
          position: relative;
          width: 100%;
          height: 3px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.14);
          overflow: hidden;
        }
        .lp-hsb-fill {
          position: absolute;
          inset: 0;
          background: var(--lp-acid);
          transform-origin: left center;
          transform: scaleX(0);
          will-change: transform;
        }
        .lp-hsb-ctrl {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-shrink: 0;
        }
        .lp-hsb-count {
          font-family: var(--lp-d);
          font-weight: 800;
          font-size: 20px;
          line-height: 1;
          color: var(--lp-smoke);
          letter-spacing: 0.04em;
          font-variant-numeric: tabular-nums;
          margin-right: 4px;
        }
        .lp-hsb-count b {
          color: var(--lp-acid);
          font-weight: 800;
        }
        .lp-hsb-btn {
          width: 38px;
          height: 38px;
          font-size: 16.5px;
        }

        /* ── Statement & About (01) ── */
        .lp-about {
          padding-top: clamp(110px, 13vw, 200px);
          padding-bottom: clamp(60px, 8vw, 120px);
        }
        .lp-about .lp-kick {
          margin-bottom: 36px;
        }
        .lp-say {
          font-size: clamp(32px, 4vw, 60px);
          line-height: 1.1;
          letter-spacing: -0.02em;
          max-width: 920px;
          font-weight: 400;
        }
        .lp-say .w {
          color: #6E6E76;
          transition: color 0.25s ease;
        }
        .lp-say .w.on {
          color: var(--lp-bone);
        }
        .lp-say .w.a.on {
          color: var(--lp-acid);
        }

        .lp-phases {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 24px;
          margin-top: clamp(56px, 7vw, 110px);
          padding-top: 36px;
          border-top: 1px solid #26262C;
        }
        .lp-ph-n {
          font-family: var(--lp-d);
          font-weight: 800;
          text-transform: uppercase;
          font-size: clamp(34px, 3.2vw, 50px);
          line-height: 0.9;
          margin: 0 0 14px 0;
          color: var(--lp-bone);
        }
        .lp-ph-p {
          color: #D4D2CC;
          font-size: clamp(16.5px, 1.2vw, 19px);
          line-height: 1.55;
          margin: 0 0 18px 0;
        }
        .lp-ph-sk {
          font-family: var(--lp-m);
          font-size: 14.5px;
          font-weight: 600;
          color: var(--lp-acid);
          letter-spacing: 0.04em;
          text-transform: uppercase;
          margin: 0;
        }

        /* ── Stats ── */
        .lp-stats {
          display: grid;
          grid-template-columns: 1fr 1fr 1.35fr 1fr;
          gap: 24px;
          padding-top: clamp(56px, 7vw, 100px);
        }
        .lp-stat .v {
          white-space: nowrap;
          font-family: var(--lp-d);
          font-weight: 900;
          font-size: clamp(60px, 8.2vw, 136px);
          line-height: 0.8;
          display: block;
        }
        .lp-stat .v sup {
          font-size: 0.42em;
          vertical-align: top;
          color: var(--lp-acid);
          margin-left: 4px;
        }
        .lp-stat .l {
          display: block;
          margin-top: 16px;
          color: #D4D2CC;
          font-size: clamp(16px, 1.18vw, 18.5px);
          line-height: 1.4;
          max-width: 24ch;
        }

        /* ── Horizontal Pinned Work Track (02) ── */
        .lp-work {
          padding-top: clamp(100px, 12vw, 180px);
          height: 360vh;
          position: relative;
        }
        .lp-work-sticky {
          position: sticky;
          top: 0;
          height: 100svh;
          display: flex;
          flex-direction: column;
          justify-content: center;
          overflow: hidden;
        }
        .lp-work-head {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 24px;
          margin-bottom: 36px;
        }
        .lp-work-head h2 {
          font-size: clamp(64px, 9.5vw, 160px);
          margin: 0;
        }
        .lp-work-right {
          display: flex;
          align-items: center;
          gap: 18px;
        }
        .lp-work-prog {
          font-family: var(--lp-d);
          font-weight: 800;
          font-size: 28px;
          color: var(--lp-smoke);
          font-variant-numeric: tabular-nums;
        }
        .lp-work-prog b {
          color: var(--lp-acid);
          font-weight: 800;
        }
        .lp-step-arrows {
          display: flex;
          gap: 8px;
        }
        .lp-arrow-btn {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          border: 1px solid var(--lp-dim);
          background: transparent;
          color: var(--lp-bone);
          cursor: pointer;
          display: grid;
          place-items: center;
          font-size: 17px;
          transition: border-color 0.25s, color 0.25s, background 0.25s;
        }
        .lp-arrow-btn:hover {
          border-color: var(--lp-acid);
          background: var(--lp-acid);
          color: var(--lp-bg);
        }
        .lp-pin {
          display: flex;
          align-items: center;
          overflow: visible;
        }
        .lp-track {
          display: flex;
          gap: 20px;
          padding: 0 var(--lp-pad);
          will-change: transform;
        }
        .lp-card {
          color: inherit;
          flex: 0 0 clamp(320px, 34vw, 500px);
          height: min(64svh, 580px);
          background: var(--lp-panel);
          position: relative;
          overflow: hidden;
          padding: 30px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          cursor: pointer;
          isolation: isolate;
          border: 1px solid rgba(255, 255, 255, 0.04);
          text-align: left;
          font-family: inherit;
        }
        .lp-card::before {
          content: "";
          position: absolute;
          inset: 0;
          background: var(--lp-acid);
          transform: translateY(101%);
          transition: transform 0.8s var(--lp-ease);
          z-index: -1;
        }
        .lp-card .top {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          color: #D0CEC7;
          font-size: 16px;
          transition: color 0.5s;
        }
        .lp-card .idx {
          font-family: var(--lp-d);
          font-weight: 900;
          font-size: clamp(120px, 13vw, 210px);
          line-height: 0.75;
          color: transparent;
          -webkit-text-stroke: 1.5px var(--lp-dim);
          transition: -webkit-text-stroke-color 0.5s, transform 0.9s var(--lp-ease);
        }
        .lp-card h3 {
          font-family: var(--lp-d);
          font-weight: 900;
          text-transform: uppercase;
          font-size: clamp(44px, 4.3vw, 70px);
          line-height: 0.86;
          margin: 0 0 12px 0;
        }
        .lp-card .ttl {
          font-size: clamp(19px, 1.38vw, 22px);
          font-weight: 500;
          line-height: 1.28;
          margin: 0 0 14px 0;
        }
        .lp-card .ds {
          font-size: 16.5px;
          color: #D4D2CC;
          line-height: 1.52;
          max-height: 0;
          opacity: 0;
          overflow: hidden;
          margin: 0;
          transition: max-height 0.8s var(--lp-ease), opacity 0.5s, color 0.5s;
        }
        .lp-card .rs {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          margin-top: 14px;
        }
        .lp-card .rs span {
          font-size: 14.5px;
          padding: 7px 14px;
          border-radius: 999px;
          background: #1f1f24;
          color: #ECEAE4;
          transition: background 0.5s, color 0.5s;
        }
        @media (hover: hover) {
          .lp-card:hover::before { transform: none; }
          .lp-card:hover { color: var(--lp-bg); }
          .lp-card:hover .top,
          .lp-card:hover .ds { color: #26290f; }
          .lp-card:hover .idx {
            -webkit-text-stroke-color: var(--lp-bg);
            transform: translateY(-8px);
          }
          .lp-card:hover .ds {
            max-height: 180px;
            opacity: 1;
          }
          .lp-card:hover .rs span {
            background: rgba(9, 9, 10, 0.12);
            color: var(--lp-bg);
          }
        }

        /* ── Giant Stack List (03) ── */
        .lp-products {
          padding-top: clamp(110px, 13vw, 200px);
        }
        .lp-products .lp-kick {
          margin-bottom: 28px;
        }
        .lp-plist {
          font-family: var(--lp-d);
          font-weight: 900;
          text-transform: uppercase;
          font-size: clamp(58px, 9.8vw, 168px);
          line-height: 0.9;
          letter-spacing: -0.005em;
          margin: 0;
        }
        .lp-plist button {
          all: unset;
          cursor: pointer;
          display: inline-flex;
          align-items: flex-start;
          gap: 0.06em;
          color: var(--lp-bone);
          transition: color 0.35s;
        }
        .lp-plist button sup {
          white-space: nowrap;
          font-family: var(--lp-b);
          font-weight: 500;
          font-size: clamp(15.5px, 1.3vw, 20px);
          text-transform: none;
          letter-spacing: 0;
          color: #D0CEC7;
          margin-top: 0.85em;
          transition: color 0.35s;
        }
        .lp-plist .sep {
          color: var(--lp-dim);
          margin: 0 0.14em;
        }
        .lp-plist:hover button {
          color: var(--lp-dim);
        }
        .lp-plist button:hover {
          color: var(--lp-acid);
        }
        .lp-plist button:hover sup {
          color: var(--lp-bone);
        }
        .lp-pnote {
          margin-top: 32px;
          color: #D4D2CC;
          font-size: clamp(17px, 1.25vw, 20px);
          line-height: 1.55;
          max-width: 58ch;
        }

        /* ── Process & Manifesto (04) ── */
        .lp-process {
          padding-top: clamp(110px, 13vw, 200px);
        }
        .lp-process .lp-kick {
          margin-bottom: 48px;
        }
        .lp-steps {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
        }
        .lp-step {
          background: var(--lp-panel);
          padding: 32px;
          min-height: 400px;
          display: flex;
          flex-direction: column;
          border: 1px solid rgba(255, 255, 255, 0.04);
        }
        .lp-step .n {
          font-family: var(--lp-d);
          font-weight: 900;
          font-size: 96px;
          line-height: 0.8;
          color: var(--lp-acid);
        }
        .lp-step h3 {
          font-family: var(--lp-d);
          font-weight: 800;
          text-transform: uppercase;
          font-size: 44px;
          line-height: 0.9;
          margin: auto 0 16px;
          padding-top: 56px;
        }
        .lp-step p {
          color: #D4D2CC;
          font-size: clamp(16.5px, 1.2vw, 19px);
          line-height: 1.55;
          margin: 0;
        }
        .lp-step .tag {
          margin-top: 20px;
          font-size: 16.5px;
          font-weight: 600;
          color: var(--lp-bone);
          font-family: var(--lp-m);
        }
        .lp-manifesto {
          display: grid;
          grid-template-columns: repeat(12, 1fr);
          gap: 24px;
          margin-top: clamp(80px, 9vw, 136px);
        }
        .lp-manifesto h3 {
          grid-column: 1 / 9;
          font-family: var(--lp-d);
          font-weight: 900;
          text-transform: uppercase;
          font-size: clamp(46px, 6.8vw, 108px);
          line-height: 0.88;
          margin: 0;
        }
        .lp-manifesto h3 em {
          font-style: normal;
          color: var(--lp-acid);
        }
        .lp-manifesto p {
          grid-column: 9 / 13;
          color: #D4D2CC;
          font-size: clamp(17px, 1.25vw, 20px);
          line-height: 1.55;
          align-self: end;
          margin: 0;
        }

        /* ── Rules Grid (05) ── */
        .lp-xp {
          padding-top: clamp(110px, 13vw, 200px);
        }
        .lp-xp .lp-kick {
          margin-bottom: 48px;
        }
        .lp-xgrid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 52px 24px;
        }
        .lp-x .y {
          font-family: var(--lp-d);
          font-weight: 800;
          font-size: 30px;
          color: var(--lp-acid);
          text-transform: uppercase;
          line-height: 1;
        }
        .lp-x h4 {
          font-weight: 500;
          font-size: clamp(23px, 1.65vw, 27px);
          line-height: 1.2;
          margin: 14px 0 6px;
        }
        .lp-x .c {
          color: var(--lp-bone);
          opacity: 0.9;
          font-size: 16.5px;
          font-weight: 500;
        }
        .lp-x p {
          color: #D4D2CC;
          font-size: clamp(16.5px, 1.18vw, 18.5px);
          line-height: 1.55;
          margin-top: 10px;
          max-width: 38ch;
        }

        /* ── Quotes (06) ── */
        .lp-words {
          padding-top: clamp(110px, 13vw, 200px);
        }
        .lp-words .lp-kick {
          margin-bottom: 40px;
        }
        .lp-qwrap {
          position: relative;
          min-height: clamp(280px, 30vw, 420px);
        }
        .lp-q {
          position: absolute;
          inset: 0;
          opacity: 0;
          visibility: hidden;
          transition: opacity 0.8s var(--lp-ease), visibility 0.8s;
        }
        .lp-q.on {
          opacity: 1;
          visibility: visible;
        }
        .lp-q blockquote {
          font-size: clamp(26px, 3.2vw, 48px);
          line-height: 1.12;
          letter-spacing: -0.02em;
          max-width: 28ch;
          margin: 0;
        }
        .lp-q blockquote::before {
          content: "“";
          font-family: var(--lp-d);
          font-weight: 900;
          color: var(--lp-acid);
          display: block;
          font-size: 1.6em;
          line-height: 0.6;
          margin-bottom: 0.15em;
        }
        .lp-q .who {
          margin-top: 28px;
          display: flex;
          gap: 14px;
          font-size: clamp(17px, 1.22vw, 19.5px);
          color: #D4D2CC;
          flex-wrap: wrap;
        }
        .lp-q .who b {
          color: var(--lp-bone);
          font-weight: 600;
        }
        .lp-qnav {
          display: flex;
          gap: 10px;
          margin-top: 24px;
          align-items: center;
        }
        .lp-qnav .dot {
          all: unset;
          cursor: pointer;
          width: 48px;
          height: 4px;
          background: var(--lp-dim);
          transition: background 0.4s;
        }
        .lp-qnav .dot.on {
          background: var(--lp-acid);
        }
        .lp-ctl {
          all: unset;
          box-sizing: border-box;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 9px;
          height: 38px;
          padding: 0 16px 0 14px;
          border-radius: 999px;
          box-shadow: inset 0 0 0 1.5px var(--lp-dim);
          color: #D4D2CC;
          font: 600 15px/1 var(--lp-b);
          white-space: nowrap;
          transition: color 0.3s, box-shadow 0.3s;
          margin-left: 14px;
        }
        .lp-ctl:hover {
          color: var(--lp-bone);
          box-shadow: inset 0 0 0 1.5px var(--lp-acid);
        }
        .lp-ctl i {
          width: 8px;
          height: 10px;
          border-left: 2.5px solid var(--lp-acid);
          border-right: 2.5px solid var(--lp-acid);
          box-sizing: border-box;
        }
        .lp-ctl[aria-pressed="true"] i {
          width: 0;
          height: 0;
          border-left: 9px solid var(--lp-acid);
          border-right: 0;
          border-top: 5.5px solid transparent;
          border-bottom: 5.5px solid transparent;
        }

        /* ── Marquee Strip ── */
        .lp-brands {
          margin-top: clamp(100px, 12vw, 180px);
          overflow: hidden;
          white-space: nowrap;
          position: relative;
        }
        .lp-brands.paused .lp-track2,
        .lp-brands:hover .lp-track2 {
          animation-play-state: paused;
        }
        .lp-track2 {
          display: inline-flex;
          gap: 48px;
          font-family: var(--lp-d);
          font-weight: 900;
          text-transform: uppercase;
          font-size: clamp(54px, 7.6vw, 110px);
          line-height: 1;
          color: transparent;
          -webkit-text-stroke: 1.2px #4a4a50;
          animation: lp-mq 46s linear infinite;
        }
        .lp-track2 span:nth-child(4n+1) {
          color: var(--lp-bone);
          -webkit-text-stroke: 0;
        }
        @keyframes lp-mq {
          to { transform: translateX(-50%); }
        }
        .lp-brands .lp-ctl {
          position: absolute;
          right: var(--lp-pad);
          top: 50%;
          transform: translateY(-50%);
          background: rgba(9, 9, 10, 0.85);
          margin-left: 0;
        }

        /* ── Contact / CTA (07) ── */
        .lp-contact {
          padding-top: clamp(110px, 13vw, 200px);
          padding-bottom: 36px;
        }
        .lp-contact .lp-kick {
          margin-bottom: 24px;
        }
        .lp-contact h2 {
          font-size: clamp(82px, 14.5vw, 240px);
          margin: 0;
        }
        .lp-contact h2 .acid {
          color: var(--lp-acid);
        }
        .lp-crow {
          display: grid;
          grid-template-columns: repeat(12, 1fr);
          gap: 24px;
          margin-top: 52px;
          align-items: center;
        }
        .lp-crow p {
          grid-column: 1 / 6;
          color: #D4D2CC;
          font-size: clamp(17px, 1.25vw, 20px);
          line-height: 1.55;
          margin: 0;
        }
        .lp-mail {
          all: unset;
          cursor: pointer;
          grid-column: 6 / 11;
          font-size: clamp(24px, 2.6vw, 40px);
          letter-spacing: -0.02em;
          justify-self: start;
          position: relative;
          color: var(--lp-bone);
        }
        .lp-mail::after {
          content: "";
          position: absolute;
          left: 0;
          right: 0;
          bottom: -4px;
          height: 2px;
          background: var(--lp-acid);
          transform-origin: left;
          transition: transform 0.6s var(--lp-ease);
        }
        .lp-mail:hover::after {
          transform: scaleX(0);
          transform-origin: right;
        }
        .lp-mag {
          border: none;
          cursor: pointer;
          grid-column: 11 / 13;
          justify-self: end;
          width: clamp(144px, 11.5vw, 182px);
          aspect-ratio: 1;
          border-radius: 50%;
          background: var(--lp-acid);
          color: var(--lp-bg);
          display: grid;
          place-items: center;
          text-align: center;
          font-family: var(--lp-b);
          font-weight: 700;
          font-size: 18px;
          line-height: 1.2;
          will-change: transform;
          transition: transform 0.25s ease-out;
        }
        .lp-links {
          display: flex;
          gap: 28px;
          margin-top: 40px;
          font-size: 18px;
        }
        .lp-links button {
          all: unset;
          cursor: pointer;
          color: #D4D2CC;
          transition: color 0.3s;
        }
        .lp-links button:hover {
          color: var(--lp-acid);
        }
        .lp-foot {
          margin-top: clamp(72px, 9vw, 130px);
          display: flex;
          justify-content: space-between;
          color: #C8C6C0;
          font-size: 16px;
          gap: 16px;
          flex-wrap: wrap;
        }
        .lp-foot a {
          color: inherit;
          text-decoration: none;
        }
        .lp-foot a:hover {
          color: var(--lp-acid);
        }

        /* ── Custom Cursor ── */
        .lp-cur {
          position: fixed;
          left: 0;
          top: 0;
          width: 12px;
          height: 12px;
          border-radius: 50%;
          background: var(--lp-acid);
          pointer-events: none;
          z-index: 80;
          transform: translate3d(-100px, -100px, 0) translate(-50%, -50%);
          display: grid;
          place-items: center;
          color: var(--lp-bg);
          font-family: var(--lp-m);
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.08em;
          transition: width 0.35s var(--lp-ease), height 0.35s var(--lp-ease), background 0.3s, color 0.3s;
        }
        .lp-cur.big {
          width: 84px;
          height: 84px;
          background: var(--lp-bg);
          color: var(--lp-acid);
          border: 1.5px solid var(--lp-acid);
        }
        @media (hover: none) {
          .lp-cur { display: none; }
        }

        /* ── Scroll Reveal ── */
        .lp-rv {
          opacity: 0;
          transform: translateY(36px);
          transition: opacity 0.8s var(--lp-ease), transform 0.8s var(--lp-ease);
        }
        .lp-rv.in {
          opacity: 1;
          transform: none;
        }

        @media (prefers-reduced-motion: reduce) {
          .lp-rv { opacity: 1; transform: none; transition: none; }
          .lp-track2, .lp-scroll i::after { animation: none !important; }
          .lp-hero-slider-track { transition: none; }
        }

        /* ── Responsive ── */
        @media (max-width: 760px) {
          .lp-nav ul { display: none; }
          .lp-mtog { display: inline-flex; }
          .lp-hero { height: 100svh; min-height: 540px; }
          .lp-hero-bg-art { width: 100%; right: 0; opacity: 0.25; }
          .lp-hero-meta {
            grid-template-columns: 1fr;
            gap: 12px;
            bottom: 72px;
          }
          .lp-hs {
            padding-top: 72px;
            padding-bottom: 66px;
          }
          .lp-hs-head {
            margin-bottom: 14px;
          }
          .lp-hs-head h2 {
            font-size: clamp(38px, 11vw, 56px);
          }
          .lp-hs-head .lp-step-arrows {
            display: flex;
          }
          .lp-card.lp-hs-card {
            flex: 0 0 80vw;
            height: clamp(255px, 43svh, 330px);
            min-height: 0;
            padding: 18px;
          }
          .lp-card.lp-hs-card .idx {
            font-size: 72px;
          }
          .lp-card.lp-hs-card h3 {
            font-size: 32px;
          }
          .lp-hsb-count {
            display: none;
          }
          .lp-scroll { display: none; }
          .lp-phases { grid-template-columns: 1fr; gap: 28px; }
          .lp-stats { grid-template-columns: 1fr 1fr; row-gap: 36px; }
          .lp-stat .v { font-size: 56px; }
          .lp-work { height: auto; padding-top: 88px; }
          .lp-work-sticky { position: static; height: auto; overflow: visible; }
          .lp-work-head { flex-direction: column; align-items: flex-start; gap: 16px; }
          .lp-step-arrows { display: none; }
          .lp-track {
            flex-direction: column;
            padding: 0 var(--lp-pad);
            transform: none !important;
          }
          .lp-card {
            flex: none;
            height: auto;
            min-height: 330px;
            padding: 24px;
          }
          .lp-card .ds {
            max-height: none;
            opacity: 1;
          }
          .lp-card .idx { font-size: 104px; }
          .lp-steps, .lp-xgrid { grid-template-columns: 1fr; }
          .lp-step { min-height: 0; padding: 24px; }
          .lp-step .n { font-size: 72px; }
          .lp-step h3 { padding-top: 36px; font-size: 38px; }
          .lp-manifesto { grid-template-columns: 1fr; }
          .lp-manifesto h3, .lp-manifesto p { grid-column: auto; }
          .lp-crow { grid-template-columns: 1fr; }
          .lp-crow p, .lp-mail, .lp-mag { grid-column: auto; }
          .lp-mag { justify-self: start; }
          .lp-qwrap { min-height: 380px; }
          .lp-brands .lp-ctl { display: none; }
        }
      `}</style>

      {/* ── Acid Loader Curtain ── */}
      <div className={`lp-loader ${loaderDone ? 'done' : ''}`} aria-hidden="true">
        <span className="n">{loaderPct}</span>
        <span className="t">Trade.Journal — Discipline &amp; AI Forensics</span>
      </div>

      {/* ── Fixed Top Navigation (Difference Blend) ── */}
      <header className="lp-nav">
        <button
          type="button"
          className="me"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          Trade.Journal
        </button>

        <ul>
          <li>
            <button type="button" className="lp-nav-btn" data-t="Systems" onClick={() => scrollToSection('lp-systems')}>
              <span>Systems</span>
            </button>
          </li>
          <li>
            <button type="button" className="lp-nav-btn" data-t="Stack" onClick={() => scrollToSection('lp-stack')}>
              <span>Stack</span>
            </button>
          </li>
          <li>
            <button type="button" className="lp-nav-btn" data-t="Protocol" onClick={() => scrollToSection('lp-protocol')}>
              <span>Protocol</span>
            </button>
          </li>
          <li>
            <button type="button" className="lp-nav-btn" data-t="Rules" onClick={() => scrollToSection('lp-rules')}>
              <span>Rules</span>
            </button>
          </li>
          <li>
            <button type="button" className="lp-nav-btn" data-t="Login" onClick={onGetStarted}>
              <span>Login</span>
            </button>
          </li>
          <li>
            <button type="button" className="lp-nav-cta" onClick={onGetStarted} data-cur="OPEN">
              Launch App
            </button>
          </li>
        </ul>

        <button
          type="button"
          className={`lp-mtog ${menuOpen ? 'open' : ''}`}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setMenuOpen((o) => !o)}
        >
          <span className="sq" aria-hidden="true" />
          <span className="lb" aria-hidden="true">
            <span>Menu</span>
            <span>Close</span>
          </span>
        </button>
      </header>

      {/* ── Mobile Full-Screen Nav Drawer ── */}
      {menuOpen && (
        <div className="lp-mnav" role="dialog" aria-modal="true" aria-label="Menu">
          <p className="lp-mn-k">
            <span><i />Index</span>
            <span>Trade.Journal — MT5 + AXIOM</span>
          </p>
          <nav aria-label="Mobile menu">
            <ol className="lp-mn-l">
              {[
                { num: '01', label: 'Philosophy', id: 'lp-about' },
                { num: '02', label: 'Systems', id: 'lp-systems' },
                { num: '03', label: 'Stack', id: 'lp-stack' },
                { num: '04', label: 'Protocol', id: 'lp-protocol' },
                { num: '05', label: 'Rules', id: 'lp-rules' },
                { num: '06', label: 'Start Now', id: 'lp-contact' },
              ].map((item) => (
                <li key={item.num}>
                  <button type="button" onClick={() => scrollToSection(item.id)}>
                    <span className="lp-mn-n">{item.num}</span>
                    <span className="lp-mn-t">{item.label}</span>
                    <span className="lp-mn-a" aria-hidden="true">→</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>
          <div className="lp-mn-f">
            <button type="button" className="lp-hero-launch" onClick={() => { setMenuOpen(false); onGetStarted(); }}>
              Enter Trading Journal →
            </button>
          </div>
        </div>
      )}

      {/* ── Hero Section (5s Auto-Switcher + Progress Slidebar) ── */}
      <section className="lp-hero" ref={heroRef}>
        <div
          className="lp-hero-slider-track"
          style={{ transform: `translate3d(-${heroSlide * 50}%, 0, 0)` }}
        >
          {/* ── Slide 01: Trade.Journal Dot-Matrix Hero ── */}
          <div
            className="lp-hero-slide"
            aria-hidden={heroSlide !== 0}
            style={{ pointerEvents: heroSlide === 0 ? 'auto' : 'none' }}
          >
            {/* Subtle geometric candlestick backdrop on the right */}
            <svg className="lp-hero-bg-art" viewBox="0 0 800 900" fill="none" aria-hidden="true">
              <defs>
                <linearGradient id="lpCandles" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ECEAE4" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#ECEAE4" stopOpacity="0.03" />
                </linearGradient>
              </defs>
              <g stroke="#2a2a30" strokeWidth="1">
                {[150, 300, 450, 600, 750].map((y) => (
                  <line key={y} x1="0" y1={y} x2="800" y2={y} strokeDasharray="4 6" />
                ))}
              </g>
              {[
                { x: 120, y: 540, h: 120, wy1: 500, wy2: 690 },
                { x: 195, y: 480, h: 110, wy1: 440, wy2: 620 },
                { x: 270, y: 420, h: 140, wy1: 380, wy2: 590 },
                { x: 345, y: 460, h: 90, wy1: 420, wy2: 580 },
                { x: 420, y: 340, h: 150, wy1: 290, wy2: 520 },
                { x: 495, y: 290, h: 130, wy1: 240, wy2: 460 },
                { x: 570, y: 240, h: 160, wy1: 190, wy2: 430 },
                { x: 645, y: 180, h: 140, wy1: 130, wy2: 360 },
              ].map((c, idx) => (
                <g key={idx}>
                  <line x1={c.x + 18} y1={c.wy1} x2={c.x + 18} y2={c.wy2} stroke="#8B8B90" strokeOpacity="0.35" strokeWidth="2" />
                  <rect
                    x={c.x}
                    y={c.y}
                    width="36"
                    height={c.h}
                    fill={idx === 7 ? '#D4FF3F' : 'url(#lpCandles)'}
                    fillOpacity={idx === 7 ? 0.35 : 1}
                  />
                </g>
              ))}
              <path
                d="M 80 650 C 200 600, 310 510, 420 430 C 510 365, 590 290, 720 150"
                stroke="#D4FF3F"
                strokeOpacity="0.4"
                strokeWidth="2"
              />
            </svg>

            <canvas ref={dotsCanvasRef} className="lp-dots" aria-hidden="true" />

            <div className="lp-hero-meta">
              <div className="lead">
                A journal that <em>enforces</em>
                <br />
                what you plan
              </div>
              <p>Real-time MT5 sync, AI behavioral forensics, and automated rule enforcement.</p>
              <p>Built for prop-firm discipline. Live WebSocket telemetry &amp; Chart Vision AI.</p>
              <div className="lp-hero-actions">
                <button
                  type="button"
                  className="lp-hero-launch"
                  onClick={onGetStarted}
                  data-cur="LAUNCH"
                  tabIndex={heroSlide === 0 ? undefined : -1}
                >
                  Get Started →
                </button>
                <div className="lp-scroll" aria-hidden="true">
                  <i />
                  Scroll
                </div>
              </div>
            </div>
          </div>

          {/* ── Slide 02: Systems That Protect Edge ── */}
          <div
            className="lp-hero-slide lp-hs"
            aria-hidden={heroSlide !== 1}
            style={{ pointerEvents: heroSlide === 1 ? 'auto' : 'none' }}
          >
            <div className="lp-hs-head lp-pad">
              <h2 className="lp-disp">
                Systems that
                <br />
                protect edge
              </h2>

              <div className="lp-work-right">
                <div className="lp-step-arrows">
                  <button
                    type="button"
                    className="lp-arrow-btn"
                    aria-label="Previous system card"
                    onClick={() => stepHeroSystemCard(-1)}
                    tabIndex={heroSlide === 1 ? undefined : -1}
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    className="lp-arrow-btn"
                    aria-label="Next system card"
                    onClick={() => stepHeroSystemCard(1)}
                    tabIndex={heroSlide === 1 ? undefined : -1}
                  >
                    →
                  </button>
                </div>
                <div className="lp-work-prog">
                  <b>{String(heroSysIdx).padStart(2, '0')}</b> / {String(SYSTEMS.length).padStart(2, '0')}
                </div>
              </div>
            </div>

            <div
              className="lp-hs-rail"
              ref={heroSysRailRef}
              onScroll={handleHeroSysScroll}
            >
              {SYSTEMS.map((sys) =>
                renderSystemCard(sys, 'lp-hs-card', heroSlide === 1 ? undefined : -1)
              )}
            </div>
          </div>
        </div>

        {/* ── Persistent 5-Second Progress Slidebar & Controls ── */}
        <div
          className="lp-hero-slidebar"
          role="region"
          aria-label="Hero slidebar controls"
        >
          <div className="lp-hsb-tabs">
            {[
              { id: 0, num: '01', label: 'Trade.Journal' },
              { id: 1, num: '02', label: 'Systems That Protect Edge' },
            ].map((item) => {
              const active = heroSlide === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`lp-hsb-tab ${active ? 'active' : ''}`}
                  onClick={() => goToHeroSlide(item.id)}
                  aria-current={active ? 'true' : undefined}
                >
                  <span className="lp-hsb-meta">
                    <b>{item.num}</b>
                    <span>{item.label}</span>
                  </span>
                  <span className="lp-hsb-track" aria-hidden="true">
                    <span
                      ref={item.id === 0 ? heroBar0Ref : heroBar1Ref}
                      className="lp-hsb-fill"
                    />
                  </span>
                </button>
              );
            })}
          </div>

          <div className="lp-hsb-ctrl">
            <span className="lp-hsb-count" aria-live="polite">
              <b>{String(heroSlide + 1).padStart(2, '0')}</b> / 02
            </span>
            <button
              type="button"
              className="lp-arrow-btn lp-hsb-btn"
              aria-label={heroPaused ? 'Resume 5-second auto-slide' : 'Pause 5-second auto-slide'}
              title={heroPaused ? 'Resume auto-slide' : 'Pause auto-slide'}
              onClick={() => setHeroPaused((p) => !p)}
            >
              {heroPaused ? '▶' : '❚❚'}
            </button>
            <button
              type="button"
              className="lp-arrow-btn lp-hsb-btn"
              aria-label="Previous hero slide"
              onClick={() => goToHeroSlide(heroSlide - 1)}
            >
              ←
            </button>
            <button
              type="button"
              className="lp-arrow-btn lp-hsb-btn"
              aria-label="Next hero slide"
              onClick={() => goToHeroSlide(heroSlide + 1)}
            >
              →
            </button>
          </div>
        </div>
      </section>

      {/* ── 01 Philosophy & Editorial Statement ── */}
      <section className="lp-about lp-pad" id="lp-about">
        <h2 className="lp-kick lp-rv">
          <i />
          <b>01</b> Philosophy
        </h2>

        <p className="lp-say" ref={statementRef}>
          {STATEMENT_WORDS.map((word, idx) => (
            <span key={idx}>
              <span className={`w ${word.a ? 'a' : ''} ${idx < revealedWords ? 'on' : ''}`}>
                {word.t}
              </span>{' '}
            </span>
          ))}
        </p>

        <div className="lp-phases">
          <article className="lp-rv">
            <h3 className="lp-ph-n">Sync</h3>
            <p className="lp-ph-p">
              Continuous 1-second WebSocket streaming from MetaTrader 5 Desktop or MetaAPI Cloud. Every entry, exit, lot size, and floating drawdown logged with zero manual spreadsheets.
            </p>
            <p className="lp-ph-sk">MT5 Desktop · MetaAPI · Local Connector</p>
          </article>
          <article className="lp-rv">
            <h3 className="lp-ph-n">Analyze</h3>
            <p className="lp-ph-p">
              AXIOM audits every session for disposition effect, revenge windows, tilt sizing, and R-multiple expectancy—while Chart Vision grades your SMC/ICT setups from screenshots.
            </p>
            <p className="lp-ph-sk">AXIOM AI · Chart Vision · Edge Forensics</p>
          </article>
          <article className="lp-rv">
            <h3 className="lp-ph-n">Enforce</h3>
            <p className="lp-ph-p">
              When daily loss, session trade limits, or out-of-window triggers fire, the Access Controller closes MT5 and locks your rules with a mandatory 48-hour loosening timer.
            </p>
            <p className="lp-ph-sk">MT5 Access Control · 48H Rule Lock</p>
          </article>
        </div>

        <div className="lp-stats lp-rv">
          <p className="lp-stat">
            <span className="v">1<sup>s</sup></span>
            <span className="l">Live WebSocket trade sync latency</span>
          </p>
          <p className="lp-stat">
            <span className="v">100<sup>%</sup></span>
            <span className="l">Automated rule enforcement</span>
          </p>
          <p className="lp-stat">
            <span className="v">0.8<sup>%</sup></span>
            <span className="l">Daily drawdown safety ceiling</span>
          </p>
          <p className="lp-stat">
            <span className="v">48<sup>H</sup></span>
            <span className="l">Cooldown lock on rule loosening</span>
          </p>
        </div>
      </section>

      {/* ── 02 Horizontal Pinned Systems Track ── */}
      <section className="lp-work" id="lp-systems" ref={workSectionRef}>
        <div className="lp-work-sticky" ref={workPinRef}>
          <div className="lp-work-head lp-pad">
            <div>
              <div className="lp-kick" style={{ marginBottom: 16 }}>
                <i />
                <b>02</b> Core systems
              </div>
              <h2 className="lp-disp">
                Systems that
                <br />
                protect edge
              </h2>
            </div>

            <div className="lp-work-right">
              <div className="lp-step-arrows">
                <button
                  type="button"
                  className="lp-arrow-btn"
                  aria-label="Previous system"
                  onClick={() => stepWorkCard(-1)}
                >
                  ←
                </button>
                <button
                  type="button"
                  className="lp-arrow-btn"
                  aria-label="Next system"
                  onClick={() => stepWorkCard(1)}
                >
                  →
                </button>
              </div>
              <div className="lp-work-prog">
                <b>{String(activeCardIdx).padStart(2, '0')}</b> / {String(SYSTEMS.length).padStart(2, '0')}
              </div>
            </div>
          </div>

          <div className="lp-pin">
            <div className="lp-track" ref={trackRef}>
              {SYSTEMS.map((sys) => renderSystemCard(sys))}
            </div>
          </div>
        </div>
      </section>

      {/* ── 03 Integrated Trading Stack ── */}
      <section className="lp-products lp-pad" id="lp-stack">
        <div className="lp-kick lp-rv">
          <i />
          <b>03</b> Six integrated engines, built into one workspace
        </div>
        <p className="lp-plist lp-rv">
          {STACK_ITEMS.map((item, i) => (
            <span key={item.name}>
              <button type="button" onClick={onGetStarted} data-cur="ENTER">
                {item.name}
                <sup>{item.sup} ↗</sup>
              </button>
              {i < STACK_ITEMS.length - 1 && <span className="sep">/</span>}
            </span>
          ))}
        </p>
        <p className="lp-pnote lp-rv">
          Connected end-to-end with your Windows MT5 terminal, PostgreSQL/SQLite persistence, and live AgentRouter AI coaching.
        </p>
      </section>

      {/* ── 04 Protocol & Manifesto ── */}
      <section className="lp-process lp-pad" id="lp-protocol">
        <div className="lp-kick lp-rv">
          <i />
          <b>04</b> How the discipline protocol works
        </div>

        <div className="lp-steps">
          <div className="lp-step lp-rv">
            <span className="n">01</span>
            <h3>Pre-Trade</h3>
            <p>
              Every session begins with the Morning Ritual and rule confirmation. Confirm your max lot size, daily drawdown stop, and session windows before the terminal opens.
            </p>
            <span className="tag">Morning Ritual + Gatekeeper</span>
          </div>
          <div className="lp-step lp-rv">
            <span className="n">02</span>
            <h3>In-Session</h3>
            <p>
              The 30-second MT5 watchdog monitors live trades, session caps, and equity drawdown. Hit your limit or trade outside your window and MT5 closes automatically.
            </p>
            <span className="tag">30s Watchdog Loop</span>
          </div>
          <div className="lp-step lp-rv">
            <span className="n">03</span>
            <h3>Post-Trade</h3>
            <p>
              Instant post-trade reflection prompts capture mindset and execution notes, while AXIOM generates a data-backed psychological autopsy at the end of every session.
            </p>
            <span className="tag">AXIOM AI + Vision</span>
          </div>
        </div>

        <div className="lp-manifesto">
          <h3 className="lp-rv">
            Where most journals log past mistakes, we intervene <em>before entry.</em>
          </h3>
          <p className="lp-rv">
            Tightening your risk takes effect immediately. Trying to loosen your max trades or daily loss mid-session activates a mandatory 48-hour cooldown lock—so tilt never rewrites your rules.
          </p>
        </div>
      </section>

      {/* ── 05 Rules Grid ── */}
      <section className="lp-xp lp-pad" id="lp-rules">
        <div className="lp-kick lp-rv">
          <i />
          <b>05</b> Rules that cannot be broken
        </div>

        <div className="lp-xgrid">
          {RULES_IMPACT.map((rule) => (
            <div key={rule.tag} className="lp-x lp-rv">
              <div className="y">{rule.tag}</div>
              <h4>{rule.title}</h4>
              <div className="c">{rule.meta}</div>
              <p>{rule.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── 06 Quotes Switcher ── */}
      <section className="lp-words lp-pad">
        <div className="lp-kick lp-rv">
          <i />
          <b>06</b> Built on institutional discipline
        </div>

        <div className="lp-qwrap lp-rv" aria-live="off">
          {QUOTES.map((q, idx) => (
            <div key={idx} className={`lp-q ${activeQuote === idx ? 'on' : ''}`}>
              <blockquote>{q.text}</blockquote>
              <div className="who">
                <b>{q.author}</b>
                <span>{q.role}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="lp-qnav" role="group" aria-label="Choose a principle">
          {QUOTES.map((_, idx) => (
            <button
              key={idx}
              type="button"
              className={`dot ${activeQuote === idx ? 'on' : ''}`}
              aria-label={`Principle ${idx + 1}`}
              onClick={() => setActiveQuote(idx)}
            />
          ))}
          <button
            type="button"
            className="ctl lp-ctl"
            aria-pressed={quotesPaused}
            onClick={() => setQuotesPaused((p) => !p)}
          >
            <i aria-hidden="true" />
            <span>{quotesPaused ? 'Play' : 'Pause'}</span>
          </button>
        </div>
      </section>

      {/* ── Marquee Strip ── */}
      <div
        className={`lp-brands ${marqueePaused ? 'paused' : ''}`}
        role="region"
        aria-label="Trading focus areas"
      >
        <div className="lp-track2">
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, i) => (
            <span key={i}>{item}</span>
          ))}
        </div>
        <button
          type="button"
          className="lp-ctl"
          aria-pressed={marqueePaused}
          aria-label={marqueePaused ? 'Resume ticker' : 'Pause ticker'}
          onClick={() => setMarqueePaused((p) => !p)}
        >
          <i aria-hidden="true" />
          <span>{marqueePaused ? 'Play' : 'Pause'}</span>
        </button>
      </div>

      {/* ── 07 Contact / Final CTA & Footer ── */}
      <section className="lp-contact lp-pad" id="lp-contact">
        <div className="lp-kick lp-rv">
          <i />
          <b>07</b> Start trading with structure
        </div>

        <h2 className="lp-disp">
          <span>Let’s build</span>
          <br />
          <span>
            your <span className="acid">edge</span>
          </span>
        </h2>

        <div className="lp-crow">
          <p className="lp-rv">
            Connect your MetaTrader 5 terminal, lock your session parameters, and let AXIOM audit every decision in real time. Ready when you are.
          </p>
          <button
            type="button"
            className="lp-mail lp-rv"
            onClick={onGetStarted}
            data-cur="GO"
          >
            Launch Dashboard →
          </button>
          <button
            type="button"
            ref={magRef}
            className="lp-mag"
            onClick={onGetStarted}
            data-cur="START"
          >
            <span>
              Enter
              <br />
              Journal
            </span>
          </button>
        </div>

        <div className="lp-links">
          <button type="button" onClick={onGetStarted}>Open Dashboard ↗</button>
          <button type="button" onClick={() => scrollToSection('lp-systems')}>Core Systems ↑</button>
          <button type="button" onClick={() => scrollToSection('lp-rules')}>Discipline Rules ↑</button>
        </div>

        <div className="lp-foot">
          <span>Trade.Journal — Built for Serious Traders</span>
          <a
            href="#lp-top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            Back to top ↑
          </a>
        </div>
      </section>

      {/* ── Custom Acid Cursor Dot ── */}
      <div
        ref={cursorRef}
        className={`lp-cur ${cursorBig ? 'big' : ''}`}
        aria-hidden="true"
      >
        {cursorBig ? cursorLabel : ''}
      </div>
    </div>
  );
}
