import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { createTiltHandlers } from '../utils/tilt';
import { formatCurrency } from '../utils/formatters';

const cardTilt = createTiltHandlers(5.5);
const mockupTilt = createTiltHandlers(7);

const PRESETS = [
  { label: 'Light', count: 2, cost: 15 },
  { label: 'Typical', count: 4, cost: 25 },
  { label: 'Heavy', count: 7, cost: 45 },
];

const STEPS = [
  {
    num: '01',
    title: 'Log or Try Demo',
    desc: 'Add recurring plans, free trials, and hidden notice periods—zero bank credentials required.',
  },
  {
    num: '02',
    title: 'Spot the Real Deadline',
    desc: 'SilentKill subtracts the notice window in UTC, flags ≤ 3d urgent traps, and exports .ics reminders.',
  },
  {
    num: '03',
    title: 'Kill & Save Annually',
    desc: 'Copy your personalized cancellation script, beat retention loops, and track verified yearly savings.',
  },
];

const useAnimatedNumber = (target, duration = 360) => {
  const [val, setVal] = useState(target);
  const prevRef = useRef(target);

  useEffect(() => {
    const start = prevRef.current;
    prevRef.current = target;
    if (
      start === target ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setVal(target);
      return undefined;
    }

    let rafId = null;
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(start + (target - start) * eased);
      if (p < 1) rafId = requestAnimationFrame(tick);
      else setVal(target);
    };
    rafId = requestAnimationFrame(tick);
    return () => rafId && cancelAnimationFrame(rafId);
  }, [target, duration]);

  return val;
};

