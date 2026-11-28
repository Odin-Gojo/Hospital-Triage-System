// frontend/src/services/api/authApi.js
import { getStoredState, saveStoredState } from '../mockStore/initialStore';
import { apiRequest, isBackendOnline } from './httpClient';

export async function login({ email, password, role }) {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest('/auth/login', {
        method: 'POST',
        body: { email, password, role }
      });
      const sessionUser = {
        ...res.data.user,
        token: res.data.token
      };
      localStorage.setItem('smart_hospital_auth', JSON.stringify(sessionUser));
      return { success: true, data: sessionUser };
    } catch (err) {
      // If server returned a business error (401 invalid credentials), re-throw
      if (err.status === 401 || err.code === 'INVALID_CREDENTIALS') {
        throw err;
      }
      console.warn('[authApi] Real API failed, falling back to mock store:', err.message);
    }
  }

  // Fallback to mock store for offline demonstration
  await new Promise((resolve) => setTimeout(resolve, 200));
  const store = getStoredState();
  const normalizedEmail = (email || '').trim().toLowerCase();

  let user = store.users.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (!user && role) {
    user = store.users.find((u) => u.role === role);
  }

  if (!user) {
    const error = new Error('Invalid credentials. Check your email or use a quick demo role.');
    error.code = 'INVALID_CREDENTIALS';
    throw error;
  }

  const token = `mock-jwt-token-${user.id}-${Date.now()}`;
  const sessionUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    linkedDoctorId: user.linkedDoctorId || null,
    token
  };

  localStorage.setItem('smart_hospital_auth', JSON.stringify(sessionUser));
  return { success: true, data: sessionUser };
}

export async function register({ name, email, phone, password }) {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest('/auth/register', {
        method: 'POST',
        body: { name, email, phone, password }
      });
      const sessionUser = {
        ...res.data.user,
        token: res.data.token
      };
      localStorage.setItem('smart_hospital_auth', JSON.stringify(sessionUser));
      return { success: true, data: sessionUser };
    } catch (err) {
      if (err.status === 409 || err.code === 'EMAIL_EXISTS' || err.status === 400) {
        throw err;
      }
      console.warn('[authApi] Real API registration failed, falling back to mock store:', err.message);
    }
  }

  // Fallback to mock store
  await new Promise((resolve) => setTimeout(resolve, 250));
  const store = getStoredState();
  const normalizedEmail = (email || '').trim().toLowerCase();

  if (store.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    const error = new Error('An account with this email address already exists.');
    error.code = 'EMAIL_EXISTS';
    throw error;
  }

  const newUser = {
    id: `u-pat-${Date.now()}`,
    name: name.trim(),
    email: normalizedEmail,
    phone: phone.trim(),
    role: 'patient',
    status: 'active',
    createdAt: new Date().toISOString()
  };

  store.users.push(newUser);
  saveStoredState(store);

  const token = `mock-jwt-token-${newUser.id}-${Date.now()}`;
  const sessionUser = { ...newUser, token };
  localStorage.setItem('smart_hospital_auth', JSON.stringify(sessionUser));

  return { success: true, data: sessionUser };
}

export async function getCurrentUser() {
  try {
    const raw = localStorage.getItem('smart_hospital_auth');
    if (raw) return JSON.parse(raw);
  } catch (err) {
    console.error('Failed to get current user from storage', err);
  }
  return null;
}

export async function logout() {
  if (await isBackendOnline()) {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // Ignored
    }
  }
  localStorage.removeItem('smart_hospital_auth');
  return { success: true };
}
