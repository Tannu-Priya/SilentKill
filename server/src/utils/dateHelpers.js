const MS_PER_DAY = 24 * 60 * 60 * 1000;
const URGENT_THRESHOLD_DAYS = 3;

const roundCurrency = (value) => Math.round((Number(value) || 0) * 100) / 100;

/**
 * Truncate any date input to 00:00:00.000Z so DST and local timezone offsets
 * never shift deadline countdowns by a day.
 */
const toUtcDayStart = (dateInput) => {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return null;
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
};

/**
 * Monthly equivalent spend. Free trials store their post-trial conversion price
 * as a monthly rate so users see true burn exposure before the deadline hits.
 */
const calculateMonthlyCost = (cost, billingCycle = 'monthly') => {
  const amount = Number(cost) || 0;
  if (billingCycle === 'yearly') return roundCurrency(amount / 12);
  return roundCurrency(amount);
};

const calculateAnnualCost = (cost, billingCycle = 'monthly') => {
  const amount = Number(cost) || 0;
  if (billingCycle === 'yearly') return roundCurrency(amount);
  return roundCurrency(amount * 12);
};

const calculateLockInDate = (renewalDate, noticePeriodDays = 0) => {
  const renewalDay = toUtcDayStart(renewalDate);
  if (!renewalDay) return null;
  const notice = Math.max(0, Math.floor(Number(noticePeriodDays) || 0));
  return new Date(renewalDay.getTime() - notice * MS_PER_DAY);
};

const calculateDaysUntil = (targetDate, now = new Date()) => {
  const targetDay = toUtcDayStart(targetDate);
  const todayUtc = toUtcDayStart(now);
  if (!targetDay || !todayUtc) return null;
  return Math.round((targetDay.getTime() - todayUtc.getTime()) / MS_PER_DAY);
};

const computeUrgency = (subscription, now = new Date()) => {
  const lockInDate = calculateLockInDate(subscription.renewalDate, subscription.noticePeriodDays);
  const isActive = subscription.status === 'active';
  const daysUntilLockIn = isActive ? calculateDaysUntil(lockInDate, now) : null;
  const daysUntilRenewal = isActive ? calculateDaysUntil(subscription.renewalDate, now) : null;
  const isUrgent = isActive && daysUntilLockIn !== null && daysUntilLockIn <= URGENT_THRESHOLD_DAYS;
  const isOverdue = isActive && daysUntilLockIn !== null && daysUntilLockIn < 0;

  return {
    lockInDate,
    daysUntilLockIn,
    daysUntilRenewal,
    isUrgent,
    isOverdue,
  };
};

const enrichSubscription = (doc, now = new Date()) => {
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  const { lockInDate, daysUntilLockIn, daysUntilRenewal, isUrgent, isOverdue } = computeUrgency(
    plain,
    now
  );

  return {
    ...plain,
    lockInDate: lockInDate ? lockInDate.toISOString() : null,
    daysUntilLockIn,
    daysUntilRenewal,
    isUrgent,
    isOverdue,
    monthlyEquivalent: calculateMonthlyCost(plain.cost, plain.billingCycle),
    annualizedCost: calculateAnnualCost(plain.cost, plain.billingCycle),
  };
};

module.exports = {
  MS_PER_DAY,
  URGENT_THRESHOLD_DAYS,
  roundCurrency,
  toUtcDayStart,
  calculateMonthlyCost,
  calculateAnnualCost,
  calculateLockInDate,
  calculateDaysUntil,
  computeUrgency,
  enrichSubscription,
};
