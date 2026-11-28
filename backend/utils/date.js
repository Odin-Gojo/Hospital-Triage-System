// backend/utils/date.js
import { env } from '../config/env.js';

export function todayInTZ(date = new Date(), timeZone = env.HOSPITAL_TZ || 'Asia/Kolkata') {
  const d = date instanceof Date ? date : new Date(date);
  // en-CA produces YYYY-MM-DD format
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  return formatter.format(d);
}

export function hourInTZ(date = new Date(), timeZone = env.HOSPITAL_TZ || 'Asia/Kolkata') {
  const d = date instanceof Date ? date : new Date(date);
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: 'numeric',
    hour12: false
  });
  const parts = formatter.formatToParts(d);
  const hourPart = parts.find((p) => p.type === 'hour');
  return parseInt(hourPart?.value || '0', 10);
}

export function isValidDateString(str) {
  if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const [y, m, d] = str.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}
