const test = require('node:test');
const assert = require('node:assert/strict');

const {
  calculateMonthlyCost,
  calculateAnnualCost,
  calculateLockInDate,
  calculateDaysUntil,
  computeUrgency,
  enrichSubscription,
} = require('../src/utils/dateHelpers');

test('calculateMonthlyCost handles trial, monthly, and yearly cycles', () => {
  assert.equal(calculateMonthlyCost(15, 'trial'), 15);
  assert.equal(calculateMonthlyCost(29.99, 'monthly'), 29.99);
  assert.equal(calculateMonthlyCost(120, 'yearly'), 10);
});

test('calculateAnnualCost handles trial, monthly, and yearly cycles', () => {
  assert.equal(calculateAnnualCost(15, 'trial'), 180);
  assert.equal(calculateAnnualCost(34.99, 'monthly'), 419.88);
  assert.equal(calculateAnnualCost(240, 'yearly'), 240);
});

test('calculateLockInDate subtracts noticePeriodDays on UTC day boundaries', () => {
  const lockIn = calculateLockInDate('2026-12-30T23:59:59.000Z', 14);
  assert.equal(lockIn.toISOString(), '2026-12-16T00:00:00.000Z');
});

test('calculateDaysUntil ignores time-of-day across UTC boundaries', () => {
  const lateNight = new Date('2026-12-10T23:55:00.000Z');
  assert.equal(calculateDaysUntil('2026-12-13T00:05:00.000Z', lateNight), 3);
  assert.equal(calculateDaysUntil('2026-12-10T00:00:00.000Z', lateNight), 0);
  assert.equal(calculateDaysUntil('2026-12-08T12:00:00.000Z', lateNight), -2);
});

test('computeUrgency flags active items with daysUntilLockIn <= 3 as isUrgent', () => {
  const now = new Date('2026-12-10T00:00:00.000Z');

  // Exactly 3 days left -> urgent
  assert.equal(
    computeUrgency({ status: 'active', renewalDate: '2026-12-13', noticePeriodDays: 0 }, now)
      .isUrgent,
    true
  );

  // Notice period pulls 17-day renewal down to 3 days -> urgent
  assert.equal(
    computeUrgency({ status: 'active', renewalDate: '2026-12-27', noticePeriodDays: 14 }, now)
      .isUrgent,
    true
  );

  // 4 days left -> NOT urgent
  assert.equal(
    computeUrgency({ status: 'active', renewalDate: '2026-12-14', noticePeriodDays: 0 }, now)
      .isUrgent,
    false
  );

  // Killed or renewed items are NEVER urgent
  assert.equal(
    computeUrgency({ status: 'killed', renewalDate: '2026-12-11', noticePeriodDays: 0 }, now)
      .isUrgent,
    false
  );
  assert.equal(
    computeUrgency({ status: 'renewed', renewalDate: '2026-12-11', noticePeriodDays: 0 }, now)
      .isUrgent,
    false
  );
});

test('enrichSubscription attaches lockInDate, urgency, and cost fields', () => {
  const now = new Date('2026-12-10T00:00:00.000Z');
  const enriched = enrichSubscription(
    {
      name: 'Figma Pro Trial',
      cost: 15,
      billingCycle: 'trial',
      renewalDate: '2026-12-12T00:00:00.000Z',
      noticePeriodDays: 0,
      status: 'active',
    },
    now
  );

  assert.equal(enriched.lockInDate, '2026-12-12T00:00:00.000Z');
  assert.equal(enriched.daysUntilLockIn, 2);
  assert.equal(enriched.isUrgent, true);
  assert.equal(enriched.isOverdue, false);
  assert.equal(enriched.monthlyEquivalent, 15);
  assert.equal(enriched.annualizedCost, 180);
});
