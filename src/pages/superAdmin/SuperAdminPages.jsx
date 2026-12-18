import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Building2, CheckCircle2, DatabaseBackup, GraduationCap, Plus, ShieldCheck, Users } from 'lucide-react';
import { DataTable, Modal, StatCard, StatusBadge } from '../../components/common/UIPrimitives';
import {
  createCollege,
  fetchCollegeModules,
  fetchColleges,
  fetchGlobalUsers,
  fetchSuperAdminDashboard,
  fetchSuperAdminOps,
  resetGlobalUserPassword,
  saveCollegeModules,
  setCollegeModulesLocal,
  toggleCollegeStatus,
  triggerPlatformBackup,
} from '../../redux/slices/superAdminSlice';

export function SuperAdminDashboardPage() {
  const dispatch = useDispatch();
  const data = useSelector((state) => state.superAdmin.dashboard);

  useEffect(() => {
    dispatch(fetchSuperAdminDashboard());
  }, [dispatch]);

  const o = data?.overview || {};
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Super Admin Overview</h2>
        <p className="text-sm text-slate-500">Centralized platform metrics across all onboarded colleges</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Colleges" value={o.TotalColleges} subtitle={`${o.ActiveColleges || 0} active`} icon={Building2} />
        <StatCard title="College Admins" value={o.TotalCollegeAdmins} icon={ShieldCheck} accent="bg-indigo-50 text-indigo-700" />
        <StatCard title="Total Students" value={o.TotalStudents} icon={GraduationCap} accent="bg-emerald-50 text-emerald-700" />
        <StatCard title="Total Staff" value={o.TotalStaff} icon={Users} accent="bg-amber-50 text-amber-700" />
      </div>
      <div>
        <h3 className="mb-3 text-sm font-semibold text-slate-800">College-wise Summary</h3>
        <DataTable
          keyField="CollegeId"
          rows={data?.collegesSummary || []}
          columns={[
            { key: 'CollegeCode', header: 'Code' },
            { key: 'Name', header: 'College Name' },
            { key: 'Status', header: 'Status', render: (r) => <StatusBadge status={r.Status} /> },
            { key: 'TotalEnquiries', header: 'Enquiries' },
            { key: 'TotalRegistrations', header: 'Registrations' },
            { key: 'TotalAdmissions', header: 'Admissions' },
            { key: 'TotalStudents', header: 'Students' },
            { key: 'TotalStaff', header: 'Staff' },
          ]}
        />
      </div>
    </div>
  );
}

