import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  BookOpen,
  Building2,
  CalendarCheck,
  ClipboardList,
  FileText,
  GraduationCap,
  Layers,
  PhoneIncoming,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { DataTable, StatCard } from '../../components/common/UIPrimitives';
import { fetchCollegeDashboard } from '../../redux/slices/collegeDashboardSlice';

export default function CollegeDashboardPage() {
  const dispatch = useDispatch();
  const { data, status, error } = useSelector((state) => state.collegeDashboard);

  useEffect(() => {
    dispatch(fetchCollegeDashboard());
  }, [dispatch]);

  const m = data?.metrics || {};
  const att = data?.attendanceSummary || {};

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">College Dashboard</h2>
        <p className="text-sm text-slate-500">Live SQL overview of students, staff, HODs, academics, attendance, admissions & assignments</p>
      </div>
      {status === 'loading' && !data && (
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs text-slate-500">
          Loading dashboard metrics...
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-700">{error}</div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Students" value={m.TotalStudents} icon={Users} />
        <StatCard title="Total Staff" value={m.TotalStaff} icon={UserCheck} accent="bg-teal-50 text-teal-700" />
        <StatCard title="HODs" value={m.TotalHods} icon={ShieldCheck} accent="bg-indigo-50 text-indigo-700" />
        <StatCard title="Departments" value={m.TotalDepartments} icon={Building2} accent="bg-slate-100 text-slate-700" />
        <StatCard title="Courses" value={m.TotalCourses} icon={BookOpen} accent="bg-blue-50 text-blue-700" />
        <StatCard title="Classes" value={m.TotalClasses} subtitle={`${m.ActiveBatches || 0} active batches`} icon={Layers} />
        <StatCard title="Total Admissions" value={m.TotalAdmissions} subtitle={`${m.PendingAdmissions || 0} pending approval`} icon={GraduationCap} accent="bg-emerald-50 text-emerald-700" />
        <StatCard title="Enquiries / Reg." value={`${m.TotalEnquiries || 0} / ${m.TotalRegistrations || 0}`} icon={PhoneIncoming} accent="bg-amber-50 text-amber-700" />
        <StatCard title="Overall Attendance" value={`${att.AttendancePercentage ?? m.OverallAttendancePercentage ?? 0}%`} subtitle={`${att.PresentCount || 0} present / ${att.TotalRecords || 0} total`} icon={CalendarCheck} accent="bg-emerald-50 text-emerald-700" />
        <StatCard title="Today Attendance" value={m.TodayPresentCount} subtitle={`${m.TodayAbsentCount || 0} absent • ${m.TodayLeaveCount || 0} leave`} icon={ClipboardList} />
        <StatCard title="Pending Assignments" value={m.PendingAssignments} subtitle={`${m.SubmissionsAwaitingGrade || 0} awaiting grade`} icon={FileText} accent="bg-indigo-50 text-indigo-700" />
        <StatCard title="Upcoming Exams" value={m.UpcomingExaminations} accent="bg-amber-50 text-amber-700" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <h3 className="mb-3 text-sm font-semibold text-slate-800">Department-wise Overview</h3>
          <DataTable
            keyField="DepartmentId"
            rows={data?.departmentStats || []}
            columns={[
              { key: 'DepartmentCode', header: 'Code' },
              { key: 'DepartmentName', header: 'Department' },
              { key: 'StudentCount', header: 'Students' },
              { key: 'StaffCount', header: 'Staff' },
              { key: 'CourseCount', header: 'Courses' },
              { key: 'SubjectCount', header: 'Subjects' },
            ]}
          />
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold text-slate-800">Course-wise Student Statistics</h3>
          <DataTable
            keyField="CourseId"
            rows={data?.courseStats || []}
            columns={[
              { key: 'CourseCode', header: 'Code' },
              { key: 'CourseName', header: 'Course' },
              { key: 'StudentCount', header: 'Students' },
              { key: 'AdmissionCount', header: 'Admissions' },
            ]}
          />
        </div>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-semibold text-slate-800">Recent College Activities</h3>
        <DataTable
          keyField="LogId"
          rows={data?.recentActivities || []}
          columns={[
            { key: 'ModuleCode', header: 'Module' },
            { key: 'ActionType', header: 'Action' },
            { key: 'EntityType', header: 'Entity' },
            { key: 'UserName', header: 'User', render: (r) => r.UserName || r.Username || '-' },
            { key: 'CreatedAt', header: 'Time', render: (r) => String(r.CreatedAt).slice(0, 16).replace('T', ' ') },
          ]}
        />
      </div>
    </div>
  );
}
