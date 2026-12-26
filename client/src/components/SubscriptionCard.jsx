import {
  formatCancelMethod,
  formatCurrency,
  formatCycleShort,
  formatDate,
  getCountdownLabel,
  getFrictionMeta,
} from '../utils/formatters';
import { createTiltHandlers } from '../utils/tilt';
import { downloadLockInIcs } from '../utils/calendar';

const tiltHandlers = createTiltHandlers(5.5);
const WINDOW_DAYS = 30;

const getProgressBar = (subscription) => {
  if (subscription.status === 'killed') {
    return { percent: 100, className: 'progress-killed' };
  }
  if (subscription.status === 'renewed') {
    return { percent: 100, className: 'progress-renewed' };
  }

  const days = subscription.daysUntilLockIn;
  if (days === null || days === undefined) {
    return { percent: 20, className: 'progress-safe' };
  }
  if (days <= 0) {
    return { percent: 100, className: 'progress-urgent' };
  }
  if (days <= 3) {
    return { percent: Math.round(96 - (days - 1) * 4), className: 'progress-urgent' };
  }

  const elapsedRatio = Math.max(0.08, Math.min(0.84, 1 - days / WINDOW_DAYS));
  const percent = Math.round(elapsedRatio * 100);
  return {
    percent,
    className: days <= 10 ? 'progress-approaching' : 'progress-safe',
  };
};

const SubscriptionCard = ({ subscription, onSelect, onCalendarExport }) => {
  const isKilled = subscription.status === 'killed';
  const isUrgent = Boolean(subscription.isUrgent);
  const frictionMeta = getFrictionMeta(subscription.frictionLevel);
  const countdownText = getCountdownLabel(subscription.daysUntilLockIn, subscription.status);
  const stepCount = Array.isArray(subscription.cancelSteps)
    ? subscription.cancelSteps.length
    : 0;
  const progress = getProgressBar(subscription);

  const handleDownloadIcs = (e) => {
    e.stopPropagation();
    const ok = downloadLockInIcs(subscription);
    if (ok) {
      onCalendarExport?.(subscription.name);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      className={`sub-card tilt-glass ${isUrgent ? 'is-urgent' : ''} ${
        isKilled ? 'is-killed' : ''
      }`}
      {...tiltHandlers}
      onClick={() => onSelect(subscription)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(subscription);
        }
      }}
    >
      <div className="tilt-sheen" aria-hidden="true" />
      <div className="tilt-content">
        <div className="card-top">
          <div>
            <div className="card-category">
              {subscription.category || 'Subscription'}
              {subscription.billingCycle === 'trial' ? ' • Trial' : ''}
            </div>
            <h3 className="card-title">{subscription.name}</h3>
          </div>
          <div className="card-price">
            <div className="price-main tabular">{formatCurrency(subscription.cost)}</div>
            <div className="price-cycle">/{formatCycleShort(subscription.billingCycle)}</div>
          </div>
        </div>

        <div className="card-badges">
          <span
            className={`badge mono tabular ${
              isKilled ? 'countdown-killed' : isUrgent ? 'countdown-urgent' : 'countdown-safe'
            }`}
          >
            {isUrgent && !isKilled && <span className="pulse-dot pulse-dot-sm" aria-hidden="true" />}
            {countdownText}
          </span>

          <span className={`badge ${frictionMeta.className}`}>{frictionMeta.shortLabel}</span>
        </div>

        <div className="card-meta">
          <span>
            {isKilled ? (
              <>
                Saved <strong className="tabular">{formatCurrency(subscription.annualizedSavings)}/yr</strong>
              </>
            ) : (
              <>
                Lock-in: <strong className="tabular">{formatDate(subscription.lockInDate)}</strong>
              </>
            )}
          </span>

          <span className="card-steps-pill tabular">
            {formatCancelMethod(subscription.cancelMethod)}
            {stepCount > 0 ? ` • ${stepCount} ${stepCount === 1 ? 'step' : 'steps'}` : ''}
          </span>
        </div>

        {!isKilled && (
          <div className="card-action-row">
            <span className="form-hint">Click card for Kill Drawer</span>
            <button
              type="button"
              className="btn-ics"
              onClick={handleDownloadIcs}
              title="Download .ics lock-in reminder for Google/Apple Calendar"
            >
              + .ics Calendar
            </button>
          </div>
        )}
      </div>

      <div className="card-progress-track" aria-hidden="true">
        <div
          className={`card-progress-fill ${progress.className}`}
          style={{ width: `${progress.percent}%` }}
        />
      </div>
    </div>
  );
};

export default SubscriptionCard;
