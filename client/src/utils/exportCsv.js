const csvCell = (value) => {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export const exportSubscriptionsCsv = (subscriptions = []) => {
  const headers = [
    'Name',
    'Category',
    'Status',
    'Cost',
    'Billing Cycle',
    'Monthly Equivalent',
    'Annualized Cost',
    'Renewal Date (UTC)',
    'Notice Period (Days)',
    'Lock-In Date (UTC)',
    'Days Until Lock-In',
    'Urgent',
    'Friction',
    'Cancel Method',
    'Cancel URL',
    'Annualized Savings',
  ];

  const rows = subscriptions.map((sub) => [
    sub.name,
    sub.category,
    sub.status,
    Number(sub.cost || 0).toFixed(2),
    sub.billingCycle,
    Number(sub.monthlyEquivalent || 0).toFixed(2),
    Number(sub.annualizedCost || 0).toFixed(2),
    sub.renewalDate ? new Date(sub.renewalDate).toISOString().slice(0, 10) : '',
    sub.noticePeriodDays ?? 0,
    sub.lockInDate ? new Date(sub.lockInDate).toISOString().slice(0, 10) : '',
    sub.daysUntilLockIn ?? '',
    sub.isUrgent ? 'Yes' : 'No',
    sub.frictionLevel,
    sub.cancelMethod,
    sub.cancelUrl || '',
    Number(sub.annualizedSavings || 0).toFixed(2),
  ]);

  const csv = [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);

  anchor.href = url;
  anchor.download = `silentkill-subscriptions-${stamp}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
};
