const mongoose = require('mongoose');

const isSafeHttpUrl = (value) => {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const subscriptionSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Subscription name is required'],
      trim: true,
      minlength: [1, 'Subscription name cannot be empty'],
      maxlength: [100, 'Subscription name must be 100 characters or fewer'],
    },
    category: {
      type: String,
      trim: true,
      maxlength: [40, 'Category must be 40 characters or fewer'],
      default: 'Software',
    },
    cost: {
      type: Number,
      required: [true, 'Cost is required'],
      min: [0, 'Cost cannot be negative'],
      max: [1000000, 'Cost exceeds maximum allowed value'],
    },
    billingCycle: {
      type: String,
      required: [true, 'Billing cycle is required'],
      enum: {
        values: ['trial', 'monthly', 'yearly'],
        message: 'Billing cycle must be trial, monthly, or yearly',
      },
      default: 'monthly',
    },
    renewalDate: {
      type: Date,
      required: [true, 'Renewal date is required'],
    },
    noticePeriodDays: {
      type: Number,
      required: [true, 'Notice period is required'],
      min: [0, 'Notice period cannot be negative'],
      max: [365, 'Notice period cannot exceed 365 days'],
      default: 0,
    },
    frictionLevel: {
      type: String,
      required: [true, 'Friction level is required'],
      enum: {
        values: ['easy', 'medium', 'hard'],
        message: 'Friction level must be easy, medium, or hard',
      },
      default: 'easy',
    },
    cancelMethod: {
      type: String,
      required: [true, 'Cancel method is required'],
      enum: {
        values: ['link', 'email', 'phone', 'in-app'],
        message: 'Cancel method must be link, email, phone, or in-app',
      },
      default: 'link',
    },
    cancelUrl: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: isSafeHttpUrl,
        message: 'Cancel URL must use http:// or https:// (or be left empty)',
      },
    },
    cancelSteps: {
      type: [
        {
          type: String,
          trim: true,
          maxlength: [240, 'Each cancel step must be 240 characters or fewer'],
        },
      ],
      default: [],
    },
    cancelScript: {
      type: String,
      trim: true,
      maxlength: [3000, 'Cancel script must be 3000 characters or fewer'],
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: ['active', 'killed', 'renewed'],
        message: 'Status must be active, killed, or renewed',
      },
      default: 'active',
      index: true,
    },
    killedAt: {
      type: Date,
      default: null,
    },
    annualizedSavings: {
      type: Number,
      min: [0, 'Annualized savings cannot be negative'],
      default: 0,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

subscriptionSchema.index({ status: 1, renewalDate: 1 });
subscriptionSchema.index({ frictionLevel: 1 });

const Subscription = mongoose.model('Subscription', subscriptionSchema);

module.exports = Subscription;
