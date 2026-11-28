// frontend/src/services/api/receptionApi.js
import { getStoredState, saveStoredState } from '../mockStore/initialStore';
import { getTodayDateString } from '../../utils/formatTime';
import { assignNextToken, isValidTransition, estimateWait } from '../queueEngine';
import realtime from '../realtime';
import { apiRequest, isBackendOnline } from './httpClient';

export async function registerWalkIn({
  name,
  phone,
  doctorId,
  priority = false,
  notes = '',
  actorId = 'receptionist'
}) {
  if (await isBackendOnline()) {
    try {
      const today = getTodayDateString();
      const res = await apiRequest('/reception/walk-in', {
        method: 'POST',
        body: {
          name,
          phone,
          doctorId,
          date: today,
          priority,
          autoCheckIn: true
        }
      });
      return res;
    } catch (err) {
      console.warn('[receptionApi] Real API failed, falling back to mock store:', err.message);
    }
  }

  // Fallback to mock store
  await new Promise((r) => setTimeout(r, 150));
  const store = getStoredState();
  const today = getTodayDateString();

  const doctor = store.doctors.find((d) => d.id === doctorId);
  if (!doctor) throw new Error('Selected doctor not found');

  let existingUser = store.users.find((u) => u.phone === phone);
  let patientId = existingUser ? existingUser.id : `u-walkin-${Date.now()}`;

  if (!existingUser) {
    existingUser = {
      id: patientId,
      name: name.trim(),
      phone: phone.trim(),
      email: `${phone.replace(/\D/g, '')}@walkin.hospital.local`,
      role: 'patient',
      status: 'active',
      createdAt: new Date().toISOString()
    };
    store.users.push(existingUser);
  }

  const tokenNumber = assignNextToken(doctorId, today, patientId, store);
  const nowStr = new Date().toISOString();

  const appointment = {
    id: `apt-walkin-${Date.now()}`,
    patientId,
    patientName: name.trim(),
    patientPhone: phone.trim(),
    doctorId,
    hospitalId: doctor.hospitalId,
    departmentId: doctor.departmentId,
    date: today,
    tokenNumber,
    priority: Boolean(priority),
    status: 'CHECKED_IN',
    type: 'WALK_IN',
    slotTime: 'Walk-in',
    bookingTime: nowStr,
    checkInTime: nowStr,
    calledTime: null,
    inProgressTime: null,
    completedTime: null,
    notes
  };

  store.appointments.push(appointment);

  let queue = store.queues.find((q) => q.doctorId === doctorId && q.date === today);
  if (!queue) {
    queue = { doctorId, date: today, currentToken: 0, lastToken: tokenNumber, status: 'active' };
    store.queues.push(queue);
  } else {
    queue.lastToken = tokenNumber;
  }

  store.queueEvents.push({
    id: `qe-${Date.now()}`,
    appointmentId: appointment.id,
    doctorId,
    eventType: 'WALK_IN_REGISTRATION',
    previousStatus: null,
    newStatus: 'CHECKED_IN',
    actorId,
    timestamp: nowStr
  });

  saveStoredState(store);
  realtime.publishDoctor(doctorId, 'QUEUE_UPDATED', { doctorId });

  return { success: true, data: appointment };
}

export async function checkInPatient(appointmentId, actorId = 'receptionist') {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest('/reception/check-in', {
        method: 'POST',
        body: { appointmentId }
      });
      return res;
    } catch (err) {
      console.warn('[receptionApi] Real API failed, falling back to mock store:', err.message);
    }
  }

  await new Promise((r) => setTimeout(r, 120));
  const store = getStoredState();

  const apt = store.appointments.find((a) => a.id === appointmentId);
  if (!apt) {
    const err = new Error('Appointment not found');
    err.code = 'NOT_FOUND';
    throw err;
  }

  if (apt.status === 'CHECKED_IN') {
    return { success: true, data: apt, message: 'Already checked in' };
  }

  if (!isValidTransition(apt.status, 'CHECKED_IN')) {
    const error = new Error(`Cannot check in appointment currently in status ${apt.status}`);
    error.code = 'INVALID_TRANSITION';
    throw error;
  }

  const prevStatus = apt.status;
  apt.status = 'CHECKED_IN';
  apt.checkInTime = new Date().toISOString();

  store.queueEvents.push({
    id: `qe-${Date.now()}`,
    appointmentId,
    doctorId: apt.doctorId,
    eventType: 'CHECK_IN',
    previousStatus: prevStatus,
    newStatus: 'CHECKED_IN',
    actorId,
    timestamp: new Date().toISOString()
  });

  store.notifications.push({
    id: `notif-${Date.now()}`,
    userId: apt.patientId,
    appointmentId: apt.id,
    title: 'Checked In Successfully',
    message: `You are checked in for Token #${apt.tokenNumber}. Please wait in the waiting lobby.`,
    type: 'CHECKED_IN',
    isRead: false,
    createdAt: new Date().toISOString()
  });

  saveStoredState(store);
  realtime.publishDoctor(apt.doctorId, 'QUEUE_UPDATED', { doctorId: apt.doctorId });

  return { success: true, data: apt };
}

export async function searchPatients(query = '') {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest(`/reception/search-patients?q=${encodeURIComponent(query)}`);
      return res;
    } catch {
      // Fallback
    }
  }

  const store = getStoredState();
  const q = query.trim().toLowerCase();
  if (!q) return { success: true, data: [] };

  const matches = (store.appointments || []).filter((a) => {
    const matchName = (a.patientName || '').toLowerCase().includes(q);
    const matchPhone = (a.patientPhone || '').includes(q);
    const matchToken = String(a.tokenNumber) === q || `t-${a.tokenNumber}` === q;
    const matchId = a.id.toLowerCase().includes(q);
    return matchName || matchPhone || matchToken || matchId;
  });

  return { success: true, data: matches };
}

export async function getAllActiveQueues(date = getTodayDateString()) {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest(`/reception/queues?date=${date}`);
      return res;
    } catch {
      // Fallback
    }
  }

  const store = getStoredState();

  const results = store.doctors.map((doctor) => {
    const dept = store.departments.find((d) => d.id === doctor.departmentId);
    const queue = store.queues.find((q) => q.doctorId === doctor.id && q.date === date) || {
      currentToken: 0,
      lastToken: 0,
      status: 'active'
    };

    const docApts = (store.appointments || []).filter(
      (a) => a.doctorId === doctor.id && a.date === date
    );

    const activeCalled = docApts.find((a) => a.status === 'CALLED');
    const activeInRoom = docApts.find((a) => a.status === 'IN_PROGRESS');
    const waitingList = docApts.filter((a) => ['WAITING', 'CHECKED_IN'].includes(a.status));

    return {
      doctor,
      department: dept,
      queue,
      activeCalled,
      activeInRoom,
      waitingCount: waitingList.length,
      totalTokens: docApts.length,
      completedCount: docApts.filter((a) => a.status === 'COMPLETED').length
    };
  });

  return { success: true, data: results };
}
