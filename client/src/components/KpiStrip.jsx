import { formatCurrency } from '../utils/formatters';

const KpiStrip = ({ summary }) => {
  const monthlyBurn = summary?.monthlyBurn ?? 0;
  const urgentCount = summary?.urgentCount ?? 0;
  const activeCount = summary?.activeCount ?? 0;
  const killedCount = summary?.killedCount ?? 0;
  const totalSaved = summary?.totalSaved ?? 0;

  return (
    <section className="kpi-strip" aria-label="Subscription summary metrics">
      <article className="kpi-card kpi-burn">
        <div className="kpi-header">
          <span className="kpi-label">Monthly Burn</span>
          <span className="kpi-icon" aria-hidden="true">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="1" x2="12" y2="23" />
              <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
          </span>
        </div>
        <p className="kpi-value">{formatCurrency(monthlyBurn)}</p>
        <p className="kpi-subtext">
          Across {activeCount} active {activeCount === 1 ? 'subscription' : 'subscriptions'}
        </p>
      </article>

      <article className={`kpi-card kpi-urgent ${urgentCount > 0 ? 'has-urgent' : ''}`}>
        <div className="kpi-header">
          <span className="kpi-label">Urgent Kill Zone</span>
          <span className="kpi-icon" aria-hidden="true">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          </span>
        </div>
        <p className="kpi-value">{urgentCount}</p>
        <p className="kpi-subtext">
          {urgentCount > 0
            ? 'Lock-in deadline within 3 days or overdue'
            : 'All active lock-in windows are safe'}
        </p>
      </article>

      <article className="kpi-card kpi-saved">
        <div className="kpi-header">
          <span className="kpi-label">Total Money Saved</span>
          <span className="kpi-icon" aria-hidden="true">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <polyline points="9 12 11 14 15 10" />
            </svg>
          </span>
        </div>
        <p className="kpi-value">{formatCurrency(totalSaved)}</p>
        <p className="kpi-subtext">
          Annualized from {killedCount} killed {killedCount === 1 ? 'plan' : 'plans'}
        </p>
      </article>
    </section>
  );
};

export default KpiStrip;
