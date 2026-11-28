// frontend/src/utils/qrPayload.js

/**
 * Encodes only a safe, non-guessable appointment reference and hospital identifier.
 * Zero patient PII (no name, phone, email, condition) is included per SECURITY.md §5.1.
 */
export function generateQrPayload(appointmentId, tokenNumber, doctorId) {
  return JSON.stringify({
    ref: appointmentId,
    token: tokenNumber,
    doc: doctorId,
    v: 1
  });
}

export function parseQrPayload(rawString) {
  try {
    const data = JSON.parse(rawString);
    if (data && data.ref) {
      return { appointmentId: data.ref, tokenNumber: data.token, doctorId: data.doc };
    }
  } catch (err) {
    // If raw string is just the appointment ID
    if (rawString && typeof rawString === 'string') {
      return { appointmentId: rawString };
    }
  }
  return null;
}
