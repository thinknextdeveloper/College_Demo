import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

export function useAuth() {
  return useContext(AuthContext);
}

export function usePermission() {
  const { user } = useAuth();

  const isModuleEnabled = (moduleCode) => {
    if (!user) return false;
    if (user.userType === 'SUPER_ADMIN') return true;
    if (!moduleCode) return true;
    return Array.isArray(user.enabledModules) && user.enabledModules.includes(moduleCode);
  };

  const can = (permissionKey) => {
    if (!user) return false;
    if (user.userType === 'SUPER_ADMIN') return true;
    if (!permissionKey) return true;
    if (Array.isArray(permissionKey)) {
      return permissionKey.some((k) => user.permissions?.[k]?.allowed === true);
    }
    return user.permissions?.[permissionKey]?.allowed === true;
  };

  const getFieldRestrictions = (permissionKey) => {
    return user?.permissions?.[permissionKey]?.fieldRestrictions || null;
  };

  return { can, isModuleEnabled, getFieldRestrictions };
}
