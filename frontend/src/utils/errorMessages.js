// frontend/src/utils/errorMessages.js

const ERROR_MESSAGE_MAP = {
  TOKEN_COLLISION: 'High booking traffic occurred. Please try again.',
  DUPLICATE_ACTIVE_TOKEN: 'You already hold an active token for this doctor today.',
  ACTIVE_TOKEN_EXISTS: 'You already hold an active token for this doctor today.',
  QUEUE_PAUSED: 'Queue is currently paused by the doctor. Please wait until it resumes.',
  NO_WAITING_PATIENTS: 'No checked-in patients are currently waiting in the queue.',
  NO_PATIENTS_WAITING: 'No checked-in patients are currently waiting in the queue.',
  ACTIVE_PATIENT_EXISTS: 'An active patient is already called or in consultation. Complete or skip them first.',
  RACE_CONFLICT: 'Queue state changed while your request was sent. Queue refreshed.',
  INVALID_TRANSITION: 'Queue state changed while your request was sent. Please check the updated status.',
  SESSION_EXPIRED: 'Your session has expired. Please sign in again.',
  UNAUTHORIZED: 'Authentication required. Please sign in to continue.',
  FORBIDDEN: 'You do not have permission to perform this action.',
  INVALID_CREDENTIALS: 'Invalid email or password. Please check your credentials.',
  EMAIL_EXISTS: 'An account with this email address already exists.',
  DATE_IN_PAST: 'Cannot book appointments for past dates.',
  INVALID_DATE: 'Please choose a valid appointment date.',
  DOCTOR_NOT_AVAILABLE: 'The selected doctor is currently unavailable.',
  NOT_FOUND: 'The requested record could not be found.',
  FEEDBACK_EXISTS: 'Feedback has already been submitted for this appointment.',
  NOT_COMPLETED: 'Feedback can only be submitted after your consultation is completed.',
  CANNOT_CANCEL: 'This appointment can no longer be cancelled.',
  UNKNOWN_FIELDS_REJECTED: 'Invalid request fields submitted. Please refresh and try again.',
  MISSING_REQUIRED_FIELDS: 'Please fill in all required fields before submitting.',
  RATE_LIMIT_EXCEEDED: 'Too many attempts. Please wait a few minutes and try again.',
  DATABASE_UNAVAILABLE: 'Server is currently unavailable. Retrying…',
  NETWORK_ERROR: 'Server is waking up or unreachable — retrying…'
};

export function getFriendlyErrorMessage(err, fallback = 'An unexpected error occurred. Please try again.') {
  if (!err) return fallback;
  if (typeof err === 'string') return err;

  const code = err.code;
  if (code && ERROR_MESSAGE_MAP[code]) {
    return ERROR_MESSAGE_MAP[code];
  }

  // Never leak raw Mongoose, Mongo, or Node stack/driver messages
  const raw = err.message || '';
  const looksInternal =
    /mongoose|mongodb|cast to objectid|buffering timed out|econnrefused|e11000|syntaxerror|typeerror/i.test(raw);

  if (looksInternal) {
    return fallback;
  }

  return raw || fallback;
}
