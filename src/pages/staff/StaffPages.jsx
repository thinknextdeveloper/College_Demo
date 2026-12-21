import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Award, BookOpen, CalendarCheck, FileText, Megaphone, Users } from 'lucide-react';
import apiClient from '../../services/apiClient';
import { DataTable, StatCard, StatusBadge } from '../../components/common/UIPrimitives';
import { applyStaffLeave, fetchStaffDashboard, fetchStaffStudents } from '../../redux/slices/panelsSlice';

export function StaffDashboardPage() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const data = useSelector((state) => state.panels.staffDashboard);
  const [hodData, setHodData] = useState(null);

  useEffect(() => {
    dispatch(fetchStaffDashboard());
    if (user?.userType === 'HOD') {
      apiClient.get('/staff-panel/hod-dashboard')
        .then((res) => setHodData(res.data.data || null))
        .catch(() => setHodData(null));
    }
  }, [dispatch, user?.userType]);

  const att = data?.attendanceSummary || {};
  const asg = data?.assignmentStats || {};
  const hodM = hodData?.metrics || {};

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          {user?.userType === 'HOD' ? 'HOD & Faculty Dashboard' : 'Staff Dashboard'}
        </h2>
        <p className="text-sm text-slate-500">
          Welcome, {data?.profile?.FullName || user?.fullName} ({data?.profile?.StaffCode || '-'})
          {hodData?.department ? ` • Dept: ${hodData.department.DepartmentName}` : ''}
        </p>
      </div>

      {/* HOD Department Overview */}
      {user?.userType === 'HOD' && hodData && (
        <div className="space-y-4 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-indigo-950">
              Department Overview {hodData.department ? `— ${hodData.department.DepartmentName}` : ''}
            </h3>
            {hodData.message && <span className="text-xs text-amber-700">{hodData.message}</span>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard title="Dept Students" value={hodM.TotalStudents} icon={Users} />
            <StatCard title="Dept Staff" value={hodM.TotalStaff} icon={BookOpen} accent="bg-teal-50 text-teal-700" />
            <StatCard title="Dept Subjects" value={hodM.TotalSubjects} accent="bg-indigo-50 text-indigo-700" />
            <StatCard title="Dept Attendance" value={`${hodM.AttendancePercentage ?? 0}%`} icon={CalendarCheck} accent="bg-emerald-50 text-emerald-700" />
            <StatCard title="Exam Pass %" value={`${hodM.PassPercentage ?? 0}%`} subtitle={`Avg marks: ${hodM.AverageMarksPercentage ?? 0}%`} icon={Award} accent="bg-amber-50 text-amber-700" />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase text-slate-600">Class-wise Attendance</h4>
              <DataTable
                keyField="ClassId"
                rows={hodData.attendanceByClass || []}
                columns={[
                  { key: 'ClassName', header: 'Class' },
                  { key: 'PresentCount', header: 'Present' },
                  { key: 'AbsentCount', header: 'Absent' },
                  { key: 'AttendancePercentage', header: '%', render: (r) => `${r.AttendancePercentage ?? 0}%` },
                ]}
              />
            </div>
            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase text-slate-600">Subject-wise Academic Performance</h4>
              <DataTable
                keyField="SubjectCode"
                rows={hodData.academicPerformance || []}
                columns={[
                  { key: 'SubjectCode', header: 'Code' },
                  { key: 'SubjectName', header: 'Subject' },
                  { key: 'EvaluatedCount', header: 'Evaluated' },
                  { key: 'AveragePercentage', header: 'Avg %', render: (r) => (r.AveragePercentage != null ? `${r.AveragePercentage}%` : '-') },
                  { key: 'PassPercentage', header: 'Pass %', render: (r) => `${r.PassPercentage ?? 0}%` },
                ]}
              />
            </div>
          </div>
        </div>
      )}

      {/* Staff Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Assigned Classes/Subjects" value={data?.assignedClasses?.length || 0} icon={BookOpen} />
        <StatCard title="Student Attendance" value={`${att.AttendancePercentage ?? 0}%`} subtitle={`${att.PresentCount || 0} / ${att.TotalMarked || 0} marked`} icon={CalendarCheck} accent="bg-teal-50 text-teal-700" />
        <StatCard title="Pending Assignments" value={asg.ActiveAssignments ?? data?.recentAssignments?.length ?? 0} subtitle={`${asg.SubmissionsToGrade || 0} submissions to grade`} icon={FileText} accent="bg-indigo-50 text-indigo-700" />
        <StatCard title="Upcoming Exams" value={data?.upcomingExams?.length || 0} icon={Award} accent="bg-amber-50 text-amber-700" />
      </div>

      <div>
        <h3 className="mb-3 text-sm font-semibold text-slate-800">Assigned Classes & Subjects</h3>
        <DataTable
          keyField="AllocationId"
          rows={data?.assignedClasses || []}
          columns={[
            { key: 'ClassName', header: 'Class' },
            { key: 'SectionName', header: 'Section' },
            { key: 'SubjectCode', header: 'Code' },
            { key: 'SubjectName', header: 'Subject' },
            { key: 'SessionName', header: 'Session' },
          ]}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <h3 className="mb-3 text-sm font-semibold text-slate-800">Upcoming Examinations</h3>
          <DataTable
            keyField="ExaminationId"
            rows={data?.upcomingExams || []}
            emptyMessage="No upcoming exams for your assigned subjects."
            columns={[
              { key: 'ExamName', header: 'Exam' },
              { key: 'ClassName', header: 'Class' },
              { key: 'SubjectName', header: 'Subject' },
              { key: 'ExamDate', header: 'Date', render: (r) => String(r.ExamDate).slice(0, 10) },
            ]}
          />
        </div>
        <div>
          <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-slate-800">
            <Megaphone className="h-4 w-4 text-brand-700" /> Announcements
          </h3>
          <DataTable
            keyField="NoticeId"
            rows={(data?.notices || []).slice(0, 5)}
            emptyMessage="No notices published."
            columns={[
              { key: 'Title', header: 'Title' },
              { key: 'PublishDate', header: 'Date', render: (r) => String(r.PublishDate).slice(0, 10) },
            ]}
          />
        </div>
      </div>
    </div>
  );
}

export function StaffStudentsPage() {
  const dispatch = useDispatch();
  const rows = useSelector((state) => state.panels.staffStudents);
  useEffect(() => {
    dispatch(fetchStaffStudents());
  }, [dispatch]);
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-slate-900">My Assigned Students</h2>
      <DataTable
        keyField="StudentId"
        rows={rows}
        columns={[
          { key: 'RollNo', header: 'Roll No' },
          { key: 'StudentName', header: 'Name' },
          { key: 'CourseName', header: 'Course' },
          { key: 'ClassName', header: 'Class' },
          { key: 'MobileNumber', header: 'Mobile' },
        ]}
      />
    </div>
  );
}

export function StaffLeavesPage() {
  const dispatch = useDispatch();
  const data = useSelector((state) => state.panels.staffDashboard) || { myLeaves: [] };
  const [form, setForm] = useState({ fromDate: '', toDate: '', reason: '' });

  const load = () => dispatch(fetchStaffDashboard());
  useEffect(() => { load(); }, [dispatch]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (e) => {
    e.preventDefault();
    await dispatch(applyStaffLeave(form)).unwrap();
    setForm({ fromDate: '', toDate: '', reason: '' });
    load();
  };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-slate-900">My Leave Applications</h2>
      <form onSubmit={submit} className="card grid gap-3 p-4 sm:grid-cols-4">
        <input type="date" className="input-field" required value={form.fromDate} onChange={(e) => setForm({ ...form, fromDate: e.target.value })} />
        <input type="date" className="input-field" required value={form.toDate} onChange={(e) => setForm({ ...form, toDate: e.target.value })} />
        <input className="input-field" placeholder="Reason *" required value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
        <button type="submit" className="btn-primary">Apply Leave</button>
      </form>
      <DataTable
        keyField="LeaveId"
        rows={data?.myLeaves || []}
        columns={[
          { key: 'FromDate', header: 'From', render: (r) => String(r.FromDate).slice(0, 10) },
          { key: 'ToDate', header: 'To', render: (r) => String(r.ToDate).slice(0, 10) },
          { key: 'Reason', header: 'Reason' },
          { key: 'ApprovalStatus', header: 'Status', render: (r) => <StatusBadge status={r.ApprovalStatus} /> },
        ]}
      />
    </div>
  );
}
