import { useEffect, useRef, useState } from 'react';
import { formatCurrency } from '../utils/formatters';
import { createTiltHandlers } from '../utils/tilt';

const tiltHandlers = createTiltHandlers(5);

const useCountUp = (target, durationMs = 520) => {
  const safeTarget = Number(target) || 0;
  const [display, setDisplay] = useState(safeTarget);
  const prevRef = useRef(safeTarget);

  useEffect(() => {
    const startVal = prevRef.current;
    const endVal = safeTarget;
    prevRef.current = endVal;

    if (
      startVal === endVal ||
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setDisplay(endVal);
      return undefined;
    }

    let frameId = null;
    const startTime = performance.now();

    const tick = (now) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(startVal + (endVal - startVal) * eased);
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        setDisplay(endVal);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => {
      if (frameId) cancelAnimationFrame(frameId);
    };
  }, [safeTarget, durationMs]);

  return display;
};

const KpiStrip = ({ summary, celebrateSaved = false }) => {
  const monthlyBurn = useCountUp(summary?.monthlyBurn ?? 0);
  const urgentCount = Math.round(useCountUp(summary?.urgentCount ?? 0, 380));
  const totalSaved = useCountUp(summary?.totalSaved ?? 0);
  const activeCount = summary?.activeCount ?? 0;
  const killedCount = summary?.killedCount ?? 0;

  return (
    <section className="kpi-strip" aria-label="Subscription summary metrics">
      <article className="kpi-card kpi-burn tilt-glass" {...tiltHandlers}>
        <div className="tilt-sheen" aria-hidden="true" />
        <div className="tilt-content">
          <div className="kpi-header">
            <span className="kpi-label">Monthly Burn</span>
            <span className="kpi-icon" aria-hidden="true">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="1" x2="12" y2="23" />
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
            </span>
          </div>
          <p className="kpi-value tabular">{formatCurrency(monthlyBurn)}</p>
          <p className="kpi-subtext">
            Across <span className="tabular">{activeCount}</span> active{' '}
            {activeCount === 1 ? 'subscription' : 'subscriptions'}
          </p>
        </div>
      </article>

      <article
        className={`kpi-card kpi-urgent tilt-glass ${urgentCount > 0 ? 'has-urgent' : ''}`}
        {...tiltHandlers}
      >
        <div className="tilt-sheen" aria-hidden="true" />
        <div className="tilt-content">
          <div className="kpi-header">
            <span className="kpi-label">
              {urgentCount > 0 && <span className="pulse-dot" aria-hidden="true" />}
              Urgent Kill Zone
            </span>
            <span className="kpi-icon" aria-hidden="true">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
            </span>
          </div>
          <p className="kpi-value tabular">{urgentCount}</p>
          <p className="kpi-subtext">
            {urgentCount > 0
              ? 'Lock-in deadline within 3 days or overdue'
              : 'All active lock-in windows are safe'}
          </p>
        </div>
      </article>

      <article
        className={`kpi-card kpi-saved tilt-glass ${celebrateSaved ? 'kpi-celebrate' : ''}`}
        {...tiltHandlers}
      >
        <div className="tilt-sheen" aria-hidden="true" />
        <div className="tilt-content">
          <div className="kpi-header">
            <span className="kpi-label">Total Money Saved</span>
            <span className="kpi-icon" aria-hidden="true">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <polyline points="9 12 11 14 15 10" />
              </svg>
            </span>
          </div>
          <p className="kpi-value tabular">{formatCurrency(totalSaved)}</p>
          <p className="kpi-subtext">
            Annualized from <span className="tabular">{killedCount}</span> killed{' '}
            {killedCount === 1 ? 'plan' : 'plans'}
          </p>
        </div>
      </article>
    </section>
  );
};

export default KpiStrip;
