// frontend/src/services/api/doctorApi.js
import { getStoredState, saveStoredState } from '../mockStore/initialStore';
import { apiRequest, isBackendOnline } from './httpClient';

function getEntityId(value) {
  if (!value) return null;
  if (typeof value === 'string') return value;
  return value.id || value._id?.toString() || null;
}

function normalizeDoctor(doc) {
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

export async function getDoctors({ departmentId, hospitalId, search } = {}) {
  if (await isBackendOnline()) {
    try {
      const params = new URLSearchParams();
      if (departmentId) params.append('departmentId', departmentId);
      if (hospitalId) params.append('hospitalId', hospitalId);
      if (search) params.append('search', search);

      const qs = params.toString() ? `?${params.toString()}` : '';
      const res = await apiRequest(`/doctors${qs}`);
      return { ...res, data: (res.data || []).map(normalizeDoctor).filter(Boolean) };
    } catch (err) {
      console.warn('[doctorApi] Real API failed, falling back to mock store:', err.message);
    }
  }

  // Mock store fallback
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

  if (departmentId) {
    list = list.filter((d) => d.departmentId === departmentId);
  }
  if (hospitalId) {
    list = list.filter((d) => d.hospitalId === hospitalId);
  }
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

export async function getDoctorById(id) {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest(`/doctors/${id}`);
      return { ...res, data: normalizeDoctor(res.data) };
    } catch (err) {
      if (err.status === 404 || err.code === 'NOT_FOUND') throw err;
      console.warn('[doctorApi] Real API failed, falling back to mock store:', err.message);
    }
  }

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

export async function getDoctorSchedule(doctorId) {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest(`/doctors/${doctorId}/schedule`);
      return res;
    } catch (err) {
      console.warn('[doctorApi] Real API failed, falling back to mock store:', err.message);
    }
  }

  const store = getStoredState();
  const schedule = store.schedules.find((s) => s.doctorId === doctorId);
  return { success: true, data: schedule || null };
}

export async function updateDoctorSchedule(doctorId, scheduleData) {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest(`/doctors/${doctorId}/schedule`, {
        method: 'PUT',
        body: { schedules: scheduleData }
      });
      return res;
    } catch (err) {
      console.warn('[doctorApi] Real API failed, falling back to mock store:', err.message);
    }
  }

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

export async function createDoctor(doctorData) {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest('/doctors', {
        method: 'POST',
        body: doctorData
      });
      return res;
    } catch (err) {
      console.warn('[doctorApi] Real API failed, falling back to mock store:', err.message);
    }
  }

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

export async function updateDoctor(id, updates) {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest(`/doctors/${id}`, {
        method: 'PUT',
        body: updates
      });
      return res;
    } catch (err) {
      console.warn('[doctorApi] Real API failed, falling back to mock store:', err.message);
    }
  }

  const store = getStoredState();
  const doc = store.doctors.find((d) => d.id === id);
  if (!doc) throw new Error('Doctor not found');

  Object.assign(doc, updates);
  saveStoredState(store);
  return { success: true, data: doc };
}

export async function deleteDoctor(id) {
  const store = getStoredState();
  store.doctors = store.doctors.filter((d) => d.id !== id);
  saveStoredState(store);
  return { success: true };
}
