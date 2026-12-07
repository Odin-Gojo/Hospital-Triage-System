// frontend/src/services/api/doctorApi.js
import { USE_MOCK, apiRequest } from './httpClient';

function getEntityId(value) {
  if (!value) return null;
  if (typeof value === 'string') return value;
  return value.id || value._id?.toString() || null;
}

export function normalizeDoctor(doc) {
  if (!doc) return null;
  const department = typeof doc.departmentId === 'object' ? doc.departmentId : doc.department;
  const hospital = typeof doc.hospitalId === 'object' ? doc.hospitalId : doc.hospital;

  return {
    ...doc,
    id: getEntityId(doc) || doc.id,
    departmentId: getEntityId(doc.departmentId),
    hospitalId: getEntityId(doc.hospitalId),
    department: department
      ? {
          ...department,
          id: getEntityId(department)
        }
      : null,
    hospital: hospital
      ? {
          ...hospital,
          id: getEntityId(hospital)
        }
      : null,
    avatar: doc.avatar || doc.image || '',
    avgConsultMinutes: doc.avgConsultMinutes || doc.avgConsultationTime || 12
  };
}

function normalizeScheduleList(schedules) {
  if (!Array.isArray(schedules) || schedules.length === 0) {
    return null;
  }
  const available = schedules.filter((s) => s.isAvailable !== false);
  const days = available.map((s) => s.dayOfWeek);
  const first = available[0] || schedules[0];
  return {
    days,
    slotIntervalMinutes: first.slotIntervalMinutes || first.slotDurationMinutes || 15,
    maxTokensPerDay: first.maxTokensPerDay || first.maxTokens || 40,
    schedules
  };
}

export async function getDoctors({ departmentId, hospitalId, search } = {}) {
  if (USE_MOCK) {
    const { getStoredState } = await import('../mockStore/initialStore');
    await new Promise((r) => setTimeout(r, 100));
    const store = getStoredState();

    let list = store.doctors.map((doc) => {
      const dept = store.departments.find((d) => d.id === doc.departmentId);
      const hosp = store.hospitals.find((h) => h.id === doc.hospitalId);
      const schedule = store.schedules.find((s) => s.doctorId === doc.id);
      return {
        ...doc,
        department: dept || null,
        hospital: hosp || null,
        schedule: schedule || null
      };
    });

    if (departmentId) list = list.filter((d) => d.departmentId === departmentId);
    if (hospitalId) list = list.filter((d) => d.hospitalId === hospitalId);
    if (search) {
      const s = search.toLowerCase();
      list = list.filter(
        (d) =>
          d.name.toLowerCase().includes(s) ||
          (d.department && d.department.name.toLowerCase().includes(s)) ||
          d.qualification.toLowerCase().includes(s)
      );
    }

    return { success: true, data: list };
  }

  const params = new URLSearchParams();
  if (departmentId) params.append('departmentId', departmentId);
  if (hospitalId) params.append('hospitalId', hospitalId);
  if (search) params.append('search', search);

  const qs = params.toString() ? `?${params.toString()}` : '';
  const res = await apiRequest(`/doctors${qs}`);
  return { ...res, data: (res.data || []).map(normalizeDoctor).filter(Boolean) };
}

export async function getDoctorById(id) {
  if (USE_MOCK) {
    const { getStoredState } = await import('../mockStore/initialStore');
    await new Promise((r) => setTimeout(r, 100));
    const store = getStoredState();

    const doc = store.doctors.find((d) => d.id === id);
    if (!doc) {
      const err = new Error('Doctor not found');
      err.code = 'NOT_FOUND';
      throw err;
    }

    const dept = store.departments.find((d) => d.id === doc.departmentId);
    const hosp = store.hospitals.find((h) => h.id === doc.hospitalId);
    const schedule = store.schedules.find((s) => s.doctorId === doc.id);

    return {
      success: true,
      data: {
        ...doc,
        department: dept || null,
        hospital: hosp || null,
        schedule: schedule || null
      }
    };
  }

  const res = await apiRequest(`/doctors/${id}`);
  return { ...res, data: normalizeDoctor(res.data) };
}

export async function getDoctorSchedule(doctorId) {
  if (USE_MOCK) {
    const { getStoredState } = await import('../mockStore/initialStore');
    const store = getStoredState();
    const schedule = store.schedules.find((s) => s.doctorId === doctorId);
    return { success: true, data: schedule || null };
  }

  const res = await apiRequest(`/doctors/${doctorId}/schedule`);
  const normalized = Array.isArray(res.data) ? normalizeScheduleList(res.data) : res.data;
  return { ...res, data: normalized };
}

export async function updateDoctorSchedule(doctorId, scheduleData) {
  if (USE_MOCK) {
    const { getStoredState, saveStoredState } = await import('../mockStore/initialStore');
    const store = getStoredState();
    let schedule = store.schedules.find((s) => s.doctorId === doctorId);
    if (!schedule) {
      schedule = { id: `sch-${Date.now()}`, doctorId, ...scheduleData };
      store.schedules.push(schedule);
    } else {
      Object.assign(schedule, scheduleData);
    }

    saveStoredState(store);
    return { success: true, data: schedule };
  }

  // Convert UI { days, slotIntervalMinutes, maxTokensPerDay } to backend schedules array
  const schedulesPayload = Array.isArray(scheduleData)
    ? scheduleData
    : (scheduleData.days || []).map((day) => ({
        dayOfWeek: day,
        startTime: '09:00 AM',
        endTime: '01:00 PM',
        slotIntervalMinutes: Number(scheduleData.slotIntervalMinutes || 15),
        maxTokensPerDay: Number(scheduleData.maxTokensPerDay || 40),
        isAvailable: true
      }));

  const res = await apiRequest(`/doctors/${doctorId}/schedule`, {
    method: 'PUT',
    body: { schedules: schedulesPayload }
  });
  return { ...res, data: normalizeScheduleList(res.data) };
}

export async function createDoctor(doctorData) {
  if (USE_MOCK) {
    const { getStoredState, saveStoredState } = await import('../mockStore/initialStore');
    const store = getStoredState();
    const newDoc = {
      id: `doc-${Date.now()}`,
      status: 'active',
      rating: 5.0,
      reviewsCount: 0,
      avatar: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=400&q=80',
      ...doctorData
    };

    store.doctors.push(newDoc);
    saveStoredState(store);
    return { success: true, data: newDoc };
  }

  return apiRequest('/doctors', {
    method: 'POST',
    body: doctorData
  });
}

export async function updateDoctor(id, updates) {
  if (USE_MOCK) {
    const { getStoredState, saveStoredState } = await import('../mockStore/initialStore');
    const store = getStoredState();
    const doc = store.doctors.find((d) => d.id === id);
    if (!doc) throw new Error('Doctor not found');

    Object.assign(doc, updates);
    saveStoredState(store);
    return { success: true, data: doc };
  }

  return apiRequest(`/doctors/${id}`, {
    method: 'PUT',
    body: updates
  });
}

export async function deleteDoctor(id) {
  if (USE_MOCK) {
    const { getStoredState, saveStoredState } = await import('../mockStore/initialStore');
    const store = getStoredState();
    store.doctors = store.doctors.filter((d) => d.id !== id);
    saveStoredState(store);
    return { success: true };
  }

  return apiRequest(`/doctors/${id}`, {
    method: 'PUT',
    body: { status: 'inactive' }
  });
}
