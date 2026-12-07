// frontend/src/services/api/receptionApi.js
import { getTodayDateString } from '../../utils/formatTime';
import { USE_MOCK, apiRequest } from './httpClient';
import { normalizeDoctor } from './doctorApi';
import { normalizeAppointment } from './appointmentApi';

function normalizeMultiQueueItem(item) {
  const doctor = normalizeDoctor(item.doctor);
  const queue = item.queue
    ? {
        ...item.queue,
        status: (item.queue.status || 'active').toLowerCase()
      }
    : { status: 'active', currentToken: item.currentToken || 0, lastToken: 0 };

  const waitingTokens = (item.waitingTokens || []).map(normalizeAppointment);
  const activeCalled =
    item.activeCalled || waitingTokens.find((t) => t.status === 'CALLED') || null;
  const activeInRoom = item.activeInRoom || null;
  const counters = item.counters || {};

  const waitingCount =
    typeof counters.waiting === 'number' || typeof counters.checkedIn === 'number'
      ? (counters.waiting || 0) + (counters.checkedIn || 0)
      : waitingTokens.filter((t) => ['WAITING', 'CHECKED_IN'].includes(t.status)).length;

  return {
    doctor,
    department: item.department || doctor?.department || null,
    queue,
    currentToken: item.currentToken ?? queue.currentToken ?? 0,
    counters,
    waitingTokens,
    activeCalled,
    activeInRoom,
    waitingCount,
    totalTokens: item.totalTokens ?? counters.total ?? 0,
    completedCount: item.completedCount ?? counters.completed ?? 0
  };
}

export async function registerWalkIn({
  name,
  phone,
  doctorId,
  priority = false,
  notes = '',
  date = getTodayDateString(),
  actorId = 'receptionist'
}) {
  if (USE_MOCK) {
    const { getStoredState, saveStoredState } = await import('../mockStore/initialStore');
    const { assignNextToken } = await import('../queueEngine');
    const { default: realtime } = await import('../realtime');

    await new Promise((r) => setTimeout(r, 150));
    const store = getStoredState();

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

    const tokenNumber = assignNextToken(doctorId, date, patientId, store);
    const nowStr = new Date().toISOString();

    const appointment = {
      id: `apt-walkin-${Date.now()}`,
      patientId,
      patientName: name.trim(),
      patientPhone: phone.trim(),
      doctorId,
      hospitalId: doctor.hospitalId,
      departmentId: doctor.departmentId,
      date,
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
      eventType: 'WALK_IN_REGISTRATION',
      previousStatus: null,
      newStatus: 'CHECKED_IN',
      actorId,
      timestamp: nowStr
    });

    saveStoredState(store);
    realtime.publishDoctor(doctorId, 'QUEUE_UPDATED', { doctorId });

    return {
      success: true,
      data: {
        ...appointment,
        doctor,
        department: store.departments.find((d) => d.id === doctor.departmentId) || null
      }
    };
  }

  const res = await apiRequest('/reception/walk-in', {
    method: 'POST',
    body: {
      name,
      phone,
      doctorId,
      date,
      priority: Boolean(priority),
      autoCheckIn: true
    }
  });
  return { ...res, data: normalizeAppointment(res.data) };
}

export async function checkInPatient(appointmentId, actorId = 'receptionist') {
  if (USE_MOCK) {
    const { getStoredState, saveStoredState } = await import('../mockStore/initialStore');
    const { isValidTransition } = await import('../queueEngine');
    const { default: realtime } = await import('../realtime');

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

  const res = await apiRequest('/reception/check-in', {
    method: 'POST',
    body: { appointmentId }
  });
  return { ...res, data: normalizeAppointment(res.data) };
}

export async function setAppointmentPriority(appointmentId, priority) {
  if (USE_MOCK) {
    const { getStoredState, saveStoredState } = await import('../mockStore/initialStore');
    const store = getStoredState();
    const apt = store.appointments.find((a) => a.id === appointmentId);
    if (!apt) throw new Error('Appointment not found');
    apt.priority = Boolean(priority);
    saveStoredState(store);
    return { success: true, data: apt };
  }

  return apiRequest(`/reception/appointments/${appointmentId}/priority`, {
    method: 'PUT',
    body: { priority: Boolean(priority) }
  });
}

export async function searchPatients(query = '') {
  const q = (query || '').trim();
  if (USE_MOCK) {
    const { getStoredState } = await import('../mockStore/initialStore');
    const store = getStoredState();
    if (!q) return { success: true, data: [] };
    const lower = q.toLowerCase();
    const matches = (store.users || []).filter(
      (u) =>
        u.role === 'patient' &&
        ((u.name || '').toLowerCase().includes(lower) || (u.phone || '').includes(q))
    );
    return { success: true, data: matches };
  }

  if (q.length < 2) return { success: true, data: [] };
  return apiRequest(`/reception/search-patients?q=${encodeURIComponent(q)}`);
}

/**
 * Searches today's waiting/checked-in appointments across active doctor queues
 * by token number, patient name, phone, or appointment ID for check-in desk.
 */
export async function searchCheckInAppointments(query = '', date = getTodayDateString()) {
  const q = (query || '').trim().toLowerCase();
  if (!q) return { success: true, data: [] };

  const queuesRes = await getAllActiveQueues(date);
  const items = queuesRes.data || [];

  const matches = [];
  for (const item of items) {
    const tokens = item.waitingTokens || [];
    for (const apt of tokens) {
      const matchName = (apt.patientName || '').toLowerCase().includes(q);
      const matchPhone = (apt.patientPhone || '').toLowerCase().includes(q);
      const matchToken = String(apt.tokenNumber) === q || `#${apt.tokenNumber}` === q;
      const matchId = (apt.id || '').toLowerCase().includes(q);
      if (matchName || matchPhone || matchToken || matchId) {
        matches.push({
          ...apt,
          doctor: item.doctor,
          doctorName: item.doctor?.name || 'Doctor',
          roomNumber: item.doctor?.roomNumber || ''
        });
      }
    }
  }

  return { success: true, data: matches };
}

export async function getAllActiveQueues(date = getTodayDateString()) {
  if (USE_MOCK) {
    const { getStoredState } = await import('../mockStore/initialStore');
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
        waitingTokens: docApts.filter((a) => ['WAITING', 'CHECKED_IN', 'CALLED'].includes(a.status)),
        waitingCount: waitingList.length,
        totalTokens: docApts.length,
        completedCount: docApts.filter((a) => a.status === 'COMPLETED').length
      };
    });

    return { success: true, data: results };
  }

  const res = await apiRequest(`/reception/queues?date=${encodeURIComponent(date)}`);
  return {
    ...res,
    data: (res.data || []).map(normalizeMultiQueueItem)
  };
}
