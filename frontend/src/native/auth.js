import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, clearCookies, errorText } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);
  useEffect(() => {
    let active = true;
    const authTimeout = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('CampusRide auth check timed out.')), 8000);
    });
    Promise.race([api.auth.me(), authTimeout]).then((data) => active && setUser(data?.user || null))
      .catch(() => active && setUser(null))
      .finally(() => active && setInitializing(false));
    return () => { active = false; };
  }, []);
  const login = useCallback(async (payload) => {
    const data = await api.auth.login(payload);
    setUser(data.user);
    return data.user;
  }, []);
  const register = useCallback((payload) => api.auth.register(payload), []);
  const logout = useCallback(async () => {
    try { await api.auth.logout(); } catch (error) {
      console.warn('CampusRide logout API failed; clearing local session.', errorText(error));
    }
    await clearCookies().catch((error) => console.warn('CampusRide cookie clear failed.', errorText(error)));
    setUser(null);
  }, []);
  const refresh = useCallback(async () => {
    const data = await api.auth.me();
    setUser(data.user);
    return data.user;
  }, []);
  const value = useMemo(() => ({ user, initializing, login, register, logout, refresh }), [user, initializing, login, register, logout, refresh]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
