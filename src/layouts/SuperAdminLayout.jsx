import React from 'react';
import BasePanelShell from './BasePanelShell';

export default function SuperAdminLayout() {
  return (
    <BasePanelShell
      panelTitle="Super Admin Panel"
      accentClass="bg-slate-900"
      enableGlobalSearch
    />
  );
}
