import React from 'react';
import BasePanelShell from './BasePanelShell';
import { STUDENT_NAV } from '../config/navigation.config';

export default function StudentLayout() {
  return (
    <BasePanelShell
      panelTitle="Student Portal"
      accentClass="bg-indigo-900"
      navItems={STUDENT_NAV}
      enableGlobalSearch={false}
    />
  );
}
