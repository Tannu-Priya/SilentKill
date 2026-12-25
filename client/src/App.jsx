import { useCallback, useEffect, useState } from 'react';

import {
  checkHealth,
  createSubscription,
  deleteSubscription,
  fetchSubscriptions,
  fetchSummary,
  killSubscription,
  updateSubscription,
} from './api/subscriptionsApi';

import Navbar from './components/Navbar';
import KpiStrip from './components/KpiStrip';
import FilterBar from './components/FilterBar';
import SubscriptionCard from './components/SubscriptionCard';
import SubscriptionFormModal from './components/SubscriptionFormModal';
import KillDrawer from './components/KillDrawer';
import EmptyState from './components/EmptyState';

function App() {
  const [apiStatus, setApiStatus] = useState('checking');
  const [subscriptions, setSubscriptions] = useState([]);
  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Filter & sort state
  const [status, setStatus] = useState('all');
  const [friction, setFriction] = useState('all');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sort, setSort] = useState('lockIn');

  // Modal & drawer state
  const [selectedSub, setSelectedSub] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSub, setEditingSub] = useState(null);
  const [isBusy, setIsBusy] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 3200);
  }, []);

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
      setApiStatus(healthRes?.database === 'connected' ? 'online' : 'offline');

      setSelectedSub((current) => {
        if (!current) return null;
        return rows.find((item) => item._id === current._id) || current;
      });
    } catch (err) {
      setError(err.message || 'Failed to load subscriptions.');
      setApiStatus('offline');
    } finally {
      setIsLoading(false);
    }
  }, [status, friction, debouncedSearch, sort]);

  useEffect(() => {
    loadData();
  }, [loadData]);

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
        showToast(`Updated ${res.data.name}`);
      } else {
        const res = await createSubscription(payload);
        showToast(`Added ${res.data.name}`);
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
      showToast(res.message || 'Subscription marked as killed');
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
      showToast('Subscription deleted permanently');
      await loadData();
    } catch (err) {
      setError(err.message || 'Could not delete subscription.');
    } finally {
      setIsBusy(false);
    }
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
    <div className="app-shell">
      <Navbar apiStatus={apiStatus} onAddClick={handleOpenAddModal} />

      <main>
        <KpiStrip summary={summary} />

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
        ) : (
          <section className="card-grid" aria-label="Subscriptions">
            {subscriptions.map((sub) => (
              <SubscriptionCard key={sub._id} subscription={sub} onSelect={setSelectedSub} />
            ))}
          </section>
        )}
      </main>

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

      {toast && (
        <div
          className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}
          role="status"
          aria-live="polite"
        >
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}

export default App;
