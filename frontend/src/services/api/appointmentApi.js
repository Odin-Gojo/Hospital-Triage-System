// frontend/src/services/api/appointmentApi.js
import { getStoredState, saveStoredState } from '../mockStore/initialStore';
import { getTodayDateString } from '../../utils/formatTime';
import { assignNextToken, estimateWait } from '../queueEngine';
import realtime from '../realtime';
import { apiRequest, isBackendOnline } from './httpClient';

export async function bookToken({
  patientId,
  doctorId,
  date = getTodayDateString(),
  slotTime = '10:00 AM',
  priority = false
}) {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest('/appointments', {
        method: 'POST',
        body: {
          doctorId,
          date,
          slotTime,
          priority
        }
      });
      return res;
    } catch (err) {
      if (err.code === 'DUPLICATE_ACTIVE_TOKEN' || err.status === 400 || err.status === 409) {
        throw err;
      }
      console.warn('[appointmentApi] Real API booking failed, falling back to mock store:', err.message);
    }
  }

  // Fallback to mock store
  await new Promise((r) => setTimeout(r, 200));
  const store = getStoredState();

  const doctor = store.doctors.find((d) => d.id === doctorId);
  if (!doctor) throw new Error('Doctor not found');

  const patient = store.users.find((u) => u.id === patientId);
  const patientName = patient ? patient.name : 'Registered Patient';
  const patientPhone = patient ? patient.phone : '';

  // Assign sequential token with duplicate prevention (FR-B6, FR-B7)
  const tokenNumber = assignNextToken(doctorId, date, patientId, store);

  const appointment = {
    id: `apt-${Date.now()}`,
    patientId,
    patientName,
    patientPhone,
    doctorId,
    hospitalId: doctor.hospitalId,
    departmentId: doctor.departmentId,
    date,
    tokenNumber,
    priority,
    status: 'WAITING',
    type: 'ONLINE',
    slotTime,
    bookingTime: new Date().toISOString(),
    checkInTime: null,
    calledTime: null,
    inProgressTime: null,
    completedTime: null,
    notes: ''
  };

  store.appointments.push(appointment);

  let queue = store.queues.find((q) => q.doctorId === doctorId && q.date === date);
  if (!queue) {
    queue = { doctorId, date, currentToken: 0, lastToken: tokenNumber, status: 'active' };
    store.queues.push(queue);
  } else {
    queue.lastToken = tokenNumber;
  }

  store.queueEvents.push({
    id: `qe-${Date.now()}`,
    appointmentId: appointment.id,
    doctorId,
    eventType: 'BOOK_TOKEN',
    previousStatus: null,
    newStatus: 'WAITING',
    actorId: patientId,
    timestamp: new Date().toISOString()
  });

  const notif = {
    id: `notif-${Date.now()}`,
    userId: patientId,
    appointmentId: appointment.id,
    title: `Token #${tokenNumber} Booked Successfully`,
    message: `Your token #${tokenNumber} for ${doctor.name} (${date}, ${slotTime}) has been issued.`,
    type: 'BOOKED',
    isRead: false,
    createdAt: new Date().toISOString()
  };
  store.notifications.push(notif);

  saveStoredState(store);
  realtime.publishDoctor(doctorId, 'QUEUE_UPDATED', { doctorId });
  realtime.publishUser(patientId, 'NOTIFICATION', notif);

  return { success: true, data: appointment };
}

export async function getMyAppointments(patientId) {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest('/appointments/my');
      return res;
    } catch (err) {
      console.warn('[appointmentApi] Real API getMyAppointments failed, falling back to mock store:', err.message);
    }
  }

  await new Promise((r) => setTimeout(r, 100));
  const store = getStoredState();

  const myApts = (store.appointments || [])
    .filter((a) => a.patientId === patientId)
    .map((apt) => {
      const doc = store.doctors.find((d) => d.id === apt.doctorId);
      const dept = store.departments.find((dep) => dep.id === apt.departmentId);
      const waitInfo = estimateWait(apt.doctorId, apt.tokenNumber, store);
      return {
        ...apt,
        doctor: doc || null,
        department: dept || null,
        waitEstimate: waitInfo
      };
    })
    .sort((a, b) => new Date(b.bookingTime || 0) - new Date(a.bookingTime || 0));

  return { success: true, data: myApts };
}

