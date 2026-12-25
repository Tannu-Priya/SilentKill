require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Subscription = require('../models/Subscription');
const { calculateAnnualCost } = require('../utils/dateHelpers');

const utcDaysFromNow = (days) => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days));
};

const demoSubscriptions = [
  {
    name: 'Figma Pro Trial',
    category: 'Design',
    cost: 15.0,
    billingCycle: 'trial',
    renewalDate: utcDaysFromNow(2),
    noticePeriodDays: 0, // Lock-in in 2 days (URGENT trial)
    frictionLevel: 'easy',
    cancelMethod: 'link',
    cancelUrl: 'https://www.figma.com/settings',
    cancelSteps: [
      'Export any paid team libraries or dev-mode specs',
      'Open Team Settings → Billing → Cancel Trial',
      'Confirm downgrade to Starter free plan',
    ],
    cancelScript:
      'Hi Figma Support, please cancel my Figma Pro free trial before it converts to a paid monthly plan and confirm no charges will be applied.',
    status: 'active',
  },
  {
    name: 'Equinox All Access Gym',
    category: 'Fitness',
    cost: 295.0,
    billingCycle: 'monthly',
    renewalDate: utcDaysFromNow(31),
    noticePeriodDays: 30, // Lock-in in 1 day (URGENT notice-period trap)
    frictionLevel: 'hard',
    cancelMethod: 'email',
    cancelUrl: 'https://www.equinox.com/account',
    cancelSteps: [
      'Download latest billing statement as PDF',
      'Send formal 30-day written cancellation notice via email',
      'Save signed confirmation PDF showing final billing date',
    ],
    cancelScript:
      'Hi Concierge Team, please accept this email as my formal 30-day written notice to cancel my Equinox All Access membership effective on the earliest contractually permitted date. Please reply with confirmation of my final charge and end date.',
    status: 'active',
  },
  {
    name: 'Adobe Creative Cloud',
    category: 'Creative',
    cost: 59.99,
    billingCycle: 'monthly',
    renewalDate: utcDaysFromNow(22),
    noticePeriodDays: 14, // Lock-in in 8 days (Active, non-urgent)
    frictionLevel: 'hard',
    cancelMethod: 'in-app',
    cancelUrl: 'https://account.adobe.com/plans',
    cancelSteps: [
      'Back up cloud documents, fonts, and presets locally',
      'Open Account → Plans → Manage Plan → Cancel Plan',
      'Decline retention discount offers and ask chat to waive early fee',
    ],
    cancelScript:
      'Hello, I would like to cancel my Adobe Creative Cloud plan and stop auto-renewal. Please waive any early-termination fee and email me a cancellation confirmation number.',
    status: 'active',
  },
  {
    name: 'Notion Plus Annual',
    category: 'Productivity',
    cost: 120.0,
    billingCycle: 'yearly',
    renewalDate: utcDaysFromNow(45),
    noticePeriodDays: 3, // Lock-in in 42 days (Active)
    frictionLevel: 'medium',
    cancelMethod: 'link',
    cancelUrl: 'https://www.notion.so/my-account',
    cancelSteps: [
      'Export workspace pages as Markdown & CSV backup',
      'Go to Settings & Members → Billing → Change Plan',
      'Switch back to Free plan before renewal date',
    ],
    cancelScript:
      'Hello Notion Support, please disable auto-renewal for my annual Notion Plus plan and confirm the downgrade date.',
    status: 'active',
  },
  {
    name: 'Bloomberg Digital',
    category: 'News & Media',
    cost: 34.99,
    billingCycle: 'monthly',
    renewalDate: utcDaysFromNow(-10),
    noticePeriodDays: 7,
    frictionLevel: 'hard',
    cancelMethod: 'phone',
    cancelUrl: 'https://www.bloomberg.com/account',
    cancelSteps: [
      'Save bookmarked articles offline',
      'Call retention line and decline $1.99 promo extension',
      'Log confirmation email #BLB-44812',
    ],
    cancelScript:
      'I am calling to permanently cancel my Bloomberg Digital subscription. Please skip retention offers and email my cancellation confirmation today.',
    status: 'killed',
    killedAt: utcDaysFromNow(-4),
    annualizedSavings: calculateAnnualCost(34.99, 'monthly'),
  },
];

/**
 * Idempotent seed: inserts each demo subscription only if no record with the
 * same name exists yet, so running `npm run seed` repeatedly never duplicates rows.
 */
const seed = async () => {
  try {
    await connectDB();

    let inserted = 0;
    let skipped = 0;

    for (const item of demoSubscriptions) {
      const result = await Subscription.updateOne(
        { name: item.name },
        { $setOnInsert: item },
        { upsert: true }
      );
      if (result.upsertedCount > 0) {
        inserted += 1;
        console.log(` + Inserted: [${item.status.toUpperCase()}] ${item.name}`);
      } else {
        skipped += 1;
        console.log(` = Skipped (already exists): ${item.name}`);
      }
    }

    console.log(`Seed complete — inserted ${inserted}, skipped ${skipped}.`);
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seed();
