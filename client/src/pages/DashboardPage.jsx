import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  checkHealth,
  createSubscription,
  deleteSubscription,
  fetchSubscriptions,
  fetchSummary,
  killSubscription,
  updateSubscription,
} from '../api/subscriptionsApi';

import KpiStrip from '../components/KpiStrip';
import FilterBar from '../components/FilterBar';
import SubscriptionCard from '../components/SubscriptionCard';
import SubscriptionFormModal from '../components/SubscriptionFormModal';
import KillDrawer from '../components/KillDrawer';
import EmptyState from '../components/EmptyState';
import { downloadLockInIcs } from '../utils/calendar';
import { exportSubscriptionsCsv } from '../utils/exportCsv';
import {
  formatCurrency,
  formatCycleShort,
  formatDate,
  getCountdownLabel,
  getFrictionMeta,
} from '../utils/formatters';

const DashboardPage = ({ onApiStatusChange, showToast }) => {
  const [subscriptions, setSubscriptions] = useState([]);
  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Filter, sort & view state
  const [status, setStatus] = useState('all');
  const [friction, setFriction] = useState('all');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sort, setSort] = useState('lockIn');
  const [viewMode, setViewMode] = useState('grid');

  // Modal & drawer state
  const [selectedSub, setSelectedSub] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSub, setEditingSub] = useState(null);
  const [isBusy, setIsBusy] = useState(false);
  const [celebrateSaved, setCelebrateSaved] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 220);
    return () => clearTimeout(timer);
  }, [search]);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError('');

    try {
      const [listRes, summaryRes, healthRes] = await Promise.all([
        fetchSubscriptions({ status, friction, search: debouncedSearch, sort }),
        fetchSummary(),
        checkHealth().catch(() => null),
      ]);

      const rows = listRes.data || [];
      setSubscriptions(rows);
      setSummary(summaryRes.data || null);
      onApiStatusChange?.(healthRes?.database === 'connected' ? 'online' : 'offline');

      setSelectedSub((current) => {
        if (!current) return null;
        return rows.find((item) => item._id === current._id) || current;
      });
    } catch (err) {
      setError(err.message || 'Failed to load subscriptions.');
      onApiStatusChange?.('offline');
    } finally {
      setIsLoading(false);
    }
  }, [status, friction, debouncedSearch, sort, onApiStatusChange]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const topUrgent = useMemo(() => {
    const urgentActive = subscriptions
      .filter((sub) => sub.status === 'active' && sub.isUrgent)
      .sort((a, b) => (a.daysUntilLockIn ?? 9999) - (b.daysUntilLockIn ?? 9999));
    return urgentActive[0] || null;
  }, [subscriptions]);

  const filteredMonthlyBurn = useMemo(
    () =>
      subscriptions
        .filter((sub) => sub.status === 'active')
        .reduce((sum, sub) => sum + (Number(sub.monthlyEquivalent) || 0), 0),
    [subscriptions]
  );

  const handleOpenAddModal = () => {
    setEditingSub(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (sub) => {
    setEditingSub(sub);
    setIsModalOpen(true);
  };

  const handleSaveSubscription = async (payload, existingId) => {
    setIsBusy(true);
    try {
      if (existingId) {
        const res = await updateSubscription(existingId, payload);
        if (selectedSub?._id === existingId) {
          setSelectedSub(res.data);
        }
        showToast?.(`Updated ${res.data.name}`);
      } else {
        const res = await createSubscription(payload);
        showToast?.(`Added ${res.data.name}`);
      }
      setIsModalOpen(false);
      setEditingSub(null);
      await loadData();
    } finally {
      setIsBusy(false);
    }
  };

  const handleKillSubscription = async (id) => {
    setIsBusy(true);
    try {
      const res = await killSubscription(id);
      setSelectedSub(res.data);
      setCelebrateSaved(true);
      setTimeout(() => setCelebrateSaved(false), 2100);
      showToast?.(res.message || 'Subscription killed — money saved!');
      await loadData();
    } catch (err) {
      setError(err.message || 'Could not kill subscription.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleDeleteSubscription = async (id) => {
    setIsBusy(true);
    try {
      await deleteSubscription(id);
      setSelectedSub(null);
      showToast?.('Subscription deleted permanently');
      await loadData();
    } catch (err) {
      setError(err.message || 'Could not delete subscription.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleExportCsv = () => {
    if (subscriptions.length === 0) return;
    exportSubscriptionsCsv(subscriptions);
    showToast?.(`Exported ${subscriptions.length} subscriptions to CSV`);
  };

  const hasFilters = status !== 'all' || friction !== 'all' || search.trim() !== '';

  const handleResetFilters = () => {
    setStatus('all');
    setFriction('all');
    setSearch('');
    setDebouncedSearch('');
    setSort('lockIn');
  };

  return (
    <div className="page-enter">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Command Center</div>
          <h1 className="page-title">Kill Dashboard</h1>
          <p className="page-subtitle">
            Prioritize urgent lock-ins, switch between 3D cards and compact table view, export
            calendar reminders or CSV reports.
          </p>
        </div>

        <div className="dash-header-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={subscriptions.length === 0}
            onClick={handleExportCsv}
          >
            Export CSV
          </button>

          <button type="button" className="btn btn-primary" onClick={handleOpenAddModal}>
            + Add Subscription
          </button>
        </div>
      </div>

      <KpiStrip summary={summary} celebrateSaved={celebrateSaved} />

      {/* Next Urgent Spotlight Banner */}
      {!isLoading && topUrgent && (
        <section className="urgent-spotlight" aria-label="Most urgent subscription action">
          <div className="spotlight-left">
            <span className="pulse-dot" aria-hidden="true" />
            <div>
              <div className="spotlight-eyebrow">
                Next Urgent Lock-In • {getCountdownLabel(topUrgent.daysUntilLockIn, topUrgent.status)}
              </div>
              <div className="spotlight-title">
                <strong>{topUrgent.name}</strong>{' '}
                <span className="mono tabular" style={{ color: '#fda4af' }}>
                  ({formatCurrency(topUrgent.cost)}/{formatCycleShort(topUrgent.billingCycle)})
                </span>{' '}
                locks in on <strong className="tabular">{formatDate(topUrgent.lockInDate)}</strong>
              </div>
            </div>
          </div>

          <div className="spotlight-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                downloadLockInIcs(topUrgent);
                showToast?.(`Downloaded .ics reminder for ${topUrgent.name}`);
              }}
            >
              + .ics
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setSelectedSub(topUrgent)}
            >
              Open Drawer
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              disabled={isBusy}
              onClick={() => handleKillSubscription(topUrgent._id)}
            >
              Kill Now
            </button>
          </div>
        </section>
      )}

      <FilterBar
        status={status}
        onStatusChange={setStatus}
        friction={friction}
        onFrictionChange={setFriction}
        search={search}
        onSearchChange={setSearch}
        sort={sort}
        onSortChange={setSort}
        summary={summary}
      />

      {/* Active Result Summary + Grid / Table Toggle */}
      <div className="dash-toolbar">
        <div className="dash-meta-summary tabular">
          Showing <strong>{subscriptions.length}</strong>{' '}
          {subscriptions.length === 1 ? 'item' : 'items'}
          {filteredMonthlyBurn > 0 && (
            <>
              {' '}
              • Active burn in view: <strong>{formatCurrency(filteredMonthlyBurn)}/mo</strong>
            </>
          )}
          {hasFilters && (
            <button type="button" className="inline-reset-btn" onClick={handleResetFilters}>
              Clear filters
            </button>
          )}
        </div>

        <div className="view-toggle" role="group" aria-label="View mode">
          <button
            type="button"
            className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
            onClick={() => setViewMode('grid')}
          >
            3D Cards
          </button>
          <button
            type="button"
            className={`view-toggle-btn ${viewMode === 'table' ? 'active' : ''}`}
            onClick={() => setViewMode('table')}
          >
            Table
          </button>
        </div>
      </div>

      {error && (
        <div className="error-banner" role="alert">
          <div className="error-banner-content">
            <span>{error}</span>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={loadData}>
              Retry
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setError('')}
              aria-label="Dismiss error"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {isLoading ? (
        <section className="card-grid" aria-label="Loading subscriptions">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="skeleton-card" />
          ))}
        </section>
      ) : subscriptions.length === 0 ? (
        <EmptyState
          hasFilters={hasFilters}
          onResetFilters={handleResetFilters}
          onAddClick={handleOpenAddModal}
        />
      ) : viewMode === 'grid' ? (
        <section className="card-grid" aria-label="Subscriptions grid">
          {subscriptions.map((sub, idx) => (
            <div
              key={sub._id}
              className="stagger-item"
              style={{ animationDelay: `${Math.min(idx, 8) * 45}ms` }}
            >
              <SubscriptionCard
                subscription={sub}
                onSelect={setSelectedSub}
                onCalendarExport={(name) => showToast?.(`Downloaded .ics reminder for ${name}`)}
              />
            </div>
          ))}
        </section>
      ) : (
        <section className="table-wrap" aria-label="Subscriptions table">
          <table className="sub-table">
            <thead>
              <tr>
                <th>Service</th>
                <th>Cost</th>
                <th>Lock-In Deadline</th>
                <th>Status</th>
                <th>Friction</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {subscriptions.map((sub) => {
                const isKilled = sub.status === 'killed';
                const frictionMeta = getFrictionMeta(sub.frictionLevel);
                return (
                  <tr key={sub._id} className={sub.isUrgent ? 'row-urgent' : ''}>
                    <td>
                      <button
                        type="button"
                        className="table-link-btn"
                        onClick={() => setSelectedSub(sub)}
                      >
                        <div style={{ fontWeight: 600 }}>{sub.name}</div>
                        <div className="form-hint">
                          {sub.category}
                          {sub.billingCycle === 'trial' ? ' • Trial' : ''}
                        </div>
                      </button>
                    </td>
                    <td className="mono tabular">
                      {formatCurrency(sub.cost)}/{formatCycleShort(sub.billingCycle)}
                    </td>
                    <td className="mono tabular">
                      {isKilled ? '—' : formatDate(sub.lockInDate)}
                    </td>
                    <td>
                      <span
                        className={`badge mono tabular ${
                          isKilled
                            ? 'countdown-killed'
                            : sub.isUrgent
                              ? 'countdown-urgent'
                              : 'countdown-safe'
                        }`}
                      >
                        {sub.isUrgent && !isKilled && (
                          <span className="pulse-dot pulse-dot-sm" aria-hidden="true" />
                        )}
                        {getCountdownLabel(sub.daysUntilLockIn, sub.status)}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${frictionMeta.className}`}>
                        {frictionMeta.shortLabel}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div className="table-actions">
                        {!isKilled && (
                          <button
                            type="button"
                            className="btn-ics"
                            onClick={() => {
                              downloadLockInIcs(sub);
                              showToast?.(`Downloaded .ics reminder for ${sub.name}`);
                            }}
                          >
                            .ics
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                          onClick={() => setSelectedSub(sub)}
                        >
                          Manage
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}

      <SubscriptionFormModal
        isOpen={isModalOpen}
        initialData={editingSub}
        onClose={() => {
          setIsModalOpen(false);
          setEditingSub(null);
        }}
        onSave={handleSaveSubscription}
        isSubmitting={isBusy}
      />

      <KillDrawer
        subscription={selectedSub}
        onClose={() => setSelectedSub(null)}
        onEdit={handleOpenEditModal}
        onKill={handleKillSubscription}
        onDelete={handleDeleteSubscription}
        isBusy={isBusy}
      />
    </div>
  );
};

export default DashboardPage;
