// frontend/src/services/api/queueApi.js
import { getTodayDateString } from '../../utils/formatTime';
import { USE_MOCK, apiRequest } from './httpClient';
import { getDoctors, getDoctorById } from './doctorApi';
import { normalizeAppointment } from './appointmentApi';

function normalizeQueueRecord(queue) {
  if (!queue) return null;
  return {
    ...queue,
    id: queue.id || queue._id?.toString(),
    doctorId: typeof queue.doctorId === 'object' ? queue.doctorId.id || queue.doctorId._id?.toString() : queue.doctorId,
    status: (queue.status || 'active').toLowerCase()
  };
}

export async function getDoctorQueue(doctorId, date = getTodayDateString()) {
  if (USE_MOCK) {
    const { getStoredState } = await import('../mockStore/initialStore');
    const { estimateWait } = await import('../queueEngine');

    await new Promise((r) => setTimeout(r, 100));
    const store = getStoredState();

    const doctor = store.doctors.find((d) => d.id === doctorId);
    if (!doctor) {
      const error = new Error('Doctor not found');
      error.code = 'NOT_FOUND';
      throw error;
    }

    const queueRecord = store.queues.find((q) => q.doctorId === doctorId && q.date === date) || {
      doctorId,
      date,
      currentToken: 0,
      lastToken: 0,
      status: 'active'
    };

    const appointments = (store.appointments || [])
      .filter((a) => a.doctorId === doctorId && a.date === date)
      .sort((a, b) => a.tokenNumber - b.tokenNumber);

    const enrichedAppointments = appointments.map((apt) => ({
      ...apt,
      waitEstimate: estimateWait(doctorId, apt.tokenNumber, store)
    }));

    const waitingCount = enrichedAppointments.filter((a) =>
      ['WAITING', 'CHECKED_IN'].includes(a.status)
    ).length;

    const inRoom = enrichedAppointments.find((a) => a.status === 'IN_PROGRESS');
    const called = enrichedAppointments.find((a) => a.status === 'CALLED');

    return {
      success: true,
      data: {
        doctor,
        queue: queueRecord,
        appointments: enrichedAppointments,
        activeCalled: called || null,
        activeInRoom: inRoom || null,
        waitingCount,
        totalToday: appointments.length,
        completedToday: appointments.filter((a) => a.status === 'COMPLETED').length
      }
    };
  }

  const [res, docRes] = await Promise.all([
    apiRequest(`/queue/${doctorId}?date=${encodeURIComponent(date)}`),
    getDoctorById(doctorId).catch(() => ({ data: { id: doctorId, name: 'Doctor' } }))
  ]);

  const queueData = res.data;
  const doctor = docRes?.data || { id: doctorId, name: 'Doctor' };
  const rawAppointments = queueData.appointments || [];
  const appointments = rawAppointments
    .map((a) => ({
      ...normalizeAppointment(a),
      doctor,
      department: doctor.department || null
    }))
    .sort((a, b) => a.tokenNumber - b.tokenNumber);

  const waitingCount = appointments.filter((a) => ['WAITING', 'CHECKED_IN'].includes(a.status)).length;
  const inRoom = appointments.find((a) => a.status === 'IN_PROGRESS') || null;
  const called = appointments.find((a) => a.status === 'CALLED') || null;
  const normalizedQueue = normalizeQueueRecord(queueData.queue || { doctorId, date, status: queueData.status, currentToken: queueData.currentToken });

  return {
    success: true,
    data: {
      doctor,
      queue: normalizedQueue,
      appointments,
      activeCalled: called,
      activeInRoom: inRoom,
      waitingCount,
      totalToday: appointments.length,
      completedToday: appointments.filter((a) => a.status === 'COMPLETED').length
    }
  };
}

