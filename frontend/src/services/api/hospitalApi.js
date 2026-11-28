// frontend/src/services/api/hospitalApi.js
import { getStoredState, saveStoredState } from '../mockStore/initialStore';
import { apiRequest, isBackendOnline } from './httpClient';

export async function getHospitals() {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest('/hospitals');
      return res;
    } catch (err) {
      console.warn('[hospitalApi] Real API failed, falling back to mock store:', err.message);
    }
  }

  await new Promise((r) => setTimeout(r, 80));
  const store = getStoredState();
  return { success: true, data: store.hospitals || [] };
}

export async function createHospital(data) {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest('/hospitals', {
        method: 'POST',
        body: data
      });
      return res;
    } catch (err) {
      console.warn('[hospitalApi] Real API failed, falling back to mock store:', err.message);
    }
  }

  const store = getStoredState();
  const newHosp = {
    id: `hosp-${Date.now()}`,
    status: 'active',
    rating: 4.8,
    image: 'https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&w=600&q=80',
    ...data
  };
  store.hospitals.push(newHosp);
  saveStoredState(store);
  return { success: true, data: newHosp };
}

export async function updateHospital(id, updates) {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest(`/hospitals/${id}`, {
        method: 'PUT',
        body: updates
      });
      return res;
    } catch (err) {
      console.warn('[hospitalApi] Real API failed, falling back to mock store:', err.message);
    }
  }

  const store = getStoredState();
  const hosp = store.hospitals.find((h) => h.id === id);
  if (!hosp) throw new Error('Hospital not found');
  Object.assign(hosp, updates);
  saveStoredState(store);
  return { success: true, data: hosp };
}

export async function getDepartments(hospitalId = null) {
  if (await isBackendOnline()) {
    try {
      const qs = hospitalId ? `?hospitalId=${hospitalId}` : '';
      const res = await apiRequest(`/departments${qs}`);
      return res;
    } catch (err) {
      console.warn('[hospitalApi] Real API failed, falling back to mock store:', err.message);
    }
  }

  await new Promise((r) => setTimeout(r, 80));
  const store = getStoredState();
  let list = store.departments || [];
  if (hospitalId) {
    list = list.filter((d) => d.hospitalId === hospitalId);
  }
  return { success: true, data: list };
}

export async function createDepartment(data) {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest('/departments', {
        method: 'POST',
        body: data
      });
      return res;
    } catch (err) {
      console.warn('[hospitalApi] Real API failed, falling back to mock store:', err.message);
    }
  }

  const store = getStoredState();
  const newDept = {
    id: `dept-${Date.now()}`,
    status: 'active',
    icon: 'Stethoscope',
    color: 'teal',
    ...data
  };
  store.departments.push(newDept);
  saveStoredState(store);
  return { success: true, data: newDept };
}

export async function updateDepartment(id, updates) {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest(`/departments/${id}`, {
        method: 'PUT',
        body: updates
      });
      return res;
    } catch (err) {
      console.warn('[hospitalApi] Real API failed, falling back to mock store:', err.message);
    }
  }

  const store = getStoredState();
  const dept = store.departments.find((d) => d.id === id);
  if (!dept) throw new Error('Department not found');
  Object.assign(dept, updates);
  saveStoredState(store);
  return { success: true, data: dept };
}
