import React, { createContext, useCallback, useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { loadSession, loginUser, logoutUser } from '../redux/slices/authSlice';

export const AuthContext = createContext(null);

export function getHomePathForUser(user) {
  if (!user) return '/login';
  if (user.homeRoute) return user.homeRoute;
  if (user.userType === 'SUPER_ADMIN') return '/super-admin/dashboard';
  if (user.userType === 'STUDENT') return '/student/dashboard';
  if (user.userType === 'STAFF') return '/staff/dashboard';
  return '/college-admin/dashboard';
}

export function AuthProvider({ children }) {
  const dispatch = useDispatch();
  const { user, status } = useSelector((state) => state.auth);
  const loading = status === 'idle' || status === 'loading';

  const refreshUser = useCallback(() => dispatch(loadSession()).unwrap().catch(() => null), [dispatch]);

  useEffect(() => {
    dispatch(loadSession());
  }, [dispatch]);

  const login = useCallback(
    (credentials) => dispatch(loginUser(credentials)).unwrap(),
    [dispatch]
  );

  const logout = useCallback(
    () => dispatch(logoutUser()).unwrap().catch(() => null),
    [dispatch]
  );

  const value = useMemo(() => ({
    user,
    loading,
    login,
    logout,
    refreshUser,
  }), [user, loading, login, logout, refreshUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
