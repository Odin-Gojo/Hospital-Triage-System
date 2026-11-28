// frontend/src/utils/formatTime.js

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
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

export function getTodayDateString() {
  const d = new Date();
  return d.toISOString().split('T')[0];
}
