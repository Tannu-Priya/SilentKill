import { useCallback, useEffect, useState } from 'react';
import { fetchSubscriptions } from '../api/subscriptionsApi';
import { createTiltHandlers } from '../utils/tilt';
import { formatCancelMethod, getFrictionMeta, isSafeHttpUrl } from '../utils/formatters';

const tiltHandlers = createTiltHandlers(4);

const personalizeScript = (rawScript, name, email) => {
  const cleanName = name.trim();
  const cleanEmail = email.trim();

  let text = rawScript;
  const hadNamePlaceholder = /\[(your\s*)?name\]/i.test(text);
  const hadEmailPlaceholder = /\[(your\s*)?email\]/i.test(text);

  if (cleanName) {
    text = text.replace(/\[(your\s*)?name\]/gi, cleanName);
  }
  if (cleanEmail) {
    text = text.replace(/\[(your\s*)?email\]/gi, cleanEmail);
  }

  // Append a clean signature if user provided details and the script had no explicit placeholders
  const sigParts = [];
  if (cleanName && !hadNamePlaceholder) sigParts.push(cleanName);
  if (cleanEmail && !hadEmailPlaceholder) sigParts.push(cleanEmail);

  if (sigParts.length > 0) {
    text = `${text}\n\nThank you,\n${sigParts.join(' — ')}`;
  }

  return text;
};

const GuidesPage = ({ user, onApiStatusChange, showToast }) => {
  const [subscriptions, setSubscriptions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  const [senderName, setSenderName] = useState(user?.name || '');
  const [senderEmail, setSenderEmail] = useState(user?.email || '');

  useEffect(() => {
    if (!senderName && user?.name) setSenderName(user.name);
    if (!senderEmail && user?.email) setSenderEmail(user.email);
  }, [user, senderName, senderEmail]);

  const loadGuides = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await fetchSubscriptions({ sort: 'lockIn' });
      setSubscriptions(res.data || []);
      onApiStatusChange?.('online');
    } catch (err) {
      setError(err.message || 'Could not load cancellation guides.');
      onApiStatusChange?.('offline');
    } finally {
      setIsLoading(false);
    }
  }, [onApiStatusChange]);

  useEffect(() => {
    loadGuides();
  }, [loadGuides]);

  const handleCopyScript = async (sub, scriptText) => {
    try {
      await navigator.clipboard.writeText(scriptText);
      setCopiedId(sub._id);
      showToast?.(`Copied personalized script for ${sub.name}`);
      setTimeout(() => setCopiedId((cur) => (cur === sub._id ? null : cur)), 1800);
    } catch {
      showToast?.('Clipboard permission denied—select and copy manually.', 'error');
    }
  };

  return (
    <div className="page-enter">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Action Playbooks</div>
          <h1 className="page-title">Cancellation Guides</h1>
          <p className="page-subtitle">
            Personalize once below and copy or email ready-to-send cancellation scripts for every
            tracked subscription.
          </p>
        </div>
      </div>

      <section className="personalize-bar" aria-label="Script personalization">
        <div className="personalize-field">
          <label htmlFor="guide-name">Your Name</label>
          <input
            id="guide-name"
            type="text"
            className="form-input"
            placeholder="e.g. Alex Rivera"
            value={senderName}
            onChange={(e) => setSenderName(e.target.value)}
          />
        </div>

        <div className="personalize-field">
          <label htmlFor="guide-email">Your Account Email</label>
          <input
            id="guide-email"
            type="email"
            className="form-input"
            placeholder="e.g. you@example.com"
            value={senderEmail}
            onChange={(e) => setSenderEmail(e.target.value)}
          />
        </div>

        <span className="personalize-hint">
          Live-updates placeholders and signatures across all scripts below.
        </span>
      </section>

      {error && (
        <div className="error-banner" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setError('')}>
            ×
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="guides-grid">
          <div className="skeleton-card" />
          <div className="skeleton-card" />
        </div>
      ) : subscriptions.length === 0 ? (
        <div className="empty-state">
          <h3>No playbooks yet</h3>
          <p>Add subscriptions in the Dashboard to generate cancellation guides here.</p>
        </div>
      ) : (
        <div className="guides-grid">
          {subscriptions.map((sub) => {
            const frictionMeta = getFrictionMeta(sub.frictionLevel);
            const fallbackScript = `Hello ${sub.name} Support, please cancel my ${sub.name} subscription immediately, disable auto-renewal, and email written confirmation of my final billing date.`;
            const baseScript = sub.cancelScript || fallbackScript;
            const script = personalizeScript(baseScript, senderName, senderEmail);
            const steps = Array.isArray(sub.cancelSteps) ? sub.cancelSteps : [];
            const hasSafeUrl = isSafeHttpUrl(sub.cancelUrl);
            const mailtoHref = `mailto:?subject=${encodeURIComponent(
              `Cancellation Request — ${sub.name}`
            )}&body=${encodeURIComponent(script)}`;

            return (
              <article key={sub._id} className="guide-card tilt-glass" {...tiltHandlers}>
                <div className="tilt-sheen" aria-hidden="true" />
                <div className="tilt-content" style={{ gap: 14 }}>
                  <div className="guide-header">
                    <div>
                      <div className="card-category">{sub.category || 'Subscription'}</div>
                      <h2 className="guide-title">{sub.name}</h2>
                    </div>
                    <div className="guide-badges">
                      <span className={`badge ${frictionMeta.className}`}>
                        {frictionMeta.shortLabel}
                      </span>
                      <span className="badge countdown-safe">
                        {formatCancelMethod(sub.cancelMethod)}
                      </span>
                    </div>
                  </div>

                  {steps.length > 0 && (
                    <ol className="guide-steps">
                      {steps.map((step, index) => (
                        <li key={index}>{step}</li>
                      ))}
                    </ol>
                  )}

                  <div className="script-box">{script}</div>

                  <div className="guide-actions">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleCopyScript(sub, script)}
                    >
                      {copiedId === sub._id ? 'Copied!' : 'Copy Script'}
                    </button>

                    <a href={mailtoHref} className="btn btn-secondary btn-sm">
                      Send via Email
                    </a>

                    {hasSafeUrl && (
                      <a
                        href={sub.cancelUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary btn-sm"
                      >
                        Open Portal ↗
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default GuidesPage;
