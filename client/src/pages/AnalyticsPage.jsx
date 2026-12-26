import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchSubscriptions, fetchSummary } from '../api/subscriptionsApi';
import KpiStrip from '../components/KpiStrip';
import { formatCurrency, formatDate, getCountdownLabel } from '../utils/formatters';

const AnalyticsPage = ({ onApiStatusChange }) => {
  const [subscriptions, setSubscriptions] = useState([]);
  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const [listRes, summaryRes] = await Promise.all([
        fetchSubscriptions({ sort: 'lockIn' }),
        fetchSummary(),
      ]);
      setSubscriptions(listRes.data || []);
      setSummary(summaryRes.data || null);
      onApiStatusChange?.('online');
    } catch (err) {
      setError(err.message || 'Failed to load analytics data.');
      onApiStatusChange?.('offline');
    } finally {
      setIsLoading(false);
    }
  }, [onApiStatusChange]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const projection = useMemo(() => {
    const annualBurnCurrent = (Number(summary?.monthlyBurn) || 0) * 12;
    const urgentAnnualSavings = subscriptions
      .filter((sub) => sub.status === 'active' && sub.isUrgent)
      .reduce((acc, sub) => acc + (Number(sub.annualizedCost) || 0), 0);
    const alreadySaved = Number(summary?.totalSaved) || 0;
    const totalProjectedSaved = alreadySaved + urgentAnnualSavings;
    const projectedAnnualBurn = Math.max(0, annualBurnCurrent - urgentAnnualSavings);
    const pctSaved =
      annualBurnCurrent > 0
        ? Math.round((urgentAnnualSavings / annualBurnCurrent) * 100)
        : 0;

    return {
      annualBurnCurrent,
      urgentAnnualSavings,
      alreadySaved,
      totalProjectedSaved,
      projectedAnnualBurn,
      pctSaved,
    };
  }, [subscriptions, summary]);

  const byCategory = useMemo(() => {
    const map = new Map();
    for (const sub of subscriptions) {
      if (sub.status !== 'active') continue;
      const key = sub.category || 'Other';
      const current = map.get(key) || 0;
      map.set(key, current + (Number(sub.monthlyEquivalent) || 0));
    }
    return [...map.entries()]
      .map(([category, monthly]) => ({ category, monthly }))
      .sort((a, b) => b.monthly - a.monthly);
  }, [subscriptions]);

  const maxCategoryBurn = Math.max(1, ...byCategory.map((item) => item.monthly));

  const byFriction = useMemo(() => {
    const counts = { easy: 0, medium: 0, hard: 0 };
    for (const sub of subscriptions) {
      if (sub.frictionLevel in counts) counts[sub.frictionLevel] += 1;
    }
    const total = Math.max(1, counts.easy + counts.medium + counts.hard);
    return [
      { key: 'easy', label: 'Easy Cancel', count: counts.easy, pct: Math.round((counts.easy / total) * 100), barClass: 'bar-emerald' },
      { key: 'medium', label: 'Medium Friction', count: counts.medium, pct: Math.round((counts.medium / total) * 100), barClass: 'bar-amber' },
      { key: 'hard', label: 'Hard Cancel', count: counts.hard, pct: Math.round((counts.hard / total) * 100), barClass: 'bar-red' },
    ];
  }, [subscriptions]);

  const timeline = useMemo(
    () =>
      subscriptions
        .filter((sub) => sub.status === 'active')
        .sort((a, b) => (a.daysUntilLockIn ?? 9999) - (b.daysUntilLockIn ?? 9999)),
    [subscriptions]
  );

  return (
    <div className="page-enter">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Spend Intelligence</div>
          <h1 className="page-title">Analytics</h1>
          <p className="page-subtitle">
            Live breakdowns powered by MongoDB aggregations—spot where recurring spend and
            cancellation friction concentrate.
          </p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={loadAnalytics}>
          Refresh Data
        </button>
      </div>

      {error && (
        <div className="error-banner" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setError('')}>
            ×
          </button>
        </div>
      )}

      <KpiStrip summary={summary} />

      {isLoading ? (
        <div className="analytics-grid">
          <div className="skeleton-card" />
          <div className="skeleton-card" />
        </div>
      ) : (
        <div className="analytics-grid">
          <section className="analytics-panel span-2" aria-label="12-month savings projection">
            <div className="panel-header">
              <h2 className="panel-title">12-Month Savings Projection</h2>
              <span className="panel-meta tabular">
                {projection.pctSaved}% active burn avoidable today
              </span>
            </div>

            <div className="projection-grid">
              <div className="projection-stat is-burn">
                <div className="projection-label">Annualized Burn (Do Nothing)</div>
                <div className="projection-value" style={{ color: '#fda4af' }}>
                  {formatCurrency(projection.annualBurnCurrent)}
                </div>
                <div className="projection-sub">
                  If all active plans keep renewing for 12 months
                </div>
              </div>

              <div className="projection-stat is-highlight">
                <div className="projection-label">Projected Savings (Kill Urgent Today)</div>
                <div className="projection-value" style={{ color: '#34d399' }}>
                  {formatCurrency(projection.urgentAnnualSavings)}
                </div>
                <div className="projection-sub tabular">
                  Plus {formatCurrency(projection.alreadySaved)} already killed ={' '}
                  <strong>{formatCurrency(projection.totalProjectedSaved)}/yr</strong>
                </div>
              </div>

              <div className="projection-stat">
                <div className="projection-label">Remaining 12-Month Burn</div>
                <div className="projection-value">
                  {formatCurrency(projection.projectedAnnualBurn)}
                </div>
                <div className="projection-sub">
                  After cancelling {summary?.urgentCount || 0} urgent{' '}
                  {(summary?.urgentCount || 0) === 1 ? 'subscription' : 'subscriptions'}
                </div>
              </div>
            </div>

            <div className="bar-list">
              <div className="bar-row">
                <div className="bar-row-top">
                  <span>Do Nothing (12-Month Burn)</span>
                  <span className="mono tabular">
                    {formatCurrency(projection.annualBurnCurrent)}
                  </span>
                </div>
                <div className="bar-track">
                  <div className="bar-fill bar-red" style={{ width: '100%' }} />
                </div>
              </div>

              <div className="bar-row">
                <div className="bar-row-top">
                  <span>After Killing Urgent Today</span>
                  <span className="mono tabular">
                    {formatCurrency(projection.projectedAnnualBurn)}
                  </span>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill bar-emerald"
                    style={{
                      width: `${
                        projection.annualBurnCurrent > 0
                          ? Math.round(
                              (projection.projectedAnnualBurn / projection.annualBurnCurrent) * 100
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </section>

          <section className="analytics-panel">
            <div className="panel-header">
              <h2 className="panel-title">Monthly Burn by Category</h2>
              <span className="panel-meta tabular">
                {formatCurrency(summary?.monthlyBurn || 0)}/mo active
              </span>
            </div>

            {byCategory.length === 0 ? (
              <p className="kpi-subtext">No active subscriptions to chart yet.</p>
            ) : (
              <div className="bar-list">
                {byCategory.map((item) => (
                  <div key={item.category} className="bar-row">
                    <div className="bar-row-top">
                      <span>{item.category}</span>
                      <span className="mono tabular">{formatCurrency(item.monthly)}/mo</span>
                    </div>
                    <div className="bar-track">
                      <div
                        className="bar-fill bar-indigo"
                        style={{ width: `${Math.round((item.monthly / maxCategoryBurn) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="analytics-panel">
            <div className="panel-header">
              <h2 className="panel-title">Friction Difficulty Distribution</h2>
              <span className="panel-meta tabular">{subscriptions.length} total tracked</span>
            </div>

            <div className="bar-list">
              {byFriction.map((row) => (
                <div key={row.key} className="bar-row">
                  <div className="bar-row-top">
                    <span>{row.label}</span>
                    <span className="mono tabular">
                      {row.count} ({row.pct}%)
                    </span>
                  </div>
                  <div className="bar-track">
                    <div
                      className={`bar-fill ${row.barClass}`}
                      style={{ width: `${Math.max(row.count ? 6 : 0, row.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="analytics-panel span-2">
            <div className="panel-header">
              <h2 className="panel-title">Upcoming Lock-In Timeline</h2>
              <span className="panel-meta">Sorted by soonest UTC cancel-by date</span>
            </div>

            {timeline.length === 0 ? (
              <p className="kpi-subtext">All clear—no upcoming active lock-in deadlines.</p>
            ) : (
              <div className="timeline-list">
                {timeline.map((sub) => (
                  <div
                    key={sub._id}
                    className={`timeline-row ${sub.isUrgent ? 'is-urgent' : ''}`}
                  >
                    <span className="timeline-date">{formatDate(sub.lockInDate)}</span>
                    <div>
                      <div className="timeline-name">{sub.name}</div>
                      <div className="kpi-subtext tabular">
                        {formatCurrency(sub.monthlyEquivalent)}/mo • {sub.noticePeriodDays}d notice
                      </div>
                    </div>
                    <span
                      className={`badge mono tabular ${
                        sub.isUrgent ? 'countdown-urgent' : 'countdown-safe'
                      }`}
                    >
                      {sub.isUrgent && <span className="pulse-dot pulse-dot-sm" aria-hidden="true" />}
                      {getCountdownLabel(sub.daysUntilLockIn, sub.status)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};

export default AnalyticsPage;
