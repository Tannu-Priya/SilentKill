const Subscription = require('../models/Subscription');
const {
  MS_PER_DAY,
  URGENT_THRESHOLD_DAYS,
  roundCurrency,
  toUtcDayStart,
  calculateAnnualCost,
  enrichSubscription,
} = require('../utils/dateHelpers');

const ALLOWED_FIELDS = [
  'name',
  'category',
  'cost',
  'billingCycle',
  'renewalDate',
  'noticePeriodDays',
  'frictionLevel',
  'cancelMethod',
  'cancelUrl',
  'cancelSteps',
  'cancelScript',
  'status',
];

const isSafeHttpUrl = (value) => {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const normalizeSteps = (steps) => {
  if (!Array.isArray(steps)) return [];
  return steps
    .map((step) => (typeof step === 'string' ? step.trim() : ''))
    .filter(Boolean);
};

const extractAndValidatePayload = (body, { isCreate = false } = {}) => {
  const errors = [];
  const payload = {};

  for (const field of ALLOWED_FIELDS) {
    if (body[field] === undefined) continue;
    payload[field] = body[field];
  }

  if (isCreate || payload.name !== undefined) {
    if (typeof payload.name !== 'string' || !payload.name.trim()) {
      errors.push('name is required and must be a non-empty string');
    } else {
      payload.name = payload.name.trim();
    }
  }

  if (isCreate || payload.cost !== undefined) {
    const cost = Number(payload.cost);
    if (payload.cost === '' || payload.cost === null || Number.isNaN(cost) || cost < 0) {
      errors.push('cost must be a number greater than or equal to 0');
    } else {
      payload.cost = cost;
    }
  }

  if (isCreate || payload.renewalDate !== undefined) {
    const parsed = new Date(payload.renewalDate);
    if (!payload.renewalDate || Number.isNaN(parsed.getTime())) {
      errors.push('renewalDate must be a valid ISO date');
    } else {
      payload.renewalDate = parsed;
    }
  }

  if (isCreate || payload.noticePeriodDays !== undefined) {
    const notice = Number(payload.noticePeriodDays ?? 0);
    if (Number.isNaN(notice) || notice < 0 || notice > 365) {
      errors.push('noticePeriodDays must be between 0 and 365');
    } else {
      payload.noticePeriodDays = Math.floor(notice);
    }
  }

  if (payload.cancelUrl !== undefined) {
    payload.cancelUrl = String(payload.cancelUrl).trim();
    if (!isSafeHttpUrl(payload.cancelUrl)) {
      errors.push('cancelUrl must start with http:// or https://');
    }
  }

  if (payload.cancelSteps !== undefined) {
    payload.cancelSteps = normalizeSteps(payload.cancelSteps);
  }

  if (payload.cancelScript !== undefined) {
    payload.cancelScript = String(payload.cancelScript).trim();
  }

  if (payload.category !== undefined) {
    payload.category = String(payload.category).trim() || 'Software';
  }

  // Prevent bypassing /kill audit fields via generic PATCH
  if (isCreate && payload.status === 'killed') {
    errors.push('Create subscriptions as active; use PATCH /:id/kill to mark as killed');
  }

  return { payload, errors };
};

const sortSubscriptions = (items, sortKey) => {
  const list = [...items];

  switch (sortKey) {
    case 'cost':
      return list.sort((a, b) => b.monthlyEquivalent - a.monthlyEquivalent);
    case 'newest':
      return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    case 'lockIn':
    default:
      return list.sort((a, b) => {
        if (a.status === 'active' && b.status !== 'active') return -1;
        if (a.status !== 'active' && b.status === 'active') return 1;
        if (a.status !== 'active' && b.status !== 'active') {
          return new Date(b.killedAt || b.updatedAt) - new Date(a.killedAt || a.updatedAt);
        }
        return (a.daysUntilLockIn ?? 999999) - (b.daysUntilLockIn ?? 999999);
      });
  }
};

/**
 * GET /api/subscriptions?status=&friction=&search=&sort=lockIn|cost|newest
 */
const getSubscriptions = async (req, res, next) => {
  try {
    const { status = 'all', friction = 'all', search = '', sort = 'lockIn' } = req.query;
    const filter = {};

    const normalizedFriction = String(friction).toLowerCase();
    if (['easy', 'medium', 'hard'].includes(normalizedFriction)) {
      filter.frictionLevel = normalizedFriction;
    }

    const normalizedStatus = String(status).toLowerCase();
    if (normalizedStatus === 'killed' || normalizedStatus === 'renewed') {
      filter.status = normalizedStatus;
    } else if (normalizedStatus === 'active' || normalizedStatus === 'urgent') {
      filter.status = 'active';
    }

    const trimmedSearch = String(search).trim();
    if (trimmedSearch) {
      const escaped = trimmedSearch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { name: { $regex: escaped, $options: 'i' } },
        { category: { $regex: escaped, $options: 'i' } },
      ];
    }

    const docs = await Subscription.find(filter).lean();
    const now = new Date();
    let enriched = docs.map((doc) => enrichSubscription(doc, now));

    if (normalizedStatus === 'urgent') {
      enriched = enriched.filter((item) => item.isUrgent);
    }

    const sorted = sortSubscriptions(enriched, String(sort));

    res.status(200).json({
      success: true,
      count: sorted.length,
      data: sorted,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/subscriptions/summary
 * Uses MongoDB $facet aggregation with UTC-normalized renewal dates so urgentCount
 * matches computeUrgency() (daysUntilLockIn <= 3) identically.
 */
const getSummary = async (req, res, next) => {
  try {
    const todayUtc = toUtcDayStart(new Date());
    // Exclusive upper bound: anything strictly before today + 4 days has daysUntilLockIn <= 3
    const urgentExclusiveCutoff = new Date(
      todayUtc.getTime() + (URGENT_THRESHOLD_DAYS + 1) * MS_PER_DAY
    );

    const [result] = await Subscription.aggregate([
      {
        $addFields: {
          monthlyEquivalent: {
            $cond: [
              { $eq: ['$billingCycle', 'yearly'] },
              { $divide: ['$cost', 12] },
              '$cost',
            ],
          },
          normalizedRenewalUtc: {
            $dateTrunc: { date: '$renewalDate', unit: 'day', timezone: 'UTC' },
          },
        },
      },
      {
        $addFields: {
          lockInDate: {
            $subtract: ['$normalizedRenewalUtc', { $multiply: ['$noticePeriodDays', MS_PER_DAY] }],
          },
        },
      },
      {
        $facet: {
          activeStats: [
            { $match: { status: 'active' } },
            {
              $group: {
                _id: null,
                monthlyBurn: { $sum: '$monthlyEquivalent' },
                activeCount: { $sum: 1 },
                urgentCount: {
                  $sum: {
                    $cond: [{ $lt: ['$lockInDate', urgentExclusiveCutoff] }, 1, 0],
                  },
                },
              },
            },
          ],
          killedStats: [
            { $match: { status: 'killed' } },
            {
              $group: {
                _id: null,
                killedCount: { $sum: 1 },
                totalSaved: { $sum: '$annualizedSavings' },
              },
            },
          ],
          renewedStats: [{ $match: { status: 'renewed' } }, { $count: 'count' }],
          totalCount: [{ $count: 'count' }],
        },
      },
    ]);

    const activeStats = result?.activeStats?.[0] || {
      monthlyBurn: 0,
      activeCount: 0,
      urgentCount: 0,
    };
    const killedStats = result?.killedStats?.[0] || {
      killedCount: 0,
      totalSaved: 0,
    };

    res.status(200).json({
      success: true,
      data: {
        monthlyBurn: roundCurrency(activeStats.monthlyBurn),
        urgentCount: activeStats.urgentCount,
        totalSaved: roundCurrency(killedStats.totalSaved),
        activeCount: activeStats.activeCount,
        killedCount: killedStats.killedCount,
        renewedCount: result?.renewedStats?.[0]?.count || 0,
        totalCount: result?.totalCount?.[0]?.count || 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getSubscriptionById = async (req, res, next) => {
  try {
    const subscription = await Subscription.findById(req.params.id).lean();
    if (!subscription) {
      return res.status(404).json({ success: false, error: 'Subscription not found' });
    }
    return res.status(200).json({ success: true, data: enrichSubscription(subscription) });
  } catch (error) {
    return next(error);
  }
};

const createSubscription = async (req, res, next) => {
  try {
    const { payload, errors } = extractAndValidatePayload(req.body, { isCreate: true });
    if (errors.length > 0) {
      return res.status(400).json({ success: false, error: errors[0], details: errors });
    }

    const created = await Subscription.create(payload);
    return res.status(201).json({ success: true, data: enrichSubscription(created) });
  } catch (error) {
    return next(error);
  }
};

const updateSubscription = async (req, res, next) => {
  try {
    const { payload, errors } = extractAndValidatePayload(req.body, { isCreate: false });
    if (errors.length > 0) {
      return res.status(400).json({ success: false, error: errors[0], details: errors });
    }

    const existing = await Subscription.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Subscription not found' });
    }

    if (payload.status === 'killed' && existing.status !== 'killed') {
      return res.status(400).json({
        success: false,
        error: 'Use PATCH /api/subscriptions/:id/kill to mark a subscription as killed',
      });
    }

    Object.assign(existing, payload);

    if (existing.status === 'killed') {
      existing.annualizedSavings = calculateAnnualCost(existing.cost, existing.billingCycle);
    } else if (existing.status === 'active' || existing.status === 'renewed') {
      existing.killedAt = null;
      existing.annualizedSavings = 0;
    }

    await existing.save();
    return res.status(200).json({ success: true, data: enrichSubscription(existing) });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/subscriptions/:id/kill
 * Idempotent transition: re-calling on an already-killed record preserves its
 * original killedAt timestamp and annualizedSavings.
 */
const killSubscription = async (req, res, next) => {
  try {
    const subscription = await Subscription.findById(req.params.id);
    if (!subscription) {
      return res.status(404).json({ success: false, error: 'Subscription not found' });
    }

    if (subscription.status === 'killed') {
      return res.status(200).json({
        success: true,
        message: 'Subscription is already marked as killed',
        data: enrichSubscription(subscription),
      });
    }

    subscription.status = 'killed';
    subscription.killedAt = new Date();
    subscription.annualizedSavings = calculateAnnualCost(
      subscription.cost,
      subscription.billingCycle
    );
    await subscription.save();

    return res.status(200).json({
      success: true,
      message: `Killed ${subscription.name} — saving $${subscription.annualizedSavings.toFixed(2)}/yr`,
      data: enrichSubscription(subscription),
    });
  } catch (error) {
    return next(error);
  }
};

const deleteSubscription = async (req, res, next) => {
  try {
    const deleted = await Subscription.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Subscription not found' });
    }
    return res.status(200).json({
      success: true,
      message: 'Subscription deleted permanently',
      data: { id: deleted._id },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getSubscriptions,
  getSummary,
  getSubscriptionById,
  createSubscription,
  updateSubscription,
  killSubscription,
  deleteSubscription,
};
