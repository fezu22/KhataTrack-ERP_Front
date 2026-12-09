import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { auth as authApi, getToken, setToken as persistToken, clearToken } from '../utils/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null);
  const [status, setStatus]   = useState('loading'); // loading | anon | authed | offline
  const [error, setError]     = useState('');

  const bootstrap = useCallback(async () => {
    const t = getToken();
    if (!t) { setStatus('anon'); return; }
    try {
      const { user: me } = await authApi.me();
      setUser(me);
      try { localStorage.setItem('khatatrack_user_email', me.email || ''); } catch {}
      setStatus('authed');
    } catch (err) {
      if (err.status === 401) { clearToken(); setStatus('anon'); }
      else { setStatus('offline'); }
    }
  }, []);

  useEffect(() => { bootstrap(); }, [bootstrap]);

  const login = async (email, password) => {
    setError('');
    try {
      const { token, user: u } = await authApi.login({ email, password });
      persistToken(token); setUser(u); setStatus('authed');
      try { localStorage.setItem('khatatrack_user_email', u.email || email); } catch {}
      return true;
    } catch (err) { setError(err.message || 'Login failed'); return false; }
  };

  const register = async (payload) => {
    setError('');
    try {
      const { token, user: u } = await authApi.register(payload);
      persistToken(token); setUser(u); setStatus('authed');
      return true;
    } catch (err) { setError(err.message || 'Registration failed'); return false; }
  };

  const logout = () => { clearToken(); setUser(null); setStatus('anon'); };

  const value = { user, status, error, login, register, logout, retry: bootstrap };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
};