export async function getAppointmentById(id) {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest(`/appointments/${id}`);
      return res;
    } catch (err) {
      if (err.status === 404 || err.code === 'NOT_FOUND') throw err;
      console.warn('[appointmentApi] Real API getAppointmentById failed, falling back to mock store:', err.message);
    }
  }

  await new Promise((r) => setTimeout(r, 100));
  const store = getStoredState();

  const apt = store.appointments.find((a) => a.id === id);
  if (!apt) {
    const error = new Error('Appointment not found');
    error.code = 'NOT_FOUND';
    throw error;
  }

  const doc = store.doctors.find((d) => d.id === apt.doctorId);
  const dept = store.departments.find((dep) => dep.id === apt.departmentId);
  const hosp = store.hospitals.find((h) => h.id === apt.hospitalId);
  const waitInfo = estimateWait(apt.doctorId, apt.tokenNumber, store);

  return {
    success: true,
    data: {
      ...apt,
      doctor: doc || null,
      department: dept || null,
      hospital: hosp || null,
      waitEstimate: waitInfo
    }
  };
}

export async function cancelAppointment(appointmentId, reason = 'Patient cancellation', actorId = 'system') {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest(`/appointments/${appointmentId}/cancel`, {
        method: 'PUT',
        body: { reason }
      });
      return res;
    } catch (err) {
      if (err.status === 400 || err.code === 'CANNOT_CANCEL') throw err;
      console.warn('[appointmentApi] Real API cancel failed, falling back to mock store:', err.message);
    }
  }

  await new Promise((r) => setTimeout(r, 100));
  const store = getStoredState();

  const apt = store.appointments.find((a) => a.id === appointmentId);
  if (!apt) throw new Error('Appointment not found');

  if (['COMPLETED', 'CANCELLED'].includes(apt.status)) {
    throw new Error(`Cannot cancel appointment already ${apt.status}`);
  }

  const prevStatus = apt.status;
  apt.status = 'CANCELLED';
  apt.notes = reason;

  store.queueEvents.push({
    id: `qe-${Date.now()}`,
    appointmentId,
    doctorId: apt.doctorId,
    eventType: 'CANCEL_APPOINTMENT',
    previousStatus: prevStatus,
    newStatus: 'CANCELLED',
    actorId,
    timestamp: new Date().toISOString()
  });

  saveStoredState(store);
  realtime.publishDoctor(apt.doctorId, 'QUEUE_UPDATED', { doctorId: apt.doctorId });

  return { success: true, data: apt };
}

export async function submitFeedback({ appointmentId, rating, comment, patientId }) {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest(`/appointments/${appointmentId}/feedback`, {
        method: 'POST',
        body: { rating, comment }
      });
      return res;
    } catch (err) {
      if (err.status === 409 || err.code === 'FEEDBACK_EXISTS') throw err;
      console.warn('[appointmentApi] Real API feedback failed, falling back to mock store:', err.message);
    }
  }

  await new Promise((r) => setTimeout(r, 150));
  const store = getStoredState();

  const apt = store.appointments.find((a) => a.id === appointmentId);
  if (!apt) throw new Error('Appointment not found');

  if (apt.status !== 'COMPLETED') {
    throw new Error('Feedback can only be submitted for completed consultations.');
  }

  const existing = store.feedbacks.find((f) => f.appointmentId === appointmentId);
  if (existing) {
    existing.rating = rating;
    existing.comment = comment;
    saveStoredState(store);
    return { success: true, data: existing };
  }

  const patient = store.users.find((u) => u.id === patientId);
  const newFeedback = {
    id: `fb-${Date.now()}`,
    appointmentId,
    patientId: patientId || apt.patientId,
    patientName: patient ? patient.name : apt.patientName,
    doctorId: apt.doctorId,
    rating,
    comment,
    createdAt: new Date().toISOString()
  };

  store.feedbacks.push(newFeedback);
  saveStoredState(store);

  return { success: true, data: newFeedback };
}

export async function getAppointmentFeedbacks(doctorId = null) {
  const store = getStoredState();
  if (doctorId) {
    return { success: true, data: store.feedbacks.filter((f) => f.doctorId === doctorId) };
  }
  return { success: true, data: store.feedbacks };
}
