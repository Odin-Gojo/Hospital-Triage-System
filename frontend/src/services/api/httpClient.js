// frontend/src/services/api/httpClient.js
import { getFriendlyErrorMessage } from '../../utils/errorMessages';

export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

let serverReachable = true;
const reachabilityListeners = new Set();
const authExpiredListeners = new Set();

function notifyReachability(reachable) {
  if (serverReachable !== reachable) {
    serverReachable = reachable;
    reachabilityListeners.forEach((cb) => {
      try {
        cb(reachable);
      } catch {
        // Ignore listener errors
      }
    });
  }
}

export function getServerReachable() {
  return serverReachable;
}

export function subscribeServerStatus(callback) {
  reachabilityListeners.add(callback);
  callback(serverReachable);
  return () => reachabilityListeners.delete(callback);
}

export function subscribeAuthExpired(callback) {
  authExpiredListeners.add(callback);
  return () => authExpiredListeners.delete(callback);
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
    // Ignore storage read error
  }
  return {};
}

export async function pingServerHealth() {
  if (USE_MOCK) return true;
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${API_BASE_URL}/health`, { signal: controller.signal });
    clearTimeout(timeoutId);
    const ok = res.ok;
    notifyReachability(ok);
    return ok;
  } catch {
    notifyReachability(false);
    return false;
  }
}

function handleUnauthorized(code, endpoint) {
  const isAuthEndpoint =
    endpoint.startsWith('/auth/login') || endpoint.startsWith('/auth/register');
  if (isAuthEndpoint) return;

  localStorage.removeItem('smart_hospital_auth');
  const reason = code === 'SESSION_EXPIRED' ? 'SESSION_EXPIRED' : 'UNAUTHORIZED';
  authExpiredListeners.forEach((cb) => {
    try {
      cb(reason);
    } catch {
      // Ignore
    }
  });
}

export async function apiRequest(
  endpoint,
  { method = 'GET', body = null, headers = {}, retries = 0 } = {}
) {
  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${API_BASE_URL}${normalizedEndpoint}`;

  const requestHeaders = {
    'Content-Type': 'application/json',
    ...getAuthHeader(),
    ...headers
  };

  const options = {
    method,
    headers: requestHeaders
  };

  if (body !== null && body !== undefined) {
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(url, options);
  } catch {
    notifyReachability(false);
    if (retries > 0) {
      await new Promise((r) => setTimeout(r, 1500));
      return apiRequest(endpoint, { method, body, headers, retries: retries - 1 });
    }
    const networkErr = new Error(getFriendlyErrorMessage({ code: 'NETWORK_ERROR' }));
    networkErr.code = 'NETWORK_ERROR';
    networkErr.status = 0;
    throw networkErr;
  }

  notifyReachability(response.status !== 503);

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    const code = data?.error?.code || (response.status === 503 ? 'DATABASE_UNAVAILABLE' : 'API_ERROR');

    if (response.status === 401) {
      handleUnauthorized(code, normalizedEndpoint);
    }

    const rawMessage = data?.error?.message || `Request failed with status ${response.status}`;
    const errObj = {
      code,
      status: response.status,
      message: rawMessage
    };
    const error = new Error(getFriendlyErrorMessage(errObj, rawMessage));
    error.code = code;
    error.status = response.status;
    throw error;
  }

  return data;
}
