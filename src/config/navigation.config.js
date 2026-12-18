export const SUPER_ADMIN_NAV = [
  { label: 'Dashboard', path: '/super-admin/dashboard', icon: 'LayoutDashboard' },
  { label: 'Colleges', path: '/super-admin/colleges', icon: 'Building2' },
  { label: 'Global Users', path: '/super-admin/users', icon: 'Users' },
  { label: 'Module Control', path: '/super-admin/modules', icon: 'Boxes' },
  { label: 'College Reports', path: '/super-admin/reports', icon: 'BarChart3' },
  { label: 'Activity Logs', path: '/super-admin/activity-logs', icon: 'FileClock' },
  { label: 'Login History', path: '/super-admin/login-history', icon: 'ShieldCheck' },
  { label: 'SMTP Manager', path: '/super-admin/smtp-manager', icon: 'Mail' },
  { label: 'Backups', path: '/super-admin/backups', icon: 'DatabaseBackup' },
];

export const COLLEGE_ADMIN_NAV = [
  { label: 'Dashboard', path: '/college-admin/dashboard', icon: 'LayoutDashboard', moduleCode: 'DASHBOARD', permission: 'DASHBOARD.VIEW' },
  { label: 'Enquiries', path: '/college-admin/enquiries', icon: 'PhoneIncoming', moduleCode: 'ENQUIRY', permission: 'ENQUIRY.VIEW' },
  { label: 'Registrations', path: '/college-admin/registrations', icon: 'ClipboardList', moduleCode: 'REGISTRATION', permission: 'REGISTRATION.VIEW' },
  { label: 'Admissions', path: '/college-admin/admissions', icon: 'GraduationCap', moduleCode: 'ADMISSION', permission: 'ADMISSION.VIEW' },
  { label: 'Students', path: '/college-admin/students', icon: 'Users', moduleCode: 'STUDENT', permission: 'STUDENT.VIEW' },
  { label: 'Student Login Management', path: '/college-admin/student-logins', icon: 'UserCog', moduleCode: 'STUDENT', permission: 'STUDENT.VIEW' },
  { label: 'Staff', path: '/college-admin/staff', icon: 'UserCheck', moduleCode: 'STAFF', permission: 'STAFF.VIEW' },
  { label: 'Academics', path: '/college-admin/academics', icon: 'BookOpen', moduleCode: 'ACADEMIC', permission: 'ACADEMIC.VIEW' },
  { label: 'Attendance', path: '/college-admin/attendance', icon: 'CalendarCheck', moduleCode: 'ATTENDANCE', permission: 'ATTENDANCE.VIEW' },
  { label: 'Assignments', path: '/college-admin/assignments', icon: 'FileText', moduleCode: 'ASSIGNMENT', permission: 'ASSIGNMENT.VIEW' },
  { label: 'Examinations', path: '/college-admin/examinations', icon: 'Award', moduleCode: 'EXAMINATION', permission: 'EXAMINATION.VIEW' },
  { label: 'Communication', path: '/college-admin/communication', icon: 'Megaphone', moduleCode: 'COMMUNICATION', permission: 'COMMUNICATION.VIEW' },
  { label: 'Reports', path: '/college-admin/reports', icon: 'BarChart3', moduleCode: 'REPORTS', permission: 'REPORTS.VIEW' },
  { label: 'Roles & Permissions', path: '/college-admin/rbac', icon: 'KeyRound', moduleCode: 'RBAC', permission: 'RBAC.VIEW' },
  { label: 'Custom Fields & Settings', path: '/college-admin/settings', icon: 'Settings', moduleCode: 'SETTINGS', permission: 'SETTINGS.VIEW' },
];

export const STAFF_NAV = [
  { label: 'My Dashboard', path: '/staff/dashboard', icon: 'LayoutDashboard' },
  { label: 'My Students', path: '/staff/students', icon: 'Users' },
  { label: 'Mark Attendance', path: '/staff/attendance', icon: 'CalendarCheck' },
  { label: 'Assignments', path: '/staff/assignments', icon: 'FileText' },
  { label: 'Marks Entry', path: '/staff/marks', icon: 'Award' },
  { label: 'Timetable & Notices', path: '/staff/schedule', icon: 'Calendar' },
  { label: 'My Leaves', path: '/staff/leaves', icon: 'Clock' },
];

export const STUDENT_NAV = [
  { label: 'My Dashboard', path: '/student/dashboard', icon: 'LayoutDashboard' },
  { label: 'Profile & Admission', path: '/student/profile', icon: 'User' },
  { label: 'My Attendance', path: '/student/attendance', icon: 'CalendarCheck' },
  { label: 'My Assignments', path: '/student/assignments', icon: 'FileText' },
  { label: 'Exams & Results', path: '/student/results', icon: 'Award' },
  { label: 'Timetable & Notices', path: '/student/schedule', icon: 'Calendar' },
  { label: 'Leave & Password', path: '/student/account', icon: 'KeyRound' },
];
