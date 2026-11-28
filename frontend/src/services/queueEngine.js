// frontend/src/services/queueEngine.js
import { formatTimeRange } from '../utils/formatTime';

/**
 * Valid status transitions graph per PRD §6.1 / SRS FR-B8:
 * WAITING -> CHECKED_IN, CANCELLED
 * CHECKED_IN -> CALLED, CANCELLED
 * CALLED -> IN_PROGRESS, SKIPPED, NO_SHOW
 * IN_PROGRESS -> COMPLETED
 * SKIPPED -> CALLED (recall), CANCELLED
 * Terminal statuses: COMPLETED, CANCELLED, NO_SHOW
 */
export const VALID_TRANSITIONS = {
  WAITING: ['CHECKED_IN', 'CANCELLED'],
  CHECKED_IN: ['CALLED', 'CANCELLED'],
  CALLED: ['IN_PROGRESS', 'SKIPPED', 'NO_SHOW'],
  IN_PROGRESS: ['COMPLETED'],
  SKIPPED: ['CALLED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: []
};

export function isValidTransition(fromStatus, toStatus) {
  const allowed = VALID_TRANSITIONS[fromStatus] || [];
  return allowed.includes(toStatus);
}

/**
 * Computes wait time as a range per PRD §6.3 / SRS FR-B13.
 * Returns min, max, formatted range, and patient count ahead.
 */
export function estimateWait(doctorId, targetTokenNumber, store) {
  const doctor = (store.doctors || []).find((d) => d.id === doctorId);
  const avgMinutes = doctor ? doctor.avgConsultMinutes || 12 : 12;

  const todayApts = (store.appointments || []).filter(
    (a) => a.doctorId === doctorId && a.date === (store.date || a.date)
  );

  // Active appointments ahead in the queue:
  // Checked-in or called or in-progress tokens that are not yet completed
  const activeAhead = todayApts.filter((a) => {
    if (['COMPLETED', 'CANCELLED', 'NO_SHOW'].includes(a.status)) return false;
    if (a.tokenNumber >= targetTokenNumber) return false;
    return ['CHECKED_IN', 'CALLED', 'IN_PROGRESS'].includes(a.status);
  });

  const patientsAheadCount = activeAhead.length;

  if (patientsAheadCount <= 0) {
    return {
      patientsAhead: 0,
      minMinutes: 0,
      maxMinutes: 5,
      formattedRange: '0–5 mins (Next in line)'
    };
  }

  // Range calculation with variance: ±20% around average duration
  const minPerPatient = Math.max(3, Math.round(avgMinutes * 0.8));
  const maxPerPatient = Math.round(avgMinutes * 1.25);

  const minMinutes = patientsAheadCount * minPerPatient;
  const maxMinutes = patientsAheadCount * maxPerPatient;

  return {
    patientsAhead: patientsAheadCount,
    minMinutes,
    maxMinutes,
    formattedRange: formatTimeRange(minMinutes, maxMinutes)
  };
}

/**
 * Assigns next sequential token number per doctor per date.
 * Enforces rule: patient cannot hold two active tokens for same doctor/date (FR-B7).
 */
export function assignNextToken(doctorId, date, patientId, store) {
  const existingActive = (store.appointments || []).find(
    (a) =>
      a.doctorId === doctorId &&
      a.date === date &&
      a.patientId === patientId &&
      !['COMPLETED', 'CANCELLED', 'NO_SHOW'].includes(a.status)
  );

  if (existingActive) {
    const error = new Error('You already have an active token for this doctor today.');
    error.code = 'ACTIVE_TOKEN_EXISTS';
    error.existingToken = existingActive.tokenNumber;
    throw error;
  }

  const doctorApts = (store.appointments || []).filter(
    (a) => a.doctorId === doctorId && a.date === date
  );

  const highest = doctorApts.reduce((max, apt) => Math.max(max, apt.tokenNumber || 0), 0);
  return highest + 1;
}

/**
 * Selects the next eligible token for a doctor:
 * Priority 1: Priority tokens in CHECKED_IN status
 * Priority 2: Standard tokens in CHECKED_IN status (ordered by tokenNumber)
 * Priority 3: Any SKIPPED tokens marked for auto-recall (if none checked-in)
 */
export function getNextEligibleAppointment(doctorId, date, store) {
  const doctorApts = (store.appointments || []).filter(
    (a) => a.doctorId === doctorId && a.date === date
  );

  const checkedIn = doctorApts.filter((a) => a.status === 'CHECKED_IN');

  // Check priority flag first
  const priorityCheckedIn = checkedIn.filter((a) => a.priority);
  if (priorityCheckedIn.length > 0) {
    return priorityCheckedIn.sort((a, b) => a.tokenNumber - b.tokenNumber)[0];
  }

  // Normal checked in
  if (checkedIn.length > 0) {
    return checkedIn.sort((a, b) => a.tokenNumber - b.tokenNumber)[0];
  }

  return null;
}