export async function getQueueStatus(doctorId, date = getTodayDateString()) {
  if (USE_MOCK) {
    const res = await getDoctorQueue(doctorId, date);
    const { doctor, queue, activeCalled, activeInRoom, waitingCount, totalToday } = res.data;

    return {
      success: true,
      data: {
        doctorId: doctor.id,
        doctorName: doctor.name,
        departmentId: doctor.departmentId,
        roomNumber: doctor.roomNumber,
        status: queue.status,
        currentToken: activeInRoom?.tokenNumber || activeCalled?.tokenNumber || queue.currentToken || null,
        currentServingToken: activeInRoom?.tokenNumber || activeCalled?.tokenNumber || null,
        activeState: activeInRoom ? 'IN_PROGRESS' : activeCalled ? 'CALLED' : 'IDLE',
        waitingCount,
        totalTokensToday: totalToday
      }
    };
  }

  const res = await apiRequest(`/queue/${doctorId}/status?date=${encodeURIComponent(date)}`);
  const d = res.data || {};
  const tokens = d.tokens || [];
  const inProgress = tokens.find((t) => t.status === 'IN_PROGRESS');
  const called = tokens.find((t) => t.status === 'CALLED');

  return {
    ...res,
    data: {
      ...d,
      status: (d.status || 'active').toLowerCase(),
      currentServingToken: inProgress?.tokenNumber || called?.tokenNumber || d.currentToken || null,
      activeState: inProgress ? 'IN_PROGRESS' : called ? 'CALLED' : 'IDLE'
    }
  };
}

/**
 * Public zero-PII queue summary for the public waiting hall display (/live-display).
 * Uses public GET /doctors and public GET /queue/:id/status (no staff auth required).
 */
export async function getPublicLiveQueues(date = getTodayDateString()) {
  if (USE_MOCK) {
    const { getAllActiveQueues } = await import('./receptionApi');
    return getAllActiveQueues(date);
  }

  const docsRes = await getDoctors();
  const doctors = docsRes.data || [];

  const cards = await Promise.all(
    doctors.map(async (doctor) => {
      try {
        const statusRes = await apiRequest(`/queue/${doctor.id}/status?date=${encodeURIComponent(date)}`);
        const d = statusRes.data || {};
        const tokens = d.tokens || [];
        const counters = d.counters || {};
        const activeCalled = tokens.find((t) => t.status === 'CALLED') || null;
        const activeInRoom = tokens.find((t) => t.status === 'IN_PROGRESS') || null;
        const waitingCount =
          typeof counters.waiting === 'number' || typeof counters.checkedIn === 'number'
            ? (counters.waiting || 0) + (counters.checkedIn || 0)
            : tokens.filter((t) => ['WAITING', 'CHECKED_IN'].includes(t.status)).length;

        return {
          doctor,
          department: doctor.department || null,
          queue: {
            doctorId: doctor.id,
            date,
            currentToken: d.currentToken || 0,
            status: (d.status || 'active').toLowerCase(),
            counters
          },
          activeCalled,
          activeInRoom,
          waitingCount,
          totalTokens: counters.total ?? tokens.length,
          completedCount: counters.completed ?? tokens.filter((t) => t.status === 'COMPLETED').length
        };
      } catch {
        return {
          doctor,
          department: doctor.department || null,
          queue: { doctorId: doctor.id, date, currentToken: 0, status: 'active' },
          activeCalled: null,
          activeInRoom: null,
          waitingCount: 0,
          totalTokens: 0,
          completedCount: 0
        };
      }
    })
  );

  return { success: true, data: cards };
}