const HomePage = ({ user }) => {
  const [videoFailed, setVideoFailed] = useState(false);
  const [heroArtFailed, setHeroArtFailed] = useState(false);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [forgottenCount, setForgottenCount] = useState(4);
  const [avgCost, setAvgCost] = useState(25);
  const [sampleCopied, setSampleCopied] = useState(false);

  const rootRef = useRef(null);

  const monthlyWaste = forgottenCount * avgCost;
  const annualWaste = monthlyWaste * 12;
  const animatedAnnual = useAnimatedNumber(annualWaste);
  const animatedMonthly = useAnimatedNumber(monthlyWaste);
  const animatedFiveYear = useAnimatedNumber(annualWaste * 5);

  const wastePct = Math.min(100, Math.round((annualWaste / 12000) * 100));
  const meterGradient =
    annualWaste > 4000
      ? 'linear-gradient(90deg, #f59e0b, #f43f5e)'
      : annualWaste > 1500
        ? 'linear-gradient(90deg, #10b981, #f59e0b)'
        : 'linear-gradient(90deg, #10b981, #34d399)';

  useEffect(() => {
    const container = rootRef.current;
    if (!container) return undefined;

    const nodes = container.querySelectorAll('.reveal');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      nodes.forEach((n) => n.classList.add('is-visible'));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );

    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  const handleHeroMove = (e) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 20;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 16;
    setParallax({ x, y });
  };

  const handleCopySample = async () => {
    const sample =
      'Hi Support, please cancel my subscription effective immediately and disable auto-renewal. Please email written confirmation.';
    try {
      await navigator.clipboard.writeText(sample);
    } catch {
      // Ignore clipboard failures in restricted browsers
    }
    setSampleCopied(true);
    setTimeout(() => setSampleCopied(false), 1600);
  };

  return (
    <div ref={rootRef} className="home-wrapper page-enter">
      {/* 1. Full-Viewport 3D Hero */}
      <section
        className="hero-v2"
        onMouseMove={handleHeroMove}
        onMouseLeave={() => setParallax({ x: 0, y: 0 })}
      >
        <div className="hero-fallback-bg" aria-hidden="true" />
        {!heroArtFailed && (
          <img
            src="/media/hero-3d-visual.jpg"
            alt=""
            className="hero-art-reel ken-burns-slow"
            onError={() => setHeroArtFailed(true)}
            aria-hidden="true"
          />
        )}
        {!videoFailed && (
          <video
            className="hero-video"
            src="/media/hero-bg.mp4"
            autoPlay
            loop
            muted
            playsInline
            onError={() => setVideoFailed(true)}
            aria-hidden="true"
          />
        )}
        <div className="hero-scrim" aria-hidden="true" />
        <div
          className="hero-orb hero-orb-1"
          style={{ transform: `translate3d(${parallax.x * -0.9}px, ${parallax.y * -0.9}px, 0)` }}
          aria-hidden="true"
        />
        <div
          className="hero-orb hero-orb-2"
          style={{ transform: `translate3d(${parallax.x * 0.7}px, ${parallax.y * 0.7}px, 0)` }}
          aria-hidden="true"
        />
        <div
          className="hero-orb hero-orb-3"
          style={{ transform: `translate3d(${parallax.x * 1.1}px, ${parallax.y * -0.6}px, 0)` }}
          aria-hidden="true"
        />

        <div className="hero-left">
          <span className="hero-pill">
            <span className="pulse-dot pulse-dot-sm" aria-hidden="true" />
            3-Day Lock-In Radar Active
          </span>

          <h1 className="hero-v2-title">
            Stop Paying for <span className="hero-v2-accent">Forgotten Subscriptions</span>
          </h1>

          <p className="hero-v2-desc">
            Track hidden notice periods, expiring free trials, and cancellation friction in one
            3D glassmorphic command center—before another unwanted renewal hits your card.
          </p>

          <div className="hero-v2-actions">
            <Link to="/dashboard" className="btn btn-primary btn-lg">
              Open Live Dashboard →
            </Link>
            <Link to={user ? '/analytics' : '/login'} className="btn btn-secondary btn-lg">
              {user ? 'View Analytics' : 'Sign In'}
            </Link>
          </div>

          <div className="trust-strip" role="note" aria-label="Privacy guarantees">
            <span>No Bank Login Required</span>
            <span aria-hidden="true">•</span>
            <span>3-Day Lock-In Radar</span>
            <span aria-hidden="true">•</span>
            <span>One-Click Kill Scripts</span>
          </div>
        </div>

        <div className="hero-right">
          <div className="hero-mockup-float">
            <div className="hero-mockup tilt-glass" {...mockupTilt}>
              <div className="tilt-sheen" aria-hidden="true" />

              <div className="mockup-float-chip chip-saved">
                <span aria-hidden="true">✓</span> +$419.88/yr saved
              </div>

              <div className="mockup-float-chip chip-ics">
                <span aria-hidden="true">📅</span> .ics Reminder Ready
              </div>

              <div className="hero-mockup-top">
                <div className="mockup-dots" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
                <span className="api-status online">
                  <span className="status-dot" />
                  Live Radar
                </span>
              </div>

              <div className="mockup-kpis">
                <div className="mockup-kpi">
                  <div className="mockup-kpi-label">Monthly Burn</div>
                  <div className="mockup-kpi-val">$379.99</div>
                </div>
                <div className="mockup-kpi urgent">
                  <div className="mockup-kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span className="pulse-dot pulse-dot-sm" /> Urgent
                  </div>
                  <div className="mockup-kpi-val" style={{ color: '#fda4af' }}>2</div>
                </div>
                <div className="mockup-kpi saved">
                  <div className="mockup-kpi-label">Saved</div>
                  <div className="mockup-kpi-val" style={{ color: '#34d399' }}>$419.88</div>
                </div>
              </div>

              <div className="mockup-rows">
                <div className="mockup-sub">
                  <div className="mockup-sub-top">
                    <span>Equinox All Access</span>
                    <span className="mono tabular">$295/mo</span>
                  </div>
                  <div className="mockup-sub-meta">
                    <span className="badge countdown-urgent" style={{ padding: '2px 8px', fontSize: '0.68rem' }}>
                      <span className="pulse-dot pulse-dot-sm" /> 1 day left
                    </span>
                    <span className="badge friction-hard" style={{ padding: '2px 8px', fontSize: '0.68rem' }}>
                      Hard
                    </span>
                  </div>
                  <div className="card-progress-track">
                    <div className="card-progress-fill progress-urgent" style={{ width: '96%' }} />
                  </div>
                </div>

                <div className="mockup-sub">
                  <div className="mockup-sub-top">
                    <span>Figma Pro Trial</span>
                    <span className="mono tabular">$15/trial</span>
                  </div>
                  <div className="mockup-sub-meta">
                    <span className="badge countdown-urgent" style={{ padding: '2px 8px', fontSize: '0.68rem' }}>
                      <span className="pulse-dot pulse-dot-sm" /> 2 days left
                    </span>
                    <span className="badge friction-easy" style={{ padding: '2px 8px', fontSize: '0.68rem' }}>
                      Easy
                    </span>
                  </div>
                  <div className="card-progress-track">
                    <div className="card-progress-fill progress-urgent" style={{ width: '88%' }} />
                  </div>
                </div>

                <div className="mockup-sub safe">
                  <div className="mockup-sub-top">
                    <span>Notion Plus Annual</span>
                    <span className="mono tabular">$120/yr</span>
                  </div>
                  <div className="mockup-sub-meta">
                    <span style={{ color: 'var(--text-muted)' }}>42 days left</span>
                    <span className="badge friction-medium" style={{ padding: '2px 8px', fontSize: '0.68rem' }}>
                      Medium
                    </span>
                  </div>
                  <div className="card-progress-track">
                    <div className="card-progress-fill progress-safe" style={{ width: '24%' }} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Interactive Subscription Waste Calculator */}
      <section className="calc-section reveal" aria-labelledby="waste-calc-title">
        <div className="page-eyebrow">Interactive Waste Estimator</div>
        <h2 id="waste-calc-title" className="page-title" style={{ fontSize: '1.75rem' }}>
          Subscription Waste Calculator
        </h2>
        <p className="page-subtitle">
          Adjust the sliders to see how much cash quietly drains away every year from forgotten
          subscriptions and uncancelled trials.
        </p>

        <div className="calc-presets" role="group" aria-label="Calculator presets">
          {PRESETS.map((preset) => {
            const active = forgottenCount === preset.count && avgCost === preset.cost;
            return (
              <button
                key={preset.label}
                type="button"
                className={`preset-chip ${active ? 'active' : ''}`}
                onClick={() => {
                  setForgottenCount(preset.count);
                  setAvgCost(preset.cost);
                }}
              >
                {preset.label} ({preset.count} × ${preset.cost})
              </button>
            );
          })}
        </div>

        <div className="calc-grid">
          <div className="calc-controls">
            <div className="slider-field">
              <div className="slider-header">
                <label htmlFor="calc-count">Forgotten subscriptions per year</label>
                <span className="slider-value">{forgottenCount}</span>
              </div>
              <input
                id="calc-count"
                type="range"
                min="1"
                max="15"
                step="1"
                value={forgottenCount}
                onChange={(e) => setForgottenCount(Number(e.target.value))}
                className="range-slider"
              />
            </div>

            <div className="slider-field">
              <div className="slider-header">
                <label htmlFor="calc-cost">Average monthly cost</label>
                <span className="slider-value">{formatCurrency(avgCost)}/mo</span>
              </div>
              <input
                id="calc-cost"
                type="range"
                min="5"
                max="150"
                step="5"
                value={avgCost}
                onChange={(e) => setAvgCost(Number(e.target.value))}
                className="range-slider"
              />
            </div>
          </div>

          <div className="calc-result-card" aria-live="polite">
            <div className="calc-result-label">Estimated Annual Money Wasted</div>
            <div className="calc-result-value">{formatCurrency(animatedAnnual)}</div>
            <div className="calc-meter" aria-hidden="true">
              <div
                className="calc-meter-fill"
                style={{ width: `${Math.max(8, wastePct)}%`, background: meterGradient }}
              />
            </div>
            <p className="calc-result-sub tabular">
              <strong>{formatCurrency(animatedMonthly)}/mo</strong> leaking today —{' '}
              <strong>{formatCurrency(animatedFiveYear)}</strong> over 5 years.
            </p>
            <Link
              to="/dashboard"
              className="btn btn-emerald btn-sm"
              style={{ marginTop: 14, width: '100%' }}
            >
              Reclaim This Cash in Dashboard →
            </Link>
          </div>
        </div>
      </section>

      {/* 3. 3D Feature Bento Grid */}
      <section aria-label="Core features">
        <div className="steps-heading reveal" style={{ marginBottom: 24 }}>
          <div className="page-eyebrow">Built to Stop Silent Charges</div>
          <h2 className="page-title">Everything You Need to Cancel on Time</h2>
        </div>

        <div className="feature-grid">
          <article className="feature-card tilt-glass reveal reveal-delay-1" {...cardTilt}>
            <div className="tilt-sheen" aria-hidden="true" />
            <div className="tilt-content">
              <div
                className="feature-icon"
                style={{
                  background: 'rgba(244, 63, 94, 0.16)',
                  borderColor: 'rgba(244, 63, 94, 0.35)',
                  color: '#fb7185',
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </div>
              <h3>3-Day Lock-In Radar</h3>
              <p>
                UTC-safe countdown math subtracts hidden notice windows so you catch every
                deadline before the card charge locks in.
              </p>
              <div className="bento-visual" aria-hidden="true">
                <div className="radar-ping-box">
                  <span className="pulse-dot" />
                </div>
                <div style={{ flex: 1, fontSize: '0.78rem' }}>
                  <div style={{ fontWeight: 600 }}>Notice Window Alert</div>
                  <div className="mono tabular" style={{ color: '#fda4af', fontSize: '0.72rem' }}>
                    2 days until lock-in
                  </div>
                </div>
              </div>
            </div>
          </article>

          <article className="feature-card tilt-glass reveal reveal-delay-2" {...cardTilt}>
            <div className="tilt-sheen" aria-hidden="true" />
            <div className="tilt-content">
              <div
                className="feature-icon"
                style={{
                  background: 'rgba(245, 158, 11, 0.16)',
                  borderColor: 'rgba(245, 158, 11, 0.35)',
                  color: '#fcd34d',
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="20" x2="18" y2="10" />
                  <line x1="12" y1="20" x2="12" y2="4" />
                  <line x1="6" y1="20" x2="6" y2="14" />
                </svg>
              </div>
              <h3>Friction Difficulty Rating</h3>
              <p>
                Know upfront if cancelling takes one click, a buried billing menu, or a stubborn
                phone retention call.
              </p>
              <div className="bento-visual" style={{ justifyContent: 'center' }}>
                <span className="badge friction-easy">Easy</span>
                <span className="badge friction-medium">Medium</span>
                <span className="badge friction-hard">Hard</span>
              </div>
            </div>
          </article>

          <article className="feature-card tilt-glass reveal reveal-delay-3" {...cardTilt}>
            <div className="tilt-sheen" aria-hidden="true" />
            <div className="tilt-content">
              <div
                className="feature-icon"
                style={{
                  background: 'rgba(16, 185, 129, 0.16)',
                  borderColor: 'rgba(16, 185, 129, 0.35)',
                  color: '#34d399',
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
              </div>
              <h3>One-Click Cancel Scripts</h3>
              <p>
                Personalize once with your name and email, then copy or launch a pre-filled
                cancellation email directly from Guides.
              </p>
              <div className="bento-visual">
                <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                  &ldquo;Please cancel my plan...&rdquo;
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                  onClick={handleCopySample}
                >
                  {sampleCopied ? 'Copied!' : 'Try Copy'}
                </button>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* 4. How It Works 3-Step Horizontal Timeline */}
      <section className="steps-section reveal" aria-labelledby="how-it-works-title">
        <div className="steps-heading">
          <div className="page-eyebrow">Simple 3-Step Workflow</div>
          <h2 id="how-it-works-title" className="page-title">
            How SilentKill Works
          </h2>
        </div>

        <div className="steps-grid">
          {STEPS.map((step, idx) => (
            <article key={step.num} className={`step-card reveal reveal-delay-${idx + 1}`}>
              <div className="step-num">{step.num}</div>
              <h3>{step.title}</h3>
              <p>{step.desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 5. Bottom Frosted-Glass CTA Banner */}
      <section className="cta-banner reveal" aria-label="Call to action">
        <div className="page-eyebrow">Take Control Today</div>
        <h2>Ready to kill your next silent renewal?</h2>
        <p>
          Jump straight into the live dashboard, export calendar reminders in one click, and keep
          every dollar you stop from leaking.
        </p>
        <div className="hero-actions" style={{ marginBottom: 0 }}>
          <Link to="/dashboard" className="btn btn-primary btn-lg">
            Open Live Dashboard →
          </Link>
          <Link to="/analytics" className="btn btn-secondary btn-lg">
            See 12-Month Projection
          </Link>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
