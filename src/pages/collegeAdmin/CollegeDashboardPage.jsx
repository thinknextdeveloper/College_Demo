import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { ClipboardList, FileText, GraduationCap, PhoneIncoming, UserCheck, Users } from 'lucide-react';
import { DataTable, StatCard } from '../../components/common/UIPrimitives';
import { fetchCollegeDashboard } from '../../redux/slices/collegeDashboardSlice';

export default function CollegeDashboardPage() {
  const dispatch = useDispatch();
  const { data, status, error } = useSelector((state) => state.collegeDashboard);

  useEffect(() => {
    dispatch(fetchCollegeDashboard());
  }, [dispatch]);

  const m = data?.metrics || {};
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">College Dashboard</h2>
        <p className="text-sm text-slate-500">Live overview of students, staff, admissions, attendance & exams</p>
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
        <StatCard title="Total Enquiries" value={m.TotalEnquiries} icon={PhoneIncoming} accent="bg-amber-50 text-amber-700" />
        <StatCard title="Registrations" value={m.TotalRegistrations} icon={ClipboardList} accent="bg-indigo-50 text-indigo-700" />
        <StatCard title="Total Admissions" value={m.TotalAdmissions} icon={GraduationCap} accent="bg-emerald-50 text-emerald-700" />
        <StatCard title="Today Present" value={m.TodayPresentCount} subtitle={`${m.TodayAttendanceMarked || 0} marked`} />
        <StatCard title="Pending Assignments" value={m.PendingAssignments} icon={FileText} />
        <StatCard title="Upcoming Exams" value={m.UpcomingExaminations} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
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
        <div>
          <h3 className="mb-3 text-sm font-semibold text-slate-800">Recent College Activities</h3>
          <DataTable
            keyField="LogId"
            rows={data?.recentActivities || []}
            columns={[
              { key: 'ModuleCode', header: 'Module' },
              { key: 'ActionType', header: 'Action' },
              { key: 'UserName', header: 'User' },
              { key: 'CreatedAt', header: 'Time', render: (r) => String(r.CreatedAt).slice(0, 16).replace('T', ' ') },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