export async function callNext(doctorId, date = getTodayDateString(), actorId = 'system') {
  if (USE_MOCK) {
    const { getStoredState, saveStoredState } = await import('../mockStore/initialStore');
    const { isValidTransition, getNextEligibleAppointment } = await import('../queueEngine');
    const { default: realtime } = await import('../realtime');

    await new Promise((r) => setTimeout(r, 150));
    const store = getStoredState();

    // D5 parity check
    const activeExists = (store.appointments || []).find(
      (a) => a.doctorId === doctorId && a.date === date && ['CALLED', 'IN_PROGRESS'].includes(a.status)
    );
    if (activeExists) {
      const error = new Error('Doctor already has an active patient. Complete or skip before calling next.');
      error.code = 'ACTIVE_PATIENT_EXISTS';
      throw error;
    }

    const nextApt = getNextEligibleAppointment(doctorId, date, store);
    if (!nextApt) {
      const error = new Error('No checked-in patients currently waiting in line.');
      error.code = 'NO_WAITING_PATIENTS';
      throw error;
    }

    if (!isValidTransition(nextApt.status, 'CALLED')) {
      const error = new Error(`Cannot transition appointment from ${nextApt.status} to CALLED.`);
      error.code = 'INVALID_TRANSITION';
      throw error;
    }

    const prevStatus = nextApt.status;
    nextApt.status = 'CALLED';
    nextApt.calledTime = new Date().toISOString();

    let queue = store.queues.find((q) => q.doctorId === doctorId && q.date === date);
    if (!queue) {
      queue = { doctorId, date, currentToken: nextApt.tokenNumber, lastToken: nextApt.tokenNumber, status: 'active' };
      store.queues.push(queue);
    } else {
      queue.currentToken = Math.max(queue.currentToken || 0, nextApt.tokenNumber);
    }

    store.queueEvents.push({
      id: `qe-${Date.now()}`,
      appointmentId: nextApt.id,
      doctorId,
      eventType: 'CALL_NEXT',
      previousStatus: prevStatus,
      newStatus: 'CALLED',
      actorId,
      timestamp: new Date().toISOString()
    });

    const doctor = store.doctors.find((d) => d.id === doctorId);
    const notif = {
      id: `notif-${Date.now()}`,
      userId: nextApt.patientId,
      appointmentId: nextApt.id,
      title: `Token #${nextApt.tokenNumber} Called!`,
      message: `${doctor ? doctor.name : 'Your Doctor'} has called your token. Please proceed to ${doctor?.roomNumber || 'the consultation room'}.`,
      type: 'CALLED',
      isRead: false,
      createdAt: new Date().toISOString()
    };
    store.notifications.push(notif);

    saveStoredState(store);
    realtime.publishDoctor(doctorId, 'QUEUE_UPDATED', { doctorId, currentToken: nextApt.tokenNumber });
    realtime.publishUser(nextApt.patientId, 'NOTIFICATION', notif);

    return { success: true, data: nextApt };
  }

  return apiRequest(`/queue/${doctorId}/next`, {
    method: 'POST',
    body: { date }
  });
}

export async function skipPatient(appointmentId, doctorId, actorId = 'system') {
  if (USE_MOCK) {
    const { getStoredState, saveStoredState } = await import('../mockStore/initialStore');
    const { isValidTransition } = await import('../queueEngine');
    const { default: realtime } = await import('../realtime');

    await new Promise((r) => setTimeout(r, 100));
    const store = getStoredState();

    const apt = store.appointments.find((a) => a.id === appointmentId);
    if (!apt) throw new Error('Appointment not found');

    if (!isValidTransition(apt.status, 'SKIPPED')) {
      const error = new Error(`Cannot skip appointment from current status ${apt.status}.`);
      error.code = 'INVALID_TRANSITION';
      throw error;
    }

    const prevStatus = apt.status;
    apt.status = 'SKIPPED';
    apt.skippedTime = new Date().toISOString();

    store.queueEvents.push({
      id: `qe-${Date.now()}`,
      appointmentId,
      doctorId: apt.doctorId,
      eventType: 'SKIP_PATIENT',
      previousStatus: prevStatus,
      newStatus: 'SKIPPED',
      actorId,
      timestamp: new Date().toISOString()
    });

    saveStoredState(store);
    realtime.publishDoctor(apt.doctorId, 'QUEUE_UPDATED', { doctorId: apt.doctorId });

    return { success: true, data: apt };
  }

  if (!doctorId) {
    throw new Error('Doctor ID is required to skip an appointment.');
  }

  return apiRequest(`/queue/${doctorId}/skip`, {
    method: 'POST',
    body: { appointmentId }
  });
}

