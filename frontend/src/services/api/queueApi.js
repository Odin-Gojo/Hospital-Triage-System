// frontend/src/services/api/queueApi.js
import { getStoredState, saveStoredState } from '../mockStore/initialStore';
import { getTodayDateString } from '../../utils/formatTime';
import {
  isValidTransition,
  getNextEligibleAppointment,
  estimateWait
} from '../queueEngine';
import realtime from '../realtime';
import { apiRequest, isBackendOnline } from './httpClient';

export async function getDoctorQueue(doctorId, date = getTodayDateString()) {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest(`/queue/${doctorId}?date=${date}`);
      const queueData = res.data;

      const doctorRes = await apiRequest(`/doctors/${doctorId}`).catch(() => ({ data: null }));
      const doctor = doctorRes?.data || { id: doctorId, name: 'Doctor' };

      const appointments = queueData.appointments || [];
      const waitingCount = appointments.filter((a) => ['WAITING', 'CHECKED_IN'].includes(a.status)).length;
      const inRoom = appointments.find((a) => a.status === 'IN_PROGRESS');
      const called = appointments.find((a) => a.status === 'CALLED');

      return {
        success: true,
        data: {
          doctor,
          queue: queueData.queue || queueData,
          appointments,
          activeCalled: called || null,
          activeInRoom: inRoom || null,
          waitingCount,
          totalToday: appointments.length,
          completedToday: appointments.filter((a) => a.status === 'COMPLETED').length
        }
      };
    } catch (err) {
      console.warn('[queueApi] Real API failed, falling back to mock store:', err.message);
    }
  }

  // Fallback to mock store
  await new Promise((r) => setTimeout(r, 100));
  const store = getStoredState();

  const doctor = store.doctors.find((d) => d.id === doctorId);
  if (!doctor) {
    const error = new Error('Doctor not found');
    error.code = 'NOT_FOUND';
    throw error;
  }

  const queueRecord = store.queues.find(
    (q) => q.doctorId === doctorId && q.date === date
  ) || {
    doctorId,
    date,
    currentToken: 0,
    lastToken: 0,
    status: 'active'
  };

  const appointments = (store.appointments || [])
    .filter((a) => a.doctorId === doctorId && a.date === date)
    .sort((a, b) => a.tokenNumber - b.tokenNumber);

  const enrichedAppointments = appointments.map((apt) => {
    const waitInfo = estimateWait(doctorId, apt.tokenNumber, store);
    return {
      ...apt,
      waitEstimate: waitInfo
    };
  });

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

export async function getQueueStatus(doctorId, date = getTodayDateString()) {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest(`/queue/${doctorId}/status?date=${date}`);
      return res;
    } catch (err) {
      console.warn('[queueApi] Real API getQueueStatus failed, falling back to mock store:', err.message);
    }
  }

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
      currentServingToken: activeInRoom?.tokenNumber || activeCalled?.tokenNumber || null,
      activeState: activeInRoom ? 'IN_PROGRESS' : activeCalled ? 'CALLED' : 'IDLE',
      waitingCount,
      totalTokensToday: totalToday
    }
  };
}

export async function callNext(doctorId, date = getTodayDateString(), actorId = 'system') {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest(`/queue/${doctorId}/next`, {
        method: 'POST',
        body: { date }
      });
      return res;
    } catch (err) {
      if (err.status === 400 || err.status === 404 || err.status === 409) throw err;
      console.warn('[queueApi] Real API callNext failed, falling back to mock store:', err.message);
    }
  }

  await new Promise((r) => setTimeout(r, 150));
  const store = getStoredState();

  const nextApt = getNextEligibleAppointment(doctorId, date, store);
  if (!nextApt) {
    const error = new Error('No checked-in patients currently waiting in line.');
    error.code = 'NO_PATIENTS_WAITING';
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
    queue.currentToken = nextApt.tokenNumber;
  }

  const event = {
    id: `qe-${Date.now()}`,
    appointmentId: nextApt.id,
    doctorId,
    eventType: 'CALL_NEXT',
    previousStatus: prevStatus,
    newStatus: 'CALLED',
    actorId,
    timestamp: new Date().toISOString()
  };
  store.queueEvents.push(event);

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

export async function skipPatient(appointmentId, actorId = 'system') {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest(`/queue/appointment/skip`, {
        method: 'POST',
        body: { appointmentId }
      });
      return res;
    } catch {
      // Fallback
    }
  }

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

export async function recallPatient(appointmentId, actorId = 'system') {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest(`/queue/appointment/recall`, {
        method: 'POST',
        body: { appointmentId }
      });
      return res;
    } catch {
      // Fallback
    }
  }

  await new Promise((r) => setTimeout(r, 100));
  const store = getStoredState();

  const apt = store.appointments.find((a) => a.id === appointmentId);
  if (!apt) throw new Error('Appointment not found');

  if (!isValidTransition(apt.status, 'CALLED')) {
    const error = new Error(`Cannot recall appointment from status ${apt.status}.`);
    error.code = 'INVALID_TRANSITION';
    throw error;
  }

  const prevStatus = apt.status;
  apt.status = 'CALLED';
  apt.calledTime = new Date().toISOString();

  store.queueEvents.push({
    id: `qe-${Date.now()}`,
    appointmentId,
    doctorId: apt.doctorId,
    eventType: 'RECALL_PATIENT',
    previousStatus: prevStatus,
    newStatus: 'CALLED',
    actorId,
    timestamp: new Date().toISOString()
  });

  saveStoredState(store);
  realtime.publishDoctor(apt.doctorId, 'QUEUE_UPDATED', { doctorId: apt.doctorId, currentToken: apt.tokenNumber });

  return { success: true, data: apt };
}

export async function startConsultation(appointmentId, actorId = 'system') {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest(`/queue/appointment/start`, {
        method: 'POST',
        body: { appointmentId }
      });
      return res;
    } catch {
      // Fallback
    }
  }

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

export async function completeConsultation(appointmentId, notes = '', actorId = 'system') {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest(`/queue/appointment/complete`, {
        method: 'POST',
        body: { appointmentId, notes }
      });
      return res;
    } catch {
      // Fallback
    }
  }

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

export async function pauseQueue(doctorId, date = getTodayDateString(), reason = 'On emergency round', actorId = 'system') {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest(`/queue/${doctorId}/pause`, {
        method: 'POST',
        body: { date, reason }
      });
      return res;
    } catch {
      // Fallback
    }
  }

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

export async function resumeQueue(doctorId, date = getTodayDateString(), actorId = 'system') {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest(`/queue/${doctorId}/resume`, {
        method: 'POST',
        body: { date }
      });
      return res;
    } catch {
      // Fallback
    }
  }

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
