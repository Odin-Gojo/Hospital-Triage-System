// frontend/src/utils/formatTime.js

export const HOSPITAL_TZ = import.meta.env.VITE_HOSPITAL_TZ || 'Asia/Kolkata';

export function formatTimeRange(minutesMin, minutesMax) {
  if (minutesMin === undefined || minutesMin === null) return 'Calculating...';
  if (minutesMin <= 0 && minutesMax <= 0) return 'Immediate / Next in line';
  if (minutesMin === minutesMax) return `~${minutesMin} mins`;
  return `${minutesMin}–${minutesMax} mins`;
}

export function formatDateTime(dateStr) {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  return d.toLocaleString('en-US', {
    timeZone: HOSPITAL_TZ,
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

export function formatTimeOnly(dateStr) {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  return d.toLocaleTimeString('en-US', {
    timeZone: HOSPITAL_TZ,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

/**
 * Returns YYYY-MM-DD in the configured hospital time zone (default Asia/Kolkata).
 */
export function getTodayDateString(date = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: HOSPITAL_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  return formatter.format(date);
}
