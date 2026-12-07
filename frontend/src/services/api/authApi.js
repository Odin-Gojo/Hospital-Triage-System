// frontend/src/services/api/authApi.js
import { USE_MOCK, apiRequest } from './httpClient';

export async function login({ email, password, role }) {
  if (USE_MOCK) {
    const { getStoredState } = await import('../mockStore/initialStore');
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

  const res = await apiRequest('/auth/login', {
    method: 'POST',
    body: { email, password }
  });
  const sessionUser = {
    ...res.data.user,
    token: res.data.token
  };
  localStorage.setItem('smart_hospital_auth', JSON.stringify(sessionUser));
  return { success: true, data: sessionUser };
}

export async function register({ name, email, phone, password }) {
  if (USE_MOCK) {
    const { getStoredState, saveStoredState } = await import('../mockStore/initialStore');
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
}

export async function getCurrentUser() {
  const raw = localStorage.getItem('smart_hospital_auth');
  if (!raw) return null;

  let stored;
  try {
    stored = JSON.parse(raw);
  } catch {
    localStorage.removeItem('smart_hospital_auth');
    return null;
  }

  if (!stored?.token) {
    localStorage.removeItem('smart_hospital_auth');
    return null;
  }

  if (USE_MOCK) {
    return stored;
  }

  // Real mode: ignore any leftover mock/demo tokens
  if (stored.token.startsWith('mock-') || stored.token.startsWith('demo-')) {
    localStorage.removeItem('smart_hospital_auth');
    return null;
  }

  try {
    const res = await apiRequest('/auth/me');
    const refreshed = { ...res.data, token: stored.token };
    localStorage.setItem('smart_hospital_auth', JSON.stringify(refreshed));
    return refreshed;
  } catch {
    localStorage.removeItem('smart_hospital_auth');
    return null;
  }
}

export async function logout() {
  if (!USE_MOCK) {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // Stateless logout — clear local session regardless
    }
  }
  localStorage.removeItem('smart_hospital_auth');
  return { success: true };
}
