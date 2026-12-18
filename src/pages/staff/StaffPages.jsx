import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { BookOpen, CalendarCheck, FileText, Users } from 'lucide-react';
import { DataTable, StatCard, StatusBadge } from '../../components/common/UIPrimitives';
import { applyStaffLeave, fetchStaffDashboard, fetchStaffStudents } from '../../redux/slices/panelsSlice';

export function StaffDashboardPage() {
  const dispatch = useDispatch();
  const data = useSelector((state) => state.panels.staffDashboard);
  useEffect(() => {
    dispatch(fetchStaffDashboard());
  }, [dispatch]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Staff Dashboard</h2>
        <p className="text-sm text-slate-500">Welcome, {data?.profile?.FullName} ({data?.profile?.StaffCode})</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Assigned Subjects" value={data?.assignedClasses?.length || 0} icon={BookOpen} />
        <StatCard title="Timetable Slots" value={data?.timetable?.length || 0} icon={CalendarCheck} accent="bg-teal-50 text-teal-700" />
        <StatCard title="Recent Assignments" value={data?.recentAssignments?.length || 0} icon={FileText} accent="bg-indigo-50 text-indigo-700" />
      </div>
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
