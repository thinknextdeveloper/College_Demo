import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import * as Icons from 'lucide-react';
import apiClient from '../../services/apiClient';
import { DataTable, StatCard } from '../../components/common/UIPrimitives';
import { fetchCollegeDashboard } from '../../redux/slices/collegeDashboardSlice';

function resolveIcon(name) {
  const Comp = typeof name === 'string' ? Icons[name] : null;
  return typeof Comp === 'function' || (typeof Comp === 'object' && Comp !== null) ? Comp : Icons.Activity;
}

export default function CollegeDashboardPage() {
  const dispatch = useDispatch();
  const { data, status, error } = useSelector((state) => state.collegeDashboard);
  const [widgets, setWidgets] = useState([]);

  useEffect(() => {
    dispatch(fetchCollegeDashboard());
    apiClient
      .get('/metadata/dashboard-widgets', { params: { panelKey: 'COLLEGE_ADMIN' } })
      .then((res) => setWidgets(res.data?.data || []))
      .catch(() => { });
  }, [dispatch]);

  const m = data?.metrics || {};
  const att = data?.attendanceSummary || {};

  const getWidgetSubtitle = (metricKey) => {
    if (metricKey === 'TotalClasses') return `${m.ActiveBatches || 0} active batches`;
    if (metricKey === 'TotalAdmissions') return `${m.PendingAdmissions || 0} pending approval`;
    if (metricKey === 'TodayPresentCount') return `${m.TodayAbsentCount || 0} absent • ${m.TodayLeaveCount || 0} leave`;
    if (metricKey === 'PendingAssignments') return `${m.SubmissionsAwaitingGrade || 0} awaiting grade`;
    if (metricKey === 'OverallAttendancePercentage') return `${att.PresentCount || 0} present / ${att.TotalRecords || 0} total`;
    return undefined;
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">College Dashboard</h2>
        <p className="text-sm text-slate-500">Live SQL overview with database-driven KPI widgets</p>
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
        {widgets.map((w) => (
          <StatCard
            key={w.key}
            title={w.title}
            value={w.metricKey === 'OverallAttendancePercentage' ? `${att.AttendancePercentage ?? m.OverallAttendancePercentage ?? 0}%` : m[w.metricKey]}
            subtitle={getWidgetSubtitle(w.metricKey)}
            icon={resolveIcon(w.icon)}
            accent={w.accentClass || undefined}
          />
        ))}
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
