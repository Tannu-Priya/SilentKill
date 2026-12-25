const CYCLE_SHORT = {
  trial: 'trial',
  monthly: 'mo',
  yearly: 'yr',
};

const CYCLE_FULL = {
  trial: 'Free Trial',
  monthly: 'Monthly',
  yearly: 'Yearly',
};

const CANCEL_METHOD_LABELS = {
  link: 'Direct Link',
  email: 'Email Notice',
  phone: 'Phone Call',
  'in-app': 'In-App Settings',
};

export const formatCurrency = (amount) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

export const formatCycleShort = (cycle) => CYCLE_SHORT[cycle] || cycle;
export const formatCycleFull = (cycle) => CYCLE_FULL[cycle] || cycle;
export const formatCancelMethod = (method) => CANCEL_METHOD_LABELS[method] || method || 'Link';

export const formatDate = (dateInput) => {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
};

export const toDateInputValue = (dateInput) => {
  if (!dateInput) return '';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
};

export const isSafeHttpUrl = (value) => {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

export const computePreviewLockIn = (renewalDateStr, noticeDays) => {
  if (!renewalDateStr) return null;
  const parts = renewalDateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;

  const renewalUtc = Date.UTC(parts[0], parts[1] - 1, parts[2]);
  const notice = Math.max(0, Math.floor(Number(noticeDays) || 0));
  const msPerDay = 24 * 60 * 60 * 1000;
  const lockInDate = new Date(renewalUtc - notice * msPerDay);

  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const daysUntil = Math.round((lockInDate.getTime() - todayUtc) / msPerDay);

  return {
    lockInDate,
    daysUntil,
    isUrgent: daysUntil <= 3,
    isOverdue: daysUntil < 0,
  };
};

export const computeAnnualCostPreview = (cost, billingCycle) => {
  const numericCost = Number(cost) || 0;
  return billingCycle === 'yearly' ? numericCost : numericCost * 12;
};

export const getCountdownLabel = (daysUntilLockIn, status) => {
  if (status === 'killed') return 'Killed';
  if (status === 'renewed') return 'Renewed';
  if (daysUntilLockIn === null || daysUntilLockIn === undefined) return 'No deadline';
  if (daysUntilLockIn < 0) return `${Math.abs(daysUntilLockIn)}d overdue`;
  if (daysUntilLockIn === 0) return 'Lock-in today';
  if (daysUntilLockIn === 1) return '1 day left';
  return `${daysUntilLockIn} days left`;
};

export const getFrictionMeta = (level) => {
  switch (level) {
    case 'hard':
      return { label: 'Hard Cancel', shortLabel: 'Hard', className: 'friction-hard' };
    case 'medium':
      return { label: 'Medium Friction', shortLabel: 'Medium', className: 'friction-medium' };
    case 'easy':
    default:
      return { label: 'Easy Cancel', shortLabel: 'Easy', className: 'friction-easy' };
  }
};