export function CollegesPage() {
  const dispatch = useDispatch();
  const { colleges: rows, collegeModules } = useSelector((state) => state.superAdmin);
  const [openCreate, setOpenCreate] = useState(false);
  const [openModules, setOpenModules] = useState(null);
  const [createdBanner, setCreatedBanner] = useState(null);
  const [form, setForm] = useState({
    collegeCode: '', name: '', email: '', phone: '', city: '', state: '',
    adminUsername: '', adminFullName: '', adminEmail: '', adminPassword: '',
  });

  const load = () => dispatch(fetchColleges());
  useEffect(() => { load(); }, [dispatch]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleCreate = async (e) => {
    e.preventDefault();
    const data = await dispatch(createCollege(form)).unwrap();
    setCreatedBanner(data?.adminAccount || null);
    setOpenCreate(false);
    setForm({ collegeCode: '', name: '', email: '', phone: '', city: '', state: '', adminUsername: '', adminFullName: '', adminEmail: '', adminPassword: '' });
    load();
  };

  const toggleStatus = async (college) => {
    const nextStatus = college.Status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    await dispatch(toggleCollegeStatus({ collegeId: college.CollegeId, status: nextStatus })).unwrap();
    load();
  };

  const openModuleModal = async (college) => {
    await dispatch(fetchCollegeModules(college.CollegeId)).unwrap();
    setOpenModules(college);
  };

  const saveModules = async () => {
    await dispatch(
      saveCollegeModules({
        collegeId: openModules.CollegeId,
        modules: collegeModules.map((m) => ({ moduleCode: m.ModuleCode, isEnabled: Boolean(m.IsEnabled) })),
      })
    ).unwrap();
    setOpenModules(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Colleges Management</h2>
          <p className="text-sm text-slate-500">Create, activate/deactivate colleges and configure enabled modules</p>
        </div>
        <button onClick={() => setOpenCreate(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> Add College
        </button>
      </div>

      {createdBanner?.temporaryPassword && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
          College Admin created — Username: <strong>{createdBanner.Username}</strong> | Temporary Password: <strong>{createdBanner.temporaryPassword}</strong>
        </div>
      )}

      <DataTable
        keyField="CollegeId"
        rows={rows}
        columns={[
          { key: 'CollegeCode', header: 'Code' },
          { key: 'Name', header: 'College Name' },
          { key: 'City', header: 'City' },
          { key: 'StudentCount', header: 'Students' },
          { key: 'StaffCount', header: 'Staff' },
          { key: 'Status', header: 'Status', render: (r) => <StatusBadge status={r.Status} /> },
          {
            key: 'actions',
            header: 'Actions',
            render: (r) => (
              <div className="flex flex-wrap gap-2">
                <button onClick={() => openModuleModal(r)} className="btn-secondary px-2.5 py-1 text-xs">Modules</button>
                <button onClick={() => toggleStatus(r)} className="btn-secondary px-2.5 py-1 text-xs">
                  {r.Status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            ),
          },
        ]}
      />

      <Modal open={openCreate} title="Onboard New College" onClose={() => setOpenCreate(false)}>
        <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-2">
          <input className="input-field uppercase" placeholder="College Code (e.g. CLG001)*" value={form.collegeCode} onChange={(e) => setForm({ ...form, collegeCode: e.target.value })} required />
          <input className="input-field" placeholder="College Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input className="input-field" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input className="input-field" placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <input className="input-field" placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          <input className="input-field" placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
          <div className="sm:col-span-2 border-t pt-3 text-xs font-semibold uppercase text-slate-500">Initial College Admin Account (Optional)</div>
          <input className="input-field" placeholder="Admin Username" value={form.adminUsername} onChange={(e) => setForm({ ...form, adminUsername: e.target.value })} />
          <input className="input-field" placeholder="Admin Full Name" value={form.adminFullName} onChange={(e) => setForm({ ...form, adminFullName: e.target.value })} />
          <input className="input-field" placeholder="Admin Email" value={form.adminEmail} onChange={(e) => setForm({ ...form, adminEmail: e.target.value })} />
          <input type="password" className="input-field" placeholder="Admin Password (optional)" value={form.adminPassword} onChange={(e) => setForm({ ...form, adminPassword: e.target.value })} />
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpenCreate(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Create College</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(openModules)} title={`Module Control — ${openModules?.Name}`} onClose={() => setOpenModules(null)}>
        <div className="space-y-2">
          {collegeModules.map((m, i) => (
            <label key={m.ModuleCode} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm">
              <div>
                <span className="font-medium text-slate-800">{m.ModuleName}</span>
                <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">{m.Category}</span>
              </div>
              <input
                type="checkbox"
                checked={Boolean(m.IsEnabled)}
                onChange={(e) => {
                  const next = [...collegeModules];
                  next[i] = { ...m, IsEnabled: e.target.checked };
                  dispatch(setCollegeModulesLocal(next));
                }}
              />
            </label>
          ))}
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button onClick={() => setOpenModules(null)} className="btn-secondary">Cancel</button>
          <button onClick={saveModules} className="btn-primary">Save Module Settings</button>
        </div>
      </Modal>
    </div>
  );
}

export function GlobalUsersPage() {
  const dispatch = useDispatch();
  const rows = useSelector((state) => state.superAdmin.globalUsers);
  const [tempInfo, setTempInfo] = useState('');
  const load = () => dispatch(fetchGlobalUsers());
  useEffect(() => { load(); }, [dispatch]); // eslint-disable-line react-hooks/exhaustive-deps

  const resetPwd = async (userId) => {
    const data = await dispatch(resetGlobalUserPassword(userId)).unwrap();
    setTempInfo(`Temporary password generated: ${data?.temporaryPassword}`);
  };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-slate-900">Global Users</h2>
      {tempInfo && <div className="rounded-lg bg-amber-50 p-3 text-xs font-medium text-amber-800">{tempInfo}</div>}
      <DataTable
        keyField="UserId"
        rows={rows}
        columns={[
          { key: 'Username', header: 'Username' },
          { key: 'FullName', header: 'Full Name' },
          { key: 'CollegeName', header: 'College', render: (r) => r.CollegeName || 'Platform Global' },
          { key: 'UserType', header: 'Role Type' },
          { key: 'IsActive', header: 'Status', render: (r) => <StatusBadge status={r.IsActive ? 'ACTIVE' : 'INACTIVE'} /> },
          {
            key: 'actions',
            header: 'Actions',
            render: (r) => (
              <button onClick={() => resetPwd(r.UserId)} className="btn-secondary px-2.5 py-1 text-xs">Reset Password</button>
            ),
          },
        ]}
      />
    </div>
  );
}

export function SuperAdminOpsPage({ mode }) {
  const dispatch = useDispatch();
  const rows = useSelector((state) => state.superAdmin.opsRows);
  const load = () => dispatch(fetchSuperAdminOps(mode));
  useEffect(() => { load(); }, [mode, dispatch]); // eslint-disable-line react-hooks/exhaustive-deps

  const triggerBackup = async () => {
    await dispatch(triggerPlatformBackup()).unwrap();
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-900">
          {mode === 'loginHistory' ? 'Login History' : mode === 'backups' ? 'System Backup Monitoring' : 'Activity Audit Logs'}
        </h2>
        {mode === 'backups' && (
          <button onClick={triggerBackup} className="btn-primary">
            <DatabaseBackup className="h-4 w-4" /> Trigger Platform Backup
          </button>
        )}
      </div>

      {mode === 'loginHistory' && (
        <DataTable
          keyField="LoginHistoryId"
          rows={rows}
          columns={[
            { key: 'UsernameAttempted', header: 'Username' },
            { key: 'CollegeCodeAttempted', header: 'College Code' },
            { key: 'Status', header: 'Status', render: (r) => <StatusBadge status={r.Status} /> },
            { key: 'FailureReason', header: 'Reason' },
            { key: 'IpAddress', header: 'IP' },
            { key: 'CreatedAt', header: 'Timestamp', render: (r) => String(r.CreatedAt).slice(0, 19).replace('T', ' ') },
          ]}
        />
      )}

      {mode === 'activityLogs' && (
        <DataTable
          keyField="LogId"
          rows={rows}
          columns={[
            { key: 'ModuleCode', header: 'Module' },
            { key: 'ActionType', header: 'Action' },
            { key: 'EntityType', header: 'Entity' },
            { key: 'Username', header: 'User' },
            { key: 'CollegeName', header: 'College', render: (r) => r.CollegeName || 'Global' },
            { key: 'CreatedAt', header: 'Timestamp', render: (r) => String(r.CreatedAt).slice(0, 19).replace('T', ' ') },
          ]}
        />
      )}

      {mode === 'backups' && (
        <DataTable
          keyField="BackupId"
          rows={rows}
          columns={[
            { key: 'FileName', header: 'Backup File' },
            { key: 'BackupType', header: 'Type' },
            { key: 'SizeBytes', header: 'Size (Bytes)' },
            { key: 'Status', header: 'Status', render: (r) => <StatusBadge status={r.Status} /> },
            { key: 'CreatedAt', header: 'Created', render: (r) => String(r.CreatedAt).slice(0, 19).replace('T', ' ') },
          ]}
        />
      )}
    </div>
  );
}
