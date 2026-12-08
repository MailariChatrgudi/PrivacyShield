// context/AuthContext.jsx
// Holds the logged-in user and consent state across the whole app.
// On page refresh, if a JWT is in localStorage, it calls GET /auth/me so
// the user stays logged in and we always have fresh role + hasConsent flags.

import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../lib/api.js';
import { getToken, setAuth, clearAuth } from '../lib/auth.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const me = await api.get('/auth/me');
      setUser(me);
      setAuth(token, me);
      return me;
    } catch {
      clearAuth();
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  async function register(payload) {
    const data = await api.post('/auth/register', payload);
    setAuth(data.token, data.user);
    setUser(data.user);
    return data.user;
  }

  async function login(payload) {
    const data = await api.post('/auth/login', payload);
    setAuth(data.token, data.user);
    setUser(data.user);
    return data.user;
  }

  function logout() {
    clearAuth();
    setUser(null);
  }

  async function acceptConsent(version) {
    const result = await api.post('/consent', { version });
    await refreshMe();
    return result;
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        hasConsent: Boolean(user?.hasConsent),
        register,
        login,
        logout,
        refreshMe,
        acceptConsent,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
