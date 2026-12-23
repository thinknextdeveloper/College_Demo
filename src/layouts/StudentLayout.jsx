import React from 'react';
import BasePanelShell from './BasePanelShell';

export default function StudentLayout() {
  return (
    <BasePanelShell
      panelTitle="Student Portal"
      accentClass="bg-indigo-900"
      enableGlobalSearch={false}
    />
  );
}
