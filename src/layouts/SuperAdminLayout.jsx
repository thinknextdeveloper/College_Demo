import React from 'react';
import BasePanelShell from './BasePanelShell';
import { SUPER_ADMIN_NAV } from '../config/navigation.config';

export default function SuperAdminLayout() {
  return (
    <BasePanelShell
      panelTitle="Super Admin Panel"
      accentClass="bg-slate-900"
      navItems={SUPER_ADMIN_NAV}
      enableGlobalSearch
    />
  );
}
