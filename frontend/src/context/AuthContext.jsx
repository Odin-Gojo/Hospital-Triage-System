// frontend/src/context/AuthContext.jsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import { login as apiLogin, register as apiRegister, logout as apiLogout, getCurrentUser } from '../services/api/authApi';
import { getStoredState } from '../services/mockStore/initialStore';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function initAuth() {
      try {
        const user = await getCurrentUser();
        if (user) {
          setCurrentUser(user);
        } else {
          // Default to John Doe (patient) for immediate interactive demo experience
          const store = getStoredState();
          const defaultUser = store.users.find((u) => u.id === 'u-pat-1') || store.users[0];
          const session = {
            ...defaultUser,
            token: `demo-token-${defaultUser.id}`
          };
          localStorage.setItem('smart_hospital_auth', JSON.stringify(session));
          setCurrentUser(session);
        }
      } catch (err) {
        console.error('Auth initialization error:', err);
      } finally {
        setLoading(false);
      }
    }
    initAuth();
  }, []);

  const login = async (credentials) => {
    const res = await apiLogin(credentials);
    setCurrentUser(res.data);
    return res.data;
  };

  const register = async (userData) => {
    const res = await apiRegister(userData);
    setCurrentUser(res.data);
    return res.data;
  };

  const logout = async () => {
    await apiLogout();
    setCurrentUser(null);
  };

  // Quick role switcher convenience for academic presentations & demo testing
  const switchRole = (targetRole) => {
    const store = getStoredState();
    let user = store.users.find((u) => u.role === targetRole);
    if (!user) {
      user = store.users[0];
    }
    const session = {
      ...user,
      token: `demo-token-${user.id}`
    };
    localStorage.setItem('smart_hospital_auth', JSON.stringify(session));
    setCurrentUser(session);
  };

  const value = {
    currentUser,
    user: currentUser,
    role: currentUser?.role || null,
    isAuthenticated: Boolean(currentUser),
    loading,
    login,
    register,
    logout,
    switchRole
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
