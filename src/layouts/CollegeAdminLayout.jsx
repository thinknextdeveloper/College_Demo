import React from 'react';
import BasePanelShell from './BasePanelShell';

export default function CollegeAdminLayout() {
  return (
    <BasePanelShell
      panelTitle="College Admin Panel"
      accentClass="bg-brand-900"
      enableGlobalSearch
    />
  );
}
