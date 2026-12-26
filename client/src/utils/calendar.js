const formatIcsDate = (date) => {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}${m}${d}`;
};

const escapeIcsText = (text = '') =>
  String(text)
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');

/**
 * Generates and downloads an RFC 5545 .ics all-day calendar reminder for a
 * subscription's real UTC lock-in deadline, including a 1-day-prior alarm.
 */
export const downloadLockInIcs = (subscription) => {
  const rawDate = subscription?.lockInDate || subscription?.renewalDate;
  const start = rawDate ? new Date(rawDate) : null;
  if (!start || Number.isNaN(start.getTime())) return false;

  const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() + 1));
  const nowStamp = `${formatIcsDate(new Date())}T${String(new Date().getUTCHours()).padStart(
    2,
    '0'
  )}${String(new Date().getUTCMinutes()).padStart(2, '0')}00Z`;

  const costLabel = Number(subscription.cost || 0).toFixed(2);
  const summary = `Cancel ${subscription.name} before lock-in`;
  const descriptionLines = [
    `SilentKill Lock-In Reminder`,
    `Service: ${subscription.name}`,
    `Cost: $${costLabel} (${subscription.billingCycle})`,
    `Notice Period: ${subscription.noticePeriodDays ?? 0} days`,
    `Friction: ${subscription.frictionLevel || 'easy'}`,
    `Method: ${subscription.cancelMethod || 'link'}`,
  ];
  if (subscription.cancelUrl) {
    descriptionLines.push(`Cancel URL: ${subscription.cancelUrl}`);
  }
  if (subscription.cancelScript) {
    descriptionLines.push(`Script: ${subscription.cancelScript}`);
  }

  const uid = `silentkill-${subscription._id || Date.now()}@silentkill.local`;

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SilentKill//Lock-In Radar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART;VALUE=DATE:${formatIcsDate(start)}`,
    `DTEND;VALUE=DATE:${formatIcsDate(end)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(descriptionLines.join('\n'))}`,
    'BEGIN:VALARM',
    'TRIGGER:-P1D',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`Reminder: ${summary} tomorrow`)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const safeName = String(subscription.name || 'subscription')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  anchor.href = url;
  anchor.download = `silentkill-${safeName || 'reminder'}-lockin.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
  return true;
};
