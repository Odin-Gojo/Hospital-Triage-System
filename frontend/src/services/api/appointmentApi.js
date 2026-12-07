// frontend/src/services/api/appointmentApi.js
import { getTodayDateString } from '../../utils/formatTime';
import { USE_MOCK, apiRequest } from './httpClient';

function getEntityId(value) {
  if (!value) return null;
  if (typeof value === 'string') return value;
  return value.id || value._id?.toString() || null;
}

export function normalizeAppointment(apt) {
  if (!apt) return null;
  const docObj = apt.doctorId && typeof apt.doctorId === 'object' ? apt.doctorId : apt.doctor || null;
  const deptObj =
    apt.departmentId && typeof apt.departmentId === 'object' ? apt.departmentId : apt.department || null;
  const hospObj =
    apt.hospitalId && typeof apt.hospitalId === 'object' ? apt.hospitalId : apt.hospital || null;

  const doctor = docObj
    ? {
        ...docObj,
        id: getEntityId(docObj),
        avatar: docObj.avatar || docObj.image || '',
        avgConsultMinutes: docObj.avgConsultMinutes || docObj.avgConsultationTime || 15
      }
    : null;

  const department = deptObj
    ? {
        ...deptObj,
        id: getEntityId(deptObj)
      }
    : null;

  const hospital = hospObj
    ? {
        ...hospObj,
        id: getEntityId(hospObj)
      }
    : null;

  return {
    ...apt,
    id: getEntityId(apt),
    patientId: getEntityId(apt.patientId),
    doctorId: getEntityId(apt.doctorId),
    departmentId: getEntityId(apt.departmentId),
    hospitalId: getEntityId(apt.hospitalId),
    doctor,
    department,
    hospital,
    doctorName: apt.doctorName || doctor?.name || 'Doctor',
    departmentName: apt.departmentName || department?.name || '',
    roomNumber: apt.roomNumber || doctor?.roomNumber || ''
  };
}

async function attachWaitEstimate(normalized) {
  if (!normalized) return normalized;
  const activeStatuses = ['WAITING', 'CHECKED_IN', 'CALLED', 'IN_PROGRESS'];
  if (!activeStatuses.includes(normalized.status) || !normalized.doctorId) {
    return normalized;
  }

  try {
    const estRes = await apiRequest(
      `/queue/${normalized.doctorId}/estimate?date=${encodeURIComponent(normalized.date)}&tokenNumber=${normalized.tokenNumber}`
    );
    return { ...normalized, waitEstimate: estRes.data };
  } catch {
    return normalized;
  }
}