export async function recallPatient(appointmentId, doctorId, actorId = 'system') {
  if (USE_MOCK) {
    const { getStoredState, saveStoredState } = await import('../mockStore/initialStore');
    const { isValidTransition } = await import('../queueEngine');
    const { default: realtime } = await import('../realtime');

    await new Promise((r) => setTimeout(r, 100));
    const store = getStoredState();

    const apt = store.appointments.find((a) => a.id === appointmentId);
    if (!apt) throw new Error('Appointment not found');

    // D4 parity: SKIPPED -> CHECKED_IN
    if (!isValidTransition(apt.status, 'CHECKED_IN')) {
      const error = new Error(`Cannot recall appointment from status ${apt.status}.`);
      error.code = 'INVALID_TRANSITION';
      throw error;
    }

    const prevStatus = apt.status;
    apt.status = 'CHECKED_IN';

    store.queueEvents.push({
      id: `qe-${Date.now()}`,
      appointmentId,
      doctorId: apt.doctorId,
      eventType: 'RECALL_PATIENT',
      previousStatus: prevStatus,
      newStatus: 'CHECKED_IN',
      actorId,
      timestamp: new Date().toISOString()
    });

    saveStoredState(store);
    realtime.publishDoctor(apt.doctorId, 'QUEUE_UPDATED', { doctorId: apt.doctorId });

    return { success: true, data: apt };
  }

  if (!doctorId) {
    throw new Error('Doctor ID is required to recall an appointment.');
  }

  return apiRequest(`/queue/${doctorId}/recall`, {
    method: 'POST',
    body: { appointmentId }
  });
}

export async function startConsultation(appointmentId, doctorId, actorId = 'system') {
  if (USE_MOCK) {
    const { getStoredState, saveStoredState } = await import('../mockStore/initialStore');
    const { isValidTransition } = await import('../queueEngine');
    const { default: realtime } = await import('../realtime');

    await new Promise((r) => setTimeout(r, 100));
    const store = getStoredState();

    const apt = store.appointments.find((a) => a.id === appointmentId);
    if (!apt) throw new Error('Appointment not found');

    if (!isValidTransition(apt.status, 'IN_PROGRESS')) {
      const error = new Error(`Cannot start consultation from status ${apt.status}.`);
      error.code = 'INVALID_TRANSITION';
      throw error;
    }

    const prevStatus = apt.status;
    apt.status = 'IN_PROGRESS';
    apt.inProgressTime = new Date().toISOString();

    store.queueEvents.push({
      id: `qe-${Date.now()}`,
      appointmentId,
      doctorId: apt.doctorId,
      eventType: 'START_CONSULTATION',
      previousStatus: prevStatus,
      newStatus: 'IN_PROGRESS',
      actorId,
      timestamp: new Date().toISOString()
    });

    saveStoredState(store);
    realtime.publishDoctor(apt.doctorId, 'QUEUE_UPDATED', { doctorId: apt.doctorId });

    return { success: true, data: apt };
  }

  if (!doctorId) {
    throw new Error('Doctor ID is required to start consultation.');
  }

  return apiRequest(`/queue/${doctorId}/start`, {
    method: 'POST',
    body: { appointmentId }
  });
}

