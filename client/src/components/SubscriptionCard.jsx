import {
  formatCancelMethod,
  formatCurrency,
  formatCycleShort,
  formatDate,
  getCountdownLabel,
  getFrictionMeta,
} from '../utils/formatters';

const SubscriptionCard = ({ subscription, onSelect }) => {
  const isKilled = subscription.status === 'killed';
  const isRenewed = subscription.status === 'renewed';
  const isUrgent = Boolean(subscription.isUrgent);
  const frictionMeta = getFrictionMeta(subscription.frictionLevel);
  const countdownText = getCountdownLabel(subscription.daysUntilLockIn, subscription.status);
  const stepCount = Array.isArray(subscription.cancelSteps)
    ? subscription.cancelSteps.length
    : 0;

  return (
    <button
      type="button"
      className={`sub-card ${isUrgent ? 'is-urgent' : ''} ${isKilled ? 'is-killed' : ''}`}
      onClick={() => onSelect(subscription)}
    >
      <div className="card-top">
        <div>
          <div className="card-category">
            {subscription.category || 'Subscription'}
            {subscription.billingCycle === 'trial' ? ' • Trial' : ''}
          </div>
          <h3 className="card-title">{subscription.name}</h3>
        </div>
        <div className="card-price">
          <div className="price-main">{formatCurrency(subscription.cost)}</div>
          <div className="price-cycle">/{formatCycleShort(subscription.billingCycle)}</div>
        </div>
      </div>

      <div className="card-badges">
        <span
          className={`badge mono ${
            isKilled
              ? 'countdown-killed'
              : isUrgent
                ? 'countdown-urgent'
                : isRenewed
                  ? 'countdown-safe'
                  : 'countdown-safe'
          }`}
        >
          {countdownText}
        </span>

        <span className={`badge ${frictionMeta.className}`}>{frictionMeta.shortLabel}</span>
      </div>

      <div className="card-meta">
        <span>
          {isKilled ? (
            <>
              Saved <strong>{formatCurrency(subscription.annualizedSavings)}/yr</strong>
            </>
          ) : (
            <>
              Lock-in: <strong>{formatDate(subscription.lockInDate)}</strong>
            </>
          )}
        </span>

        <span className="card-steps-pill">
          {formatCancelMethod(subscription.cancelMethod)}
          {stepCount > 0 ? ` • ${stepCount} ${stepCount === 1 ? 'step' : 'steps'}` : ''}
        </span>
      </div>
    </button>
  );
};

export default SubscriptionCard;