export async function bookToken({
  patientId,
  doctorId,
  date = getTodayDateString(),
  slotTime = '10:00 AM'
}) {
  if (USE_MOCK) {
    const { getStoredState, saveStoredState } = await import('../mockStore/initialStore');
    const { assignNextToken, estimateWait } = await import('../queueEngine');
    const { default: realtime } = await import('../realtime');

    await new Promise((r) => setTimeout(r, 150));
    const store = getStoredState();

    const doctor = store.doctors.find((d) => d.id === doctorId);
    if (!doctor) throw new Error('Doctor not found');

    const patient = store.users.find((u) => u.id === patientId);
    const tokenNumber = assignNextToken(doctorId, date, patientId, store);

    const newAppointment = {
      id: `apt-${Date.now()}`,
      patientId,
      patientName: patient ? patient.name : 'Unknown Patient',
      patientPhone: patient ? patient.phone : '',
      doctorId,
      hospitalId: doctor.hospitalId,
      departmentId: doctor.departmentId,
      date,
      tokenNumber,
      priority: false,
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

    store.appointments.push(newAppointment);

    let queue = store.queues.find((q) => q.doctorId === doctorId && q.date === date);
    if (!queue) {
      queue = { doctorId, date, currentToken: 0, lastToken: tokenNumber, status: 'active' };
      store.queues.push(queue);
    } else {
      queue.lastToken = Math.max(queue.lastToken, tokenNumber);
    }

    store.queueEvents.push({
      id: `qe-${Date.now()}`,
      appointmentId: newAppointment.id,
      doctorId,
      eventType: 'BOOK_TOKEN',
      previousStatus: null,
      newStatus: 'WAITING',
      actorId: patientId,
      timestamp: new Date().toISOString()
    });

    store.notifications.push({
      id: `notif-${Date.now()}`,
      userId: patientId,
      appointmentId: newAppointment.id,
      title: `Token #${tokenNumber} Confirmed`,
      message: `Digital token #${tokenNumber} confirmed with ${doctor.name} (${doctor.roomNumber}).`,
      type: 'BOOKED',
      isRead: false,
      createdAt: new Date().toISOString()
    });

    saveStoredState(store);
    realtime.publishDoctor(doctorId, 'QUEUE_UPDATED', { doctorId, date, lastToken: tokenNumber });

    return {
      success: true,
      data: {
        ...newAppointment,
        doctor,
        department: store.departments.find((d) => d.id === doctor.departmentId) || null,
        waitEstimate: estimateWait(doctorId, tokenNumber, store)
      }
    };
  }

  // Real mode: patient may ONLY send doctorId, date, slotTime (S-03)
  // Auto-retry once on TOKEN_COLLISION (FE-08)
  try {
    const res = await apiRequest('/appointments', {
      method: 'POST',
      body: { doctorId, date, slotTime }
    });
    const normalized = normalizeAppointment(res.data);
    return { ...res, data: await attachWaitEstimate(normalized) };
  } catch (err) {
    if (err.code === 'TOKEN_COLLISION') {
      const retryRes = await apiRequest('/appointments', {
        method: 'POST',
        body: { doctorId, date, slotTime }
      });
      const normalized = normalizeAppointment(retryRes.data);
      return { ...retryRes, data: await attachWaitEstimate(normalized) };
    }
    throw err;
  }
}

export async function getMyAppointments(patientId) {
  if (USE_MOCK) {
    const { getStoredState } = await import('../mockStore/initialStore');
    const { estimateWait } = await import('../queueEngine');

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
          doctorName: doc?.name || 'Doctor',
          departmentName: dept?.name || '',
          roomNumber: doc?.roomNumber || '',
          waitEstimate: waitInfo
        };
      })
      .sort((a, b) => new Date(b.bookingTime || 0) - new Date(a.bookingTime || 0));

    return { success: true, data: myApts };
  }

  const res = await apiRequest('/appointments/my');
  const rawList = Array.isArray(res.data) ? res.data : [];
  const normalizedList = await Promise.all(
    rawList.map((apt) => attachWaitEstimate(normalizeAppointment(apt)))
  );
  return { ...res, data: normalizedList };
}

export async function getAppointmentById(id) {
  if (USE_MOCK) {
    const { getStoredState } = await import('../mockStore/initialStore');
    const { estimateWait } = await import('../queueEngine');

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
        doctorName: doc?.name || 'Doctor',
        departmentName: dept?.name || '',
        roomNumber: doc?.roomNumber || '',
        waitEstimate: waitInfo
      }
    };
  }

  const res = await apiRequest(`/appointments/${id}`);
  const normalized = normalizeAppointment(res.data);
  return { ...res, data: await attachWaitEstimate(normalized) };
}

export async function cancelAppointment(appointmentId, reason = 'Patient cancellation', actorId = 'system') {
  if (USE_MOCK) {
    const { getStoredState, saveStoredState } = await import('../mockStore/initialStore');
    const { default: realtime } = await import('../realtime');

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

  return apiRequest(`/appointments/${appointmentId}/cancel`, {
    method: 'PUT',
    body: { reason }
  });
}

export async function submitFeedback({ appointmentId, rating, comment, patientId }) {
  if (USE_MOCK) {
    const { getStoredState, saveStoredState } = await import('../mockStore/initialStore');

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

  return apiRequest(`/appointments/${appointmentId}/feedback`, {
    method: 'POST',
    body: { rating, comment }
  });
}

export async function getAppointmentFeedbacks(doctorId = null) {
  if (USE_MOCK) {
    const { getStoredState } = await import('../mockStore/initialStore');
    const store = getStoredState();
    if (doctorId) {
      return { success: true, data: store.feedbacks.filter((f) => f.doctorId === doctorId) };
    }
    return { success: true, data: store.feedbacks };
  }

  return { success: true, data: [] };
}