export async function completeConsultation(appointmentId, notes = '', doctorId, actorId = 'system') {
  if (USE_MOCK) {
    const { getStoredState, saveStoredState } = await import('../mockStore/initialStore');
    const { isValidTransition } = await import('../queueEngine');
    const { default: realtime } = await import('../realtime');

    await new Promise((r) => setTimeout(r, 120));
    const store = getStoredState();

    const apt = store.appointments.find((a) => a.id === appointmentId);
    if (!apt) throw new Error('Appointment not found');

    if (!isValidTransition(apt.status, 'COMPLETED')) {
      const error = new Error(`Cannot complete appointment from status ${apt.status}.`);
      error.code = 'INVALID_TRANSITION';
      throw error;
    }

    const prevStatus = apt.status;
    apt.status = 'COMPLETED';
    apt.completedTime = new Date().toISOString();
    if (notes) apt.notes = notes;

    store.queueEvents.push({
      id: `qe-${Date.now()}`,
      appointmentId,
      doctorId: apt.doctorId,
      eventType: 'COMPLETE_CONSULTATION',
      previousStatus: prevStatus,
      newStatus: 'COMPLETED',
      actorId,
      timestamp: new Date().toISOString()
    });

    saveStoredState(store);
    realtime.publishDoctor(apt.doctorId, 'QUEUE_UPDATED', { doctorId: apt.doctorId });

    return { success: true, data: apt };
  }

  if (!doctorId) {
    throw new Error('Doctor ID is required to complete consultation.');
  }

  return apiRequest(`/queue/${doctorId}/complete`, {
    method: 'POST',
    body: { appointmentId, notes }
  });
}

export async function markNoShow(appointmentId, doctorId) {
  if (USE_MOCK) {
    const { getStoredState, saveStoredState } = await import('../mockStore/initialStore');
    const { isValidTransition } = await import('../queueEngine');
    const { default: realtime } = await import('../realtime');

    const store = getStoredState();
    const apt = store.appointments.find((a) => a.id === appointmentId);
    if (!apt) throw new Error('Appointment not found');
    if (!isValidTransition(apt.status, 'NO_SHOW')) {
      const error = new Error(`Cannot mark no-show from status ${apt.status}.`);
      error.code = 'INVALID_TRANSITION';
      throw error;
    }
    apt.status = 'NO_SHOW';
    saveStoredState(store);
    realtime.publishDoctor(apt.doctorId, 'QUEUE_UPDATED', { doctorId: apt.doctorId });
    return { success: true, data: apt };
  }

  if (!doctorId) {
    throw new Error('Doctor ID is required to mark no-show.');
  }

  return apiRequest(`/queue/${doctorId}/no-show`, {
    method: 'POST',
    body: { appointmentId }
  });
}

export async function pauseQueue(doctorId, date = getTodayDateString(), reason = 'Doctor temporary break') {
  if (USE_MOCK) {
    const { getStoredState, saveStoredState } = await import('../mockStore/initialStore');
    const { default: realtime } = await import('../realtime');

    const store = getStoredState();
    let queue = store.queues.find((q) => q.doctorId === doctorId && q.date === date);
    if (!queue) {
      queue = { doctorId, date, currentToken: 0, lastToken: 0, status: 'paused', pausedReason: reason };
      store.queues.push(queue);
    } else {
      queue.status = 'paused';
      queue.pausedReason = reason;
    }

    saveStoredState(store);
    realtime.publishDoctor(doctorId, 'QUEUE_UPDATED', { doctorId, status: 'paused' });
    return { success: true, data: queue };
  }

  return apiRequest(`/queue/${doctorId}/pause`, {
    method: 'POST',
    body: reason ? { date, reason } : { date }
  });
}

export async function resumeQueue(doctorId, date = getTodayDateString()) {
  if (USE_MOCK) {
    const { getStoredState, saveStoredState } = await import('../mockStore/initialStore');
    const { default: realtime } = await import('../realtime');

    const store = getStoredState();
    const queue = store.queues.find((q) => q.doctorId === doctorId && q.date === date);
    if (queue) {
      queue.status = 'active';
      queue.pausedReason = null;
    }

    saveStoredState(store);
    realtime.publishDoctor(doctorId, 'QUEUE_UPDATED', { doctorId, status: 'active' });
    return { success: true, data: queue };
  }

  return apiRequest(`/queue/${doctorId}/resume`, {
    method: 'POST',
    body: { date }
  });
}
