import { useEffect, useMemo, useState } from 'react';
import {
  computeAnnualCostPreview,
  computePreviewLockIn,
  formatCurrency,
  formatDate,
  getCountdownLabel,
  isSafeHttpUrl,
  toDateInputValue,
} from '../utils/formatters';

const DEFAULT_FORM = {
  name: '',
  category: 'Software',
  cost: '',
  billingCycle: 'monthly',
  renewalDate: '',
  noticePeriodDays: '0',
  frictionLevel: 'easy',
  cancelMethod: 'link',
  cancelUrl: '',
  stepsText: '',
  cancelScript: '',
  status: 'active',
};

const getDefaultRenewalDate = () => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + 14);
  return d.toISOString().slice(0, 10);
};

const SubscriptionFormModal = ({ isOpen, initialData, onClose, onSave, isSubmitting }) => {
  const [form, setForm] = useState(DEFAULT_FORM);
  const [error, setError] = useState('');

  const isEditing = Boolean(initialData?._id);

  useEffect(() => {
    if (!isOpen) return;
    setError('');

    if (initialData) {
      setForm({
        name: initialData.name || '',
        category: initialData.category || 'Software',
        cost: initialData.cost !== undefined ? String(initialData.cost) : '',
        billingCycle: initialData.billingCycle || 'monthly',
        renewalDate: toDateInputValue(initialData.renewalDate),
        noticePeriodDays: String(initialData.noticePeriodDays ?? 0),
        frictionLevel: initialData.frictionLevel || 'easy',
        cancelMethod: initialData.cancelMethod || 'link',
        cancelUrl: initialData.cancelUrl || '',
        stepsText: Array.isArray(initialData.cancelSteps)
          ? initialData.cancelSteps.join('\n')
          : '',
        cancelScript: initialData.cancelScript || '',
        status: initialData.status || 'active',
      });
    } else {
      setForm({
        ...DEFAULT_FORM,
        renewalDate: getDefaultRenewalDate(),
      });
    }
  }, [isOpen, initialData]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const preview = useMemo(
    () => computePreviewLockIn(form.renewalDate, form.noticePeriodDays),
    [form.renewalDate, form.noticePeriodDays]
  );

  const annualPreview = useMemo(
    () => computeAnnualCostPreview(form.cost, form.billingCycle),
    [form.cost, form.billingCycle]
  );

  if (!isOpen) return null;

  const updateField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedName = form.name.trim();
    const numericCost = Number(form.cost);
    const numericNotice = Number(form.noticePeriodDays);
    const trimmedUrl = form.cancelUrl.trim();

    if (!trimmedName) {
      setError('Service name is required.');
      return;
    }
    if (form.cost === '' || Number.isNaN(numericCost) || numericCost < 0) {
      setError('Cost must be a number greater than or equal to 0.');
      return;
    }
    if (!form.renewalDate) {
      setError('Renewal date is required.');
      return;
    }
    if (Number.isNaN(numericNotice) || numericNotice < 0 || numericNotice > 365) {
      setError('Notice period must be between 0 and 365 days.');
      return;
    }
    if (trimmedUrl && !isSafeHttpUrl(trimmedUrl)) {
      setError('Cancel URL must start with http:// or https:// (or be left empty).');
      return;
    }

    const cancelSteps = form.stepsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const payload = {
      name: trimmedName,
      category: form.category.trim() || 'Software',
      cost: numericCost,
      billingCycle: form.billingCycle,
      renewalDate: `${form.renewalDate}T00:00:00.000Z`,
      noticePeriodDays: Math.floor(numericNotice),
      frictionLevel: form.frictionLevel,
      cancelMethod: form.cancelMethod,
      cancelUrl: trimmedUrl,
      cancelSteps,
      cancelScript: form.cancelScript.trim(),
    };

    if (isEditing && initialData.status !== 'killed') {
      payload.status = form.status;
    }

    try {
      await onSave(payload, initialData?._id);
    } catch (err) {
      setError(err.message || 'Failed to save subscription.');
    }
  };

  return (
    <div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sub-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal">
        <div className="modal-header">
          <div>
            <h2 id="sub-modal-title">
              {isEditing ? `Edit ${initialData.name}` : 'Add Subscription'}
            </h2>
            <p className="modal-subtitle">
              Track trials and notice periods to surface your real cancel-by deadline.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="form-error">{error}</div>}

            <div className="form-grid-2">
              <div className="form-field">
                <label htmlFor="sub-name">Service Name *</label>
                <input
                  id="sub-name"
                  type="text"
                  className="form-input"
                  placeholder="e.g. Figma Pro Trial"
                  value={form.name}
                  onChange={updateField('name')}
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="sub-category">Category</label>
                <input
                  id="sub-category"
                  type="text"
                  className="form-input"
                  placeholder="e.g. Design, Fitness"
                  value={form.category}
                  onChange={updateField('category')}
                />
              </div>
            </div>

            <div className="form-grid-3">
              <div className="form-field">
                <label htmlFor="sub-cost">Cost (USD) *</label>
                <input
                  id="sub-cost"
                  type="number"
                  min="0"
                  step="0.01"
                  className="form-input mono"
                  placeholder="15.00"
                  value={form.cost}
                  onChange={updateField('cost')}
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="sub-cycle">Billing Cycle *</label>
                <select
                  id="sub-cycle"
                  className="form-select"
                  value={form.billingCycle}
                  onChange={updateField('billingCycle')}
                >
                  <option value="trial">Trial (converts monthly)</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="sub-friction">Cancel Friction *</label>
                <select
                  id="sub-friction"
                  className="form-select"
                  value={form.frictionLevel}
                  onChange={updateField('frictionLevel')}
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
            </div>

            <div className="form-grid-3">
              <div className="form-field">
                <label htmlFor="sub-renewal">Renewal / Trial End *</label>
                <input
                  id="sub-renewal"
                  type="date"
                  className="form-input mono"
                  value={form.renewalDate}
                  onChange={updateField('renewalDate')}
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="sub-notice">Notice Period (days) *</label>
                <input
                  id="sub-notice"
                  type="number"
                  min="0"
                  max="365"
                  step="1"
                  className="form-input mono"
                  value={form.noticePeriodDays}
                  onChange={updateField('noticePeriodDays')}
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="sub-method">Cancel Method *</label>
                <select
                  id="sub-method"
                  className="form-select"
                  value={form.cancelMethod}
                  onChange={updateField('cancelMethod')}
                >
                  <option value="link">Link</option>
                  <option value="email">Email</option>
                  <option value="phone">Phone</option>
                  <option value="in-app">In-App</option>
                </select>
              </div>
            </div>

            {preview && (
              <div
                className={`deadline-preview ${preview.isUrgent ? 'preview-urgent' : ''}`}
                aria-live="polite"
              >
                <div>
                  <div className="preview-label">Real Cancel-By Lock-In Date (UTC)</div>
                  <div className="preview-date">{formatDate(preview.lockInDate)}</div>
                </div>
                <div className="preview-right">
                  <div className="preview-label">
                    {preview.isUrgent && <span className="pulse-dot pulse-dot-sm" aria-hidden="true" />}
                    {preview.isUrgent ? 'Urgent Kill Zone (≤ 3d)' : 'Safe Window'}
                  </div>
                  <div
                    className="preview-date tabular"
                    style={{ color: preview.isUrgent ? '#fda4af' : '#34d399' }}
                  >
                    {getCountdownLabel(preview.daysUntil, 'active')}
                  </div>
                </div>
              </div>
            )}

            <div className="form-grid-2">
              <div className="form-field">
                <label htmlFor="sub-url">Direct Cancel URL (http/https)</label>
                <input
                  id="sub-url"
                  type="url"
                  className="form-input"
                  placeholder="https://provider.com/billing"
                  value={form.cancelUrl}
                  onChange={updateField('cancelUrl')}
                />
              </div>

              {isEditing && initialData.status !== 'killed' && (
                <div className="form-field">
                  <label htmlFor="sub-status">Status</label>
                  <select
                    id="sub-status"
                    className="form-select"
                    value={form.status}
                    onChange={updateField('status')}
                  >
                    <option value="active">Active</option>
                    <option value="renewed">Renewed</option>
                  </select>
                </div>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="sub-steps">Cancellation Checklist (one step per line)</label>
              <textarea
                id="sub-steps"
                className="form-textarea"
                placeholder={'Export backup data\nOpen Billing Settings\nSave confirmation email'}
                value={form.stepsText}
                onChange={updateField('stepsText')}
              />
              <span className="form-hint">
                Annualized exposure:{' '}
                <strong className="mono">{formatCurrency(annualPreview)}/yr</strong>
              </span>
            </div>

            <div className="form-field">
              <label htmlFor="sub-script">Cancellation Script (Email / Phone / Chat)</label>
              <textarea
                id="sub-script"
                className="form-textarea"
                placeholder="Hello, please cancel my subscription immediately and confirm no further charges..."
                value={form.cancelScript}
                onChange={updateField('cancelScript')}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              {isSubmitting
                ? 'Saving...'
                : isEditing
                  ? 'Save Changes'
                  : 'Create Subscription'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SubscriptionFormModal;
