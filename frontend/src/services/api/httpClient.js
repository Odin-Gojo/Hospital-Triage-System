// frontend/src/services/api/httpClient.js

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

let backendAvailable = null;
let lastCheckTime = 0;

export async function isBackendOnline() {
  const now = Date.now();
  if (backendAvailable !== null && now - lastCheckTime < 15000) {
    return backendAvailable;
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1200);

    const res = await fetch(`${API_BASE_URL}/health`, {
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    backendAvailable = res.ok;
    lastCheckTime = now;
    return backendAvailable;
  } catch {
    backendAvailable = false;
    lastCheckTime = now;
    return false;
  }
}

export function getAuthHeader() {
  try {
    const raw = localStorage.getItem('smart_hospital_auth');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.token) {
        return { Authorization: `Bearer ${parsed.token}` };
      }
    }
  } catch {
    // Ignore error
  }
  return {};
}

export async function apiRequest(endpoint, { method = 'GET', body = null, headers = {} } = {}) {
  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const requestHeaders = {
    'Content-Type': 'application/json',
    ...getAuthHeader(),
    ...headers
  };

  const options = {
    method,
    headers: requestHeaders
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    const error = new Error(data?.error?.message || `API request failed with status ${response.status}`);
    error.code = data?.error?.code || 'API_ERROR';
    error.status = response.status;
    throw error;
  }

  return data;
}
