// frontend/src/context/AuthContext.jsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  login as apiLogin,
  register as apiRegister,
  logout as apiLogout,
  getCurrentUser
} from '../services/api/authApi';
import { USE_MOCK, subscribeAuthExpired } from '../services/api/httpClient';
import realtime from '../services/realtime';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionExpiredMessage, setSessionExpiredMessage] = useState(null);

  useEffect(() => {
    let mounted = true;

    async function initAuth() {
      try {
        const user = await getCurrentUser();
        if (!mounted) return;

        if (user) {
          setCurrentUser(user);
          if (!USE_MOCK && user.token) {
            realtime.connect(user.token);
          }
        } else if (USE_MOCK) {
          const { getStoredState } = await import('../services/mockStore/initialStore');
          const store = getStoredState();
          const defaultUser = store.users.find((u) => u.id === 'u-pat-1') || store.users[0];
          const session = { ...defaultUser, token: `demo-token-${defaultUser.id}` };
          localStorage.setItem('smart_hospital_auth', JSON.stringify(session));
          setCurrentUser(session);
        } else {
          setCurrentUser(null);
        }
      } catch (err) {
        console.error('Auth initialization error:', err);
        if (mounted) setCurrentUser(null);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    initAuth();

    const unsubExpired = subscribeAuthExpired((reason) => {
      setCurrentUser(null);
      realtime.disconnect();
      setSessionExpiredMessage(
        reason === 'SESSION_EXPIRED'
          ? 'Your session has expired. Please sign in again.'
          : 'Authentication required. Please sign in.'
      );
    });

    return () => {
      mounted = false;
      unsubExpired();
    };
  }, []);

  const login = async (credentials) => {
    const res = await apiLogin(credentials);
    setSessionExpiredMessage(null);
    setCurrentUser(res.data);
    if (!USE_MOCK && res.data?.token) {
      realtime.connect(res.data.token);
    }
    return res.data;
  };

  const register = async (userData) => {
    const res = await apiRegister(userData);
    setSessionExpiredMessage(null);
    setCurrentUser(res.data);
    if (!USE_MOCK && res.data?.token) {
      realtime.connect(res.data.token);
    }
    return res.data;
  };

  const logout = async () => {
    await apiLogout();
    realtime.disconnect();
    setSessionExpiredMessage(null);
    setCurrentUser(null);
  };

  // Demo role switcher is ONLY active when VITE_USE_MOCK=true
  const switchRole = USE_MOCK
    ? async (targetRole) => {
        const { getStoredState } = await import('../services/mockStore/initialStore');
        const store = getStoredState();
        let user = store.users.find((u) => u.role === targetRole);
        if (!user) user = store.users[0];
        const session = { ...user, token: `demo-token-${user.id}` };
        localStorage.setItem('smart_hospital_auth', JSON.stringify(session));
        setCurrentUser(session);
      }
    : undefined;

  const value = {
    currentUser,
    user: currentUser,
    role: currentUser?.role || null,
    isAuthenticated: Boolean(currentUser),
    loading,
    sessionExpiredMessage,
    clearSessionExpiredMessage: () => setSessionExpiredMessage(null),
    login,
    register,
    logout,
    switchRole,
    isMockMode: USE_MOCK
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
