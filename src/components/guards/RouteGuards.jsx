import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth, usePermission } from '../../hooks/usePermission';
import { getHomePathForUser } from '../../context/AuthContext';

export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-sm font-medium text-slate-600">Loading ERP session...</div>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export function PanelGuard({ allowedTypes, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!allowedTypes.includes(user.userType)) {
    return <Navigate to={getHomePathForUser(user)} replace />;
  }
  return children;
}

export function PermissionGate({ permission, moduleCode, fallback = null, children }) {
  const { can, isModuleEnabled } = usePermission();
  if (moduleCode && !isModuleEnabled(moduleCode)) return fallback;
  if (permission && !can(permission)) return fallback;
  return children;
}
