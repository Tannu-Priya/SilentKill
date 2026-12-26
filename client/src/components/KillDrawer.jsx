import { useEffect, useState } from 'react';
import {
  formatCancelMethod,
  formatCurrency,
  formatCycleFull,
  formatDate,
  getCountdownLabel,
  getFrictionMeta,
  isSafeHttpUrl,
} from '../utils/formatters';
import { downloadLockInIcs } from '../utils/calendar';

const storageKey = (id) => `silentkill_checked_${id}`;

const loadCheckedSet = (id) => {
  if (!id) return [];
  try {
    const raw = localStorage.getItem(storageKey(id));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const KillDrawer = ({ subscription, onClose, onEdit, onKill, onDelete, isBusy }) => {
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [checkedIndices, setCheckedIndices] = useState([]);

  useEffect(() => {
    setCopied(false);
    setConfirmDelete(false);
    setCheckedIndices(loadCheckedSet(subscription?._id));
  }, [subscription?._id]);

  useEffect(() => {
    if (!subscription) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [subscription, onClose]);

  if (!subscription) return null;

  const isKilled = subscription.status === 'killed';
  const isUrgent = Boolean(subscription.isUrgent);
  const frictionMeta = getFrictionMeta(subscription.frictionLevel);
  const steps = Array.isArray(subscription.cancelSteps) ? subscription.cancelSteps : [];
  const hasSafeUrl = isSafeHttpUrl(subscription.cancelUrl);

  const defaultScript = `Hello ${subscription.name} Support, please cancel my ${subscription.name} subscription effective immediately and disable auto-renewal. Please send written confirmation of cancellation and my final billing date.`;
  const scriptText = subscription.cancelScript || defaultScript;

  const toggleStep = (idx) => {
    setCheckedIndices((prev) => {
      const next = prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx];
      try {
        localStorage.setItem(storageKey(subscription._id), JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(scriptText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const completedCount = isKilled
    ? steps.length
    : checkedIndices.filter((idx) => idx < steps.length).length;

  return (
    <div
      className="overlay drawer-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="kill-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="drawer">
        <div className="drawer-header">
          <div>
            <div className="card-category">
              {subscription.category || 'Subscription'} • {formatCancelMethod(subscription.cancelMethod)}
            </div>
            <h2 id="kill-drawer-title">{subscription.name}</h2>
            <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
              <span className={`badge ${frictionMeta.className}`}>{frictionMeta.label}</span>
              <span
                className={`badge mono tabular ${
                  isKilled ? 'countdown-killed' : isUrgent ? 'countdown-urgent' : 'countdown-safe'
                }`}
              >
                {isUrgent && !isKilled && <span className="pulse-dot pulse-dot-sm" aria-hidden="true" />}
                {getCountdownLabel(subscription.daysUntilLockIn, subscription.status)}
              </span>
            </div>
          </div>

          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close drawer">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="drawer-content">
          <div className="drawer-summary-grid">
            <div className="summary-tile">
              <div className="summary-tile-label">Billing Cost</div>
              <div className="summary-tile-value">
                {formatCurrency(subscription.cost)} / {formatCycleFull(subscription.billingCycle)}
              </div>
            </div>

            <div className="summary-tile">
              <div className="summary-tile-label">
                {isKilled ? 'Annualized Saved' : 'Annualized Exposure'}
              </div>
              <div className={`summary-tile-value ${isKilled ? 'saved' : ''}`}>
                {formatCurrency(
                  isKilled ? subscription.annualizedSavings : subscription.annualizedCost
                )}
                /yr
              </div>
            </div>

            <div className="summary-tile">
              <div className="summary-tile-label">
                {isKilled ? 'Killed On' : 'Cancel-By Lock-In (UTC)'}
              </div>
              <div className={`summary-tile-value ${!isKilled && isUrgent ? 'urgent' : ''}`}>
                {isKilled ? formatDate(subscription.killedAt) : formatDate(subscription.lockInDate)}
              </div>
            </div>

            <div className="summary-tile">
              <div className="summary-tile-label">Renewal / Notice</div>
              <div className="summary-tile-value">
                {formatDate(subscription.renewalDate)}{' '}
                <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                  ({subscription.noticePeriodDays}d)
                </span>
              </div>
            </div>
          </div>

          {hasSafeUrl && (
            <a
              href={subscription.cancelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
              style={{ width: '100%' }}
            >
              Open Direct Cancellation Portal ↗
            </a>
          )}

          {!isKilled && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ width: '100%' }}
              onClick={() => downloadLockInIcs(subscription)}
            >
              Add Lock-In Reminder to Calendar (.ics)
            </button>
          )}

          <div className="drawer-section">
            <div className="section-heading">
              <span>Cancellation Checklist</span>
              <span className="mono">
                {completedCount}/{steps.length}
              </span>
            </div>

            {steps.length === 0 ? (
              <div className="notes-box">
                No checklist steps added yet. Click <strong>Edit</strong> to add steps.
              </div>
            ) : (
              <div className="checklist">
                {steps.map((stepText, index) => {
                  const checked = isKilled || checkedIndices.includes(index);
                  return (
                    <label
                      key={`${subscription._id}-step-${index}`}
                      className={`checklist-item ${checked ? 'completed' : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={isKilled}
                        onChange={() => toggleStep(index)}
                      />
                      <span className="checklist-text">{stepText}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <div className="drawer-section">
            <div className="section-heading">
              <span>Cancellation Script</span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleCopyScript}
              >
                {copied ? 'Copied!' : 'Copy Script'}
              </button>
            </div>
            <div className="script-box">{scriptText}</div>
          </div>
        </div>

        <div className="drawer-footer">
          {!isKilled ? (
            <button
              type="button"
              className="btn btn-danger"
              disabled={isBusy}
              onClick={() => onKill(subscription._id)}
              style={{ width: '100%' }}
            >
              {isBusy
                ? 'Marking as Killed...'
                : `Mark as Killed — Save ${formatCurrency(subscription.annualizedCost)}/yr`}
            </button>
          ) : (
            <div className="btn btn-emerald" style={{ width: '100%', cursor: 'default' }}>
              Killed — Saving {formatCurrency(subscription.annualizedSavings)}/yr
            </div>
          )}

          <div className="drawer-footer-row">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={isBusy}
              onClick={() => onEdit(subscription)}
            >
              Edit
            </button>

            {confirmDelete ? (
              <button
                type="button"
                className="btn btn-danger"
                disabled={isBusy}
                onClick={() => onDelete(subscription._id)}
              >
                Confirm Delete
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-danger-ghost"
                disabled={isBusy}
                onClick={() => setConfirmDelete(true)}
              >
                Delete
              </button>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
};

export default KillDrawer;
