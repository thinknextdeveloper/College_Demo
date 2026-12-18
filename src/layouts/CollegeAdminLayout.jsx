import React from 'react';
import BasePanelShell from './BasePanelShell';
import { COLLEGE_ADMIN_NAV } from '../config/navigation.config';

export default function CollegeAdminLayout() {
  return (
    <BasePanelShell
      panelTitle="College Admin Panel"
      accentClass="bg-brand-900"
      navItems={COLLEGE_ADMIN_NAV}
      enableGlobalSearch
    />
  );
}
