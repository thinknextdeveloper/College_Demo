import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute, PanelGuard } from '../components/guards/RouteGuards';
import { useAuth } from '../hooks/usePermission';
import { getHomePathForUser } from '../context/AuthContext';

import LoginPage from '../pages/auth/LoginPage';
import SuperAdminLayout from '../layouts/SuperAdminLayout';
import CollegeAdminLayout from '../layouts/CollegeAdminLayout';
import StaffLayout from '../layouts/StaffLayout';
import StudentLayout from '../layouts/StudentLayout';

import {
  SuperAdminDashboardPage,
  CollegesPage,
  SuperAdminOpsPage,
} from '../pages/superAdmin/SuperAdminPages';
import GlobalUsersPage from '../pages/superAdmin/GlobalUsersPage';
import SuperAdminReportsPage from '../pages/superAdmin/SuperAdminReportsPage';
import SmtpManagerPage from '../pages/superAdmin/SmtpManagerPage';
import MenuManagerPage from '../pages/superAdmin/MenuManagerPage';
import CollegeDashboardPage from '../pages/collegeAdmin/CollegeDashboardPage';
import { EnquiriesPage, RegistrationsPage, AdmissionsPage } from '../pages/collegeAdmin/AdmissionWorkflowPages';
import { StudentsPage, StaffPage } from '../pages/collegeAdmin/PeopleAndAcademicPages';
import StudentLoginManagementPage from '../pages/collegeAdmin/StudentLoginManagementPage';
import AcademicManagementPage from '../pages/collegeAdmin/AcademicManagementPage';
import {
  AttendancePage,
  AssignmentsPage,
  ExaminationsPage,
  CommunicationPage,
  ReportsPage,
  RbacPage,
  SettingsPage,
} from '../pages/collegeAdmin/OperationsPages';
import { StaffDashboardPage, StaffStudentsPage, StaffLeavesPage } from '../pages/staff/StaffPages';
import { StudentDashboardPage, MyAssignmentsPage, StudentSectionPage } from '../pages/student/StudentPages';

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  return <Navigate to={getHomePathForUser(user)} replace />;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<RootRedirect />} />

      {/* Panel 1: Super Admin */}
      <Route
        path="/super-admin"
        element={
          <ProtectedRoute>
            <PanelGuard allowedTypes={['SUPER_ADMIN']}>
              <SuperAdminLayout />
            </PanelGuard>
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<SuperAdminDashboardPage />} />
        <Route path="colleges" element={<CollegesPage />} />
        <Route path="users" element={<GlobalUsersPage />} />
        <Route path="modules" element={<CollegesPage />} />
        <Route path="menus" element={<MenuManagerPage />} />
        <Route path="reports" element={<SuperAdminReportsPage />} />
        <Route path="activity-logs" element={<SuperAdminOpsPage mode="activityLogs" />} />
        <Route path="login-history" element={<SuperAdminOpsPage mode="loginHistory" />} />
        <Route path="smtp-manager" element={<SmtpManagerPage />} />
        <Route path="backups" element={<SuperAdminOpsPage mode="backups" />} />
      </Route>

      {/* Panel 2: College Admin / HOD / Custom Role */}
      <Route
        path="/college-admin"
        element={
          <ProtectedRoute>
            <PanelGuard allowedTypes={['COLLEGE_ADMIN', 'HOD', 'CUSTOM']}>
              <CollegeAdminLayout />
            </PanelGuard>
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<CollegeDashboardPage />} />
        <Route path="enquiries" element={<EnquiriesPage />} />
        <Route path="registrations" element={<RegistrationsPage />} />
        <Route path="admissions" element={<AdmissionsPage />} />
        <Route path="students" element={<StudentsPage />} />
        <Route path="student-logins" element={<StudentLoginManagementPage />} />
        <Route path="staff" element={<StaffPage />} />
        <Route path="academics" element={<AcademicManagementPage />} />
        <Route path="attendance" element={<AttendancePage />} />
        <Route path="assignments" element={<AssignmentsPage />} />
        <Route path="examinations" element={<ExaminationsPage />} />
        <Route path="communication" element={<CommunicationPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="rbac" element={<RbacPage />} />
        <Route path="menus" element={<MenuManagerPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      {/* Panel 3: Staff */}
      <Route
        path="/staff"
        element={
          <ProtectedRoute>
            <PanelGuard allowedTypes={['STAFF', 'HOD']}>
              <StaffLayout />
            </PanelGuard>
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<StaffDashboardPage />} />
        <Route path="students" element={<StaffStudentsPage />} />
        <Route path="attendance" element={<AttendancePage />} />
        <Route path="assignments" element={<AssignmentsPage />} />
        <Route path="marks" element={<ExaminationsPage />} />
        <Route path="schedule" element={<CommunicationPage />} />
        <Route path="leaves" element={<StaffLeavesPage />} />
      </Route>

      {/* Panel 4: Student */}
      <Route
        path="/student"
        element={
          <ProtectedRoute>
            <PanelGuard allowedTypes={['STUDENT']}>
              <StudentLayout />
            </PanelGuard>
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<StudentDashboardPage />} />
        <Route path="profile" element={<StudentSectionPage section="profile" />} />
        <Route path="attendance" element={<StudentDashboardPage />} />
        <Route path="assignments" element={<MyAssignmentsPage />} />
        <Route path="results" element={<StudentDashboardPage />} />
        <Route path="schedule" element={<StudentSectionPage section="schedule" />} />
        <Route path="account" element={<StudentSectionPage section="account" />} />
      </Route>

      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}
