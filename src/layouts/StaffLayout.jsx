import React from 'react';
import BasePanelShell from './BasePanelShell';

export default function StaffLayout() {
  return (
    <BasePanelShell
      panelTitle="Staff / Faculty Panel"
      accentClass="bg-teal-900"
      enableGlobalSearch={false}
    />
  );
}
