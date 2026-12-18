import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import apiClient from '../services/apiClient';

export const AuthContext = createContext(null);

export function getHomePathForUser(user) {
  if (!user) return '/login';
  if (user.userType === 'SUPER_ADMIN') return '/super-admin/dashboard';
  if (user.userType === 'STUDENT') return '/student/dashboard';
  if (user.userType === 'STAFF') return '/staff/dashboard';
  return '/college-admin/dashboard';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    const token = localStorage.getItem('erp_access_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await apiClient.get('/auth/me');
      setUser(res.data.data);
    } catch {
      localStorage.removeItem('erp_access_token');
      localStorage.removeItem('erp_refresh_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = async (credentials) => {
    const res = await apiClient.post('/auth/login', credentials);
    const { accessToken, refreshToken, user: userData } = res.data.data;
    localStorage.setItem('erp_access_token', accessToken);
    if (refreshToken) localStorage.setItem('erp_refresh_token', refreshToken);
    setUser(userData);
    return userData;
  };

  const logout = async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // ignore network error on logout
    }
    localStorage.removeItem('erp_access_token');
    localStorage.removeItem('erp_refresh_token');
    setUser(null);
  };

  const value = useMemo(() => ({
    user,
    loading,
    login,
    logout,
    refreshUser: loadSession,
  }), [user, loading, loadSession]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
