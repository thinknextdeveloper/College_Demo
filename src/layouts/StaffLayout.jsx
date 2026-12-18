import React from 'react';
import BasePanelShell from './BasePanelShell';
import { STAFF_NAV } from '../config/navigation.config';

export default function StaffLayout() {
  return (
    <BasePanelShell
      panelTitle="Staff / Faculty Panel"
      accentClass="bg-teal-900"
      navItems={STAFF_NAV}
      enableGlobalSearch={false}
    />
  );
}
