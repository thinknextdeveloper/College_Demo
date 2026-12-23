import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import * as Icons from 'lucide-react';
import {
  Copy,
  DatabaseBackup,
  KeyRound,
  Pencil,
  Plus,
  RefreshCw,
  UserCog,
  UserPlus,
} from 'lucide-react';
import apiClient from '../../services/apiClient';
import { DataTable, Modal, StatCard, StatusBadge } from '../../components/common/UIPrimitives';
import {
  createCollege,
  createCollegeAdmin,
  fetchCollegeAdmins,
  fetchCollegeModules,
  fetchColleges,
  fetchSuperAdminDashboard,
  fetchSuperAdminOps,
  resetCollegeAdminPassword,
  saveCollegeModules,
  setCollegeModulesLocal,
  toggleCollegeAdminStatus,
  toggleCollegeStatus,
  triggerPlatformBackup,
  updateCollege,
  updateCollegeAdmin,
} from '../../redux/slices/superAdminSlice';

export function SuperAdminDashboardPage() {
  const dispatch = useDispatch();
  const data = useSelector((state) => state.superAdmin.dashboard);
  const [widgets, setWidgets] = useState([]);

  useEffect(() => {
    dispatch(fetchSuperAdminDashboard());
    apiClient
      .get('/metadata/dashboard-widgets', { params: { panelKey: 'SUPER_ADMIN' } })
      .then((res) => setWidgets(res.data?.data || []))
      .catch(() => {});
  }, [dispatch]);

  const o = data?.overview || {};
  const resolveIcon = (name) => {
    const Comp = typeof name === 'string' ? Icons[name] : null;
    return typeof Comp === 'function' || (typeof Comp === 'object' && Comp !== null) ? Comp : Icons.Activity;
  };
  const widgetSubtitle = (metricKey) => {
    if (metricKey === 'TotalColleges') return `${o.ActiveColleges || 0} active • ${o.InactiveColleges || 0} inactive`;
    if (metricKey === 'TotalUsers') return `${o.ActiveUsers || 0} active • ${o.ActiveSessions || 0} live sessions`;
    if (metricKey === 'TotalStudents') return `${o.TotalAdmissions || 0} admissions • ${o.TotalEnquiries || 0} enquiries`;
    return undefined;
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Super Admin Overview</h2>
        <p className="text-sm text-slate-500">Live SQL platform metrics with database-driven KPI widgets</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {widgets.map((w) => (
          <StatCard
            key={w.key}
            title={w.title}
            value={o[w.metricKey]}
            subtitle={widgetSubtitle(w.metricKey)}
            icon={resolveIcon(w.icon)}
            accent={w.accentClass || undefined}
          />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <h3 className="mb-3 text-sm font-semibold text-slate-800">Role-wise Users</h3>
          <DataTable
            keyField="UserType"
            rows={data?.roleWiseUsers || []}
            columns={[
              { key: 'UserType', header: 'Role Type' },
              { key: 'UserCount', header: 'Total' },
              { key: 'ActiveCount', header: 'Active' },
              { key: 'InactiveCount', header: 'Inactive' },
              { key: 'LockedCount', header: 'Locked' },
            ]}
          />
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold text-slate-800">Module Usage Across Colleges</h3>
          <DataTable
            keyField="ModuleCode"
            rows={data?.moduleUsage || []}
            columns={[
              { key: 'ModuleName', header: 'Module' },
              { key: 'Category', header: 'Category' },
              { key: 'EnabledColleges', header: 'Enabled Colleges', render: (r) => `${r.EnabledColleges || 0} / ${r.TotalColleges || 0}` },
            ]}
          />
        </div>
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

      <div>
        <h3 className="mb-3 text-sm font-semibold text-slate-800">Recent Platform Activities</h3>
        <DataTable
          keyField="LogId"
          rows={data?.recentActivities || []}
          columns={[
            { key: 'CollegeCode', header: 'College', render: (r) => r.CollegeCode || 'Global' },
            { key: 'ModuleCode', header: 'Module' },
            { key: 'ActionType', header: 'Action' },
            { key: 'EntityType', header: 'Entity' },
            { key: 'UserName', header: 'User', render: (r) => r.UserName || r.Username || '-' },
            { key: 'CreatedAt', header: 'Timestamp', render: (r) => String(r.CreatedAt).slice(0, 19).replace('T', ' ') },
          ]}
        />
      </div>
    </div>
  );
}

const INITIAL_COLLEGE_FORM = {
  collegeCode: '',
  name: '',
  shortName: '',
  email: '',
  phone: '',
  website: '',
  address: '',
  city: '',
  state: '',
  country: 'India',
  status: 'ACTIVE',
  adminFullName: '',
  adminUsername: '',
  adminEmail: '',
  adminPhone: '',
};

const INITIAL_ADMIN_FORM = {
  fullName: '',
  username: '',
  email: '',
  phone: '',
};

function CredentialsBanner({ banner, onDismiss }) {
  const [copied, setCopied] = useState(false);
  if (!banner?.temporaryPassword) return null;

  const text = [
    banner.collegeCode ? `College Code: ${banner.collegeCode}` : null,
    `Username: ${banner.username}`,
    `Temporary Password: ${banner.temporaryPassword}`,
    'Note: Password change is required on first login.',
  ].filter(Boolean).join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="font-semibold">{banner.heading || 'One-Time College Admin Credentials'}</div>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {banner.collegeCode && <span>College Code: <strong className="font-mono">{banner.collegeCode}</strong></span>}
            <span>Username: <strong className="font-mono">{banner.username}</strong></span>
            <span>Temporary Password: <strong className="font-mono">{banner.temporaryPassword}</strong></span>
          </div>
          <div className="text-[11px] text-emerald-700">
            First-login password change is mandatory. Save or share these credentials securely — this password is shown only once.
            {banner.emailStatus ? ` Email delivery: ${banner.emailStatus}.` : ''}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={handleCopy} className="btn-secondary px-2.5 py-1 text-xs">
            <Copy className="h-3.5 w-3.5" /> {copied ? 'Copied' : 'Copy'}
          </button>
          {onDismiss && (
            <button type="button" onClick={onDismiss} className="text-xs font-medium text-emerald-700 hover:underline">
              Dismiss
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function CollegesPage() {
  const dispatch = useDispatch();
  const { colleges: rows, collegeModules, collegeAdmins, actionStatus } = useSelector((state) => state.superAdmin);
  const [openCreate, setOpenCreate] = useState(false);
  const [openEditCollege, setOpenEditCollege] = useState(null);
  const [openModules, setOpenModules] = useState(null);
  const [openAdmins, setOpenAdmins] = useState(null);
  const [adminMode, setAdminMode] = useState(null); // null | { type: 'create' } | { type: 'edit', admin } | { type: 'replace', admin }
  const [createdBanner, setCreatedBanner] = useState(null);
  const [adminBanner, setAdminBanner] = useState(null);
  const [pageError, setPageError] = useState('');
  const [modalError, setModalError] = useState('');
  const [form, setForm] = useState(INITIAL_COLLEGE_FORM);
  const [editCollegeForm, setEditCollegeForm] = useState(INITIAL_COLLEGE_FORM);
  const [adminForm, setAdminForm] = useState(INITIAL_ADMIN_FORM);

  const busy = actionStatus === 'loading';
  const load = () => dispatch(fetchColleges());
  useEffect(() => { load(); }, [dispatch]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleCreate = async (e) => {
    e.preventDefault();
    setModalError('');
    try {
      const payload = {
        ...form,
        collegeCode: form.collegeCode.trim().toUpperCase(),
      };
      const data = await dispatch(createCollege(payload)).unwrap();
      if (data?.adminAccount?.temporaryPassword) {
        setCreatedBanner({
          heading: `College "${data.college.Name}" and initial College Admin created`,
          collegeCode: data.college.CollegeCode,
          username: data.adminAccount.Username,
          temporaryPassword: data.adminAccount.temporaryPassword,
          emailStatus: data?.emailDelivery?.status || null,
        });
      } else {
        setCreatedBanner(null);
      }
      setOpenCreate(false);
      setForm(INITIAL_COLLEGE_FORM);
      load();
    } catch (err) {
      setModalError(String(err || 'Failed to create college'));
    }
  };

  const openEditCollegeModal = (college) => {
    setModalError('');
    setEditCollegeForm({
      ...INITIAL_COLLEGE_FORM,
      collegeCode: college.CollegeCode || '',
      name: college.Name || '',
      shortName: college.ShortName || '',
      email: college.Email || '',
      phone: college.Phone || '',
      website: college.Website || '',
      address: college.Address || '',
      city: college.City || '',
      state: college.State || '',
      country: college.Country || 'India',
      status: college.Status || 'ACTIVE',
    });
    setOpenEditCollege(college);
  };

  const handleUpdateCollege = async (e) => {
    e.preventDefault();
    setModalError('');
    try {
      const {
        collegeCode: _code,
        adminFullName: _afn,
        adminUsername: _au,
        adminEmail: _ae,
        adminPhone: _ap,
        ...updatePayload
      } = editCollegeForm;
      await dispatch(updateCollege({ collegeId: openEditCollege.CollegeId, form: updatePayload })).unwrap();
      setOpenEditCollege(null);
      load();
    } catch (err) {
      setModalError(String(err || 'Failed to update college'));
    }
  };

  const toggleStatus = async (college) => {
    setPageError('');
    try {
      const nextStatus = college.Status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
      await dispatch(toggleCollegeStatus({ collegeId: college.CollegeId, status: nextStatus })).unwrap();
      load();
    } catch (err) {
      setPageError(String(err || 'Failed to update college status'));
    }
  };

  const openModuleModal = async (college) => {
    setModalError('');
    try {
      await dispatch(fetchCollegeModules(college.CollegeId)).unwrap();
      setOpenModules(college);
    } catch (err) {
      setPageError(String(err || 'Failed to load college modules'));
    }
  };

  const saveModules = async () => {
    setModalError('');
    try {
      const configurableModules = collegeModules.filter((m) => m.ModuleCode !== 'SUPER_ADMIN');
      await dispatch(
        saveCollegeModules({
          collegeId: openModules.CollegeId,
          modules: configurableModules.map((m) => ({ moduleCode: m.ModuleCode, isEnabled: Boolean(m.IsEnabled) })),
        })
      ).unwrap();
      setOpenModules(null);
    } catch (err) {
      setModalError(String(err || 'Failed to save module settings'));
    }
  };

  const openAdminsModal = async (college) => {
    setModalError('');
    setAdminBanner(null);
    setAdminMode(null);
    setAdminForm(INITIAL_ADMIN_FORM);
    try {
      await dispatch(fetchCollegeAdmins(college.CollegeId)).unwrap();
      setOpenAdmins(college);
    } catch (err) {
      setPageError(String(err || 'Failed to load college admins'));
    }
  };

  const closeAdminsModal = () => {
    setOpenAdmins(null);
    setAdminMode(null);
    setAdminBanner(null);
    setModalError('');
    setAdminForm(INITIAL_ADMIN_FORM);
  };

  const startAdminCreate = () => {
    setModalError('');
    setAdminForm(INITIAL_ADMIN_FORM);
    setAdminMode({ type: 'create' });
  };

  const startAdminEdit = (admin) => {
    setModalError('');
    setAdminForm({
      fullName: admin.FullName || '',
      username: admin.Username || '',
      email: admin.Email || '',
      phone: admin.Phone || '',
    });
    setAdminMode({ type: 'edit', admin });
  };

  const startAdminReplace = (admin) => {
    setModalError('');
    setAdminForm(INITIAL_ADMIN_FORM);
    setAdminMode({ type: 'replace', admin });
  };

  const handleAdminFormSubmit = async (e) => {
    e.preventDefault();
    if (!openAdmins || !adminMode) return;
    setModalError('');
    try {
      if (adminMode.type === 'edit') {
        await dispatch(
          updateCollegeAdmin({
            collegeId: openAdmins.CollegeId,
            userId: adminMode.admin.UserId,
            payload: adminForm,
          })
        ).unwrap();
        setAdminBanner(null);
      } else {
        const res = await dispatch(
          createCollegeAdmin({
            collegeId: openAdmins.CollegeId,
            payload: {
              ...adminForm,
              replaceUserId: adminMode.type === 'replace' ? adminMode.admin.UserId : null,
            },
          })
        ).unwrap();
        setAdminBanner({
          heading: adminMode.type === 'replace'
            ? `College Admin replaced (${adminMode.admin.Username} deactivated)`
            : 'New College Admin created',
          collegeCode: openAdmins.CollegeCode,
          username: res.Username,
          temporaryPassword: res.temporaryPassword,
          emailStatus: res?.emailDelivery?.status || null,
        });
      }
      setAdminMode(null);
      setAdminForm(INITIAL_ADMIN_FORM);
      await dispatch(fetchCollegeAdmins(openAdmins.CollegeId)).unwrap();
      load();
    } catch (err) {
      setModalError(String(err || 'Failed to save college admin'));
    }
  };

  const handleToggleAdminStatus = async (admin) => {
    if (!openAdmins) return;
    setModalError('');
    try {
      await dispatch(
        toggleCollegeAdminStatus({
          collegeId: openAdmins.CollegeId,
          userId: admin.UserId,
          isActive: !admin.IsActive,
        })
      ).unwrap();
      await dispatch(fetchCollegeAdmins(openAdmins.CollegeId)).unwrap();
      load();
    } catch (err) {
      setModalError(String(err || 'Failed to update admin status'));
    }
  };

  const handleResetAdminPassword = async (admin) => {
    if (!openAdmins) return;
    setModalError('');
    try {
      const res = await dispatch(
        resetCollegeAdminPassword({
          collegeId: openAdmins.CollegeId,
          userId: admin.UserId,
        })
      ).unwrap();
      setAdminBanner({
        heading: `Password reset for ${admin.Username} (active sessions revoked)`,
        collegeCode: openAdmins.CollegeCode,
        username: res.username,
        temporaryPassword: res.temporaryPassword,
        emailStatus: res?.emailDelivery?.status || null,
      });
      await dispatch(fetchCollegeAdmins(openAdmins.CollegeId)).unwrap();
    } catch (err) {
      setModalError(String(err || 'Failed to reset admin password'));
    }
  };

  const visibleModules = collegeModules.filter((m) => m.ModuleCode !== 'SUPER_ADMIN');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Colleges Management</h2>
          <p className="text-sm text-slate-500">Create colleges, manage College Admins, configure enabled modules, and control campus status</p>
        </div>
        <button
          onClick={() => { setModalError(''); setForm(INITIAL_COLLEGE_FORM); setOpenCreate(true); }}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" /> Add College
        </button>
      </div>

      {pageError && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{pageError}</div>
      )}

      <CredentialsBanner banner={createdBanner} onDismiss={() => setCreatedBanner(null)} />

      <DataTable
        keyField="CollegeId"
        rows={rows}
        columns={[
          { key: 'CollegeCode', header: 'Code' },
          {
            key: 'Name',
            header: 'College Name',
            render: (r) => (
              <div>
                <div className="font-medium text-slate-900">{r.Name}</div>
                {(r.City || r.State) && (
                  <div className="text-xs text-slate-500">{[r.City, r.State].filter(Boolean).join(', ')}</div>
                )}
              </div>
            ),
          },
          {
            key: 'PrimaryAdminName',
            header: 'College Admin',
            render: (r) => (
              r.PrimaryAdminName ? (
                <div>
                  <div className="font-medium text-slate-800">{r.PrimaryAdminName}</div>
                  <div className="text-xs text-slate-500">
                    {r.PrimaryAdminUsername} • {r.ActiveAdminCount || 0}/{r.AdminCount || 0} active
                  </div>
                </div>
              ) : (
                <span className="text-xs text-amber-600">No admin assigned</span>
              )
            ),
          },
          { key: 'StudentCount', header: 'Students' },
          { key: 'StaffCount', header: 'Staff' },
          { key: 'Status', header: 'Status', render: (r) => <StatusBadge status={r.Status} /> },
          {
            key: 'actions',
            header: 'Actions',
            render: (r) => (
              <div className="flex flex-wrap gap-1.5">
                <button onClick={() => openAdminsModal(r)} className="btn-secondary px-2.5 py-1 text-xs">
                  <UserCog className="h-3.5 w-3.5" /> Admins
                </button>
                <button onClick={() => openEditCollegeModal(r)} className="btn-secondary px-2.5 py-1 text-xs">
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </button>
                <button onClick={() => openModuleModal(r)} className="btn-secondary px-2.5 py-1 text-xs">Modules</button>
                <button onClick={() => toggleStatus(r)} className="btn-secondary px-2.5 py-1 text-xs">
                  {r.Status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            ),
          },
        ]}
      />

      {/* Add College Modal */}
      <Modal open={openCreate} title="Add New College & Initial Admin" onClose={() => setOpenCreate(false)} maxWidth="max-w-3xl">
        <form onSubmit={handleCreate} className="space-y-4">
          {modalError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{modalError}</div>
          )}

          <div>
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">1. College Details</h4>
            <div className="grid gap-3 sm:grid-cols-2">
              <input className="input-field uppercase" placeholder="College Code (e.g. CLG001) *" value={form.collegeCode} onChange={(e) => setForm({ ...form, collegeCode: e.target.value })} required />
              <input className="input-field" placeholder="College Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              <input className="input-field" placeholder="Short Name (e.g. ABCIT)" value={form.shortName} onChange={(e) => setForm({ ...form, shortName: e.target.value })} />
              <select className="input-field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
              </select>
              <input type="email" className="input-field" placeholder="College Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              <input className="input-field" placeholder="College Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              <input className="input-field" placeholder="Website (e.g. https://college.edu)" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
              <input className="input-field" placeholder="Country" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
              <input className="input-field sm:col-span-2" placeholder="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
              <input className="input-field" placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
              <input className="input-field" placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4">
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">2. Initial College Admin Account</h4>
            <div className="mb-3 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-800">
              A secure temporary password will be auto-generated and hashed. Password change is mandatory on first login.
              If SMTP is configured, login credentials will be emailed to the admin.
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input className="input-field" placeholder="Admin Full Name *" value={form.adminFullName} onChange={(e) => setForm({ ...form, adminFullName: e.target.value })} required />
              <input className="input-field" placeholder="Admin Username *" minLength={3} value={form.adminUsername} onChange={(e) => setForm({ ...form, adminUsername: e.target.value })} required />
              <input type="email" className="input-field" placeholder="Admin Email *" value={form.adminEmail} onChange={(e) => setForm({ ...form, adminEmail: e.target.value })} required />
              <input className="input-field" placeholder="Admin Phone" value={form.adminPhone} onChange={(e) => setForm({ ...form, adminPhone: e.target.value })} />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button type="button" onClick={() => setOpenCreate(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={busy} className="btn-primary">
              {busy ? 'Creating...' : 'Create College & Admin'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit College Modal */}
      <Modal open={Boolean(openEditCollege)} title={`Edit College — ${openEditCollege?.CollegeCode}`} onClose={() => setOpenEditCollege(null)}>
        <form onSubmit={handleUpdateCollege} className="grid gap-3 sm:grid-cols-2">
          {modalError && (
            <div className="sm:col-span-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{modalError}</div>
          )}
          <input className="input-field" placeholder="College Name *" value={editCollegeForm.name} onChange={(e) => setEditCollegeForm({ ...editCollegeForm, name: e.target.value })} required />
          <input className="input-field" placeholder="Short Name" value={editCollegeForm.shortName} onChange={(e) => setEditCollegeForm({ ...editCollegeForm, shortName: e.target.value })} />
          <input type="email" className="input-field" placeholder="Email" value={editCollegeForm.email} onChange={(e) => setEditCollegeForm({ ...editCollegeForm, email: e.target.value })} />
          <input className="input-field" placeholder="Phone" value={editCollegeForm.phone} onChange={(e) => setEditCollegeForm({ ...editCollegeForm, phone: e.target.value })} />
          <input className="input-field" placeholder="Website" value={editCollegeForm.website} onChange={(e) => setEditCollegeForm({ ...editCollegeForm, website: e.target.value })} />
          <select className="input-field" value={editCollegeForm.status} onChange={(e) => setEditCollegeForm({ ...editCollegeForm, status: e.target.value })}>
            <option value="ACTIVE">ACTIVE</option>
            <option value="INACTIVE">INACTIVE</option>
          </select>
          <input className="input-field sm:col-span-2" placeholder="Address" value={editCollegeForm.address} onChange={(e) => setEditCollegeForm({ ...editCollegeForm, address: e.target.value })} />
          <input className="input-field" placeholder="City" value={editCollegeForm.city} onChange={(e) => setEditCollegeForm({ ...editCollegeForm, city: e.target.value })} />
          <input className="input-field" placeholder="State" value={editCollegeForm.state} onChange={(e) => setEditCollegeForm({ ...editCollegeForm, state: e.target.value })} />
          <input className="input-field sm:col-span-2" placeholder="Country" value={editCollegeForm.country} onChange={(e) => setEditCollegeForm({ ...editCollegeForm, country: e.target.value })} />
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpenEditCollege(null)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={busy} className="btn-primary">{busy ? 'Saving...' : 'Save Changes'}</button>
          </div>
        </form>
      </Modal>

      {/* College Admin Management Modal */}
      <Modal
        open={Boolean(openAdmins)}
        title={`College Admins — ${openAdmins?.Name} (${openAdmins?.CollegeCode})`}
        onClose={closeAdminsModal}
        maxWidth="max-w-4xl"
      >
        <div className="space-y-4">
          {modalError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{modalError}</div>
          )}

          <CredentialsBanner banner={adminBanner} onDismiss={() => setAdminBanner(null)} />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-500">
              Create, update, replace, deactivate, or reset password for College Admins scoped to this college.
            </p>
            {!adminMode && (
              <button type="button" onClick={startAdminCreate} className="btn-primary px-3 py-1.5 text-xs">
                <UserPlus className="h-3.5 w-3.5" /> Add College Admin
              </button>
            )}
          </div>

          {adminMode && (
            <form onSubmit={handleAdminFormSubmit} className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                {adminMode.type === 'edit'
                  ? `Edit College Admin — ${adminMode.admin.Username}`
                  : adminMode.type === 'replace'
                    ? `Replace College Admin — ${adminMode.admin.Username} will be deactivated atomically`
                    : 'Create New College Admin'}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <input className="input-field bg-white" placeholder="Full Name *" value={adminForm.fullName} onChange={(e) => setAdminForm({ ...adminForm, fullName: e.target.value })} required />
                <input className="input-field bg-white" placeholder="Username *" minLength={3} value={adminForm.username} onChange={(e) => setAdminForm({ ...adminForm, username: e.target.value })} required />
                <input type="email" className="input-field bg-white" placeholder={adminMode.type === 'edit' ? 'Email' : 'Email *'} value={adminForm.email} onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })} required={adminMode.type !== 'edit'} />
                <input className="input-field bg-white" placeholder="Phone" value={adminForm.phone} onChange={(e) => setAdminForm({ ...adminForm, phone: e.target.value })} />
              </div>
              {adminMode.type !== 'edit' && (
                <p className="text-[11px] text-slate-600">
                  A secure temporary password will be auto-generated with mandatory password change on first login.
                </p>
              )}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setAdminMode(null)} className="btn-secondary px-3 py-1.5 text-xs">Cancel</button>
                <button type="submit" disabled={busy} className="btn-primary px-3 py-1.5 text-xs">
                  {busy ? 'Saving...' : adminMode.type === 'edit' ? 'Update Admin' : adminMode.type === 'replace' ? 'Replace Admin' : 'Create Admin'}
                </button>
              </div>
            </form>
          )}

          <DataTable
            keyField="UserId"
            rows={collegeAdmins}
            emptyMessage="No College Admins found for this college."
            columns={[
              {
                key: 'FullName',
                header: 'Admin',
                render: (a) => (
                  <div>
                    <div className="font-medium text-slate-900">{a.FullName}</div>
                    <div className="font-mono text-xs text-slate-500">{a.Username}</div>
                  </div>
                ),
              },
              {
                key: 'Email',
                header: 'Contact',
                render: (a) => (
                  <div className="text-xs">
                    <div>{a.Email || '-'}</div>
                    <div className="text-slate-500">{a.Phone || '-'}</div>
                  </div>
                ),
              },
              {
                key: 'IsActive',
                header: 'Status',
                render: (a) => (
                  <div className="space-y-1">
                    <StatusBadge status={a.IsActive ? 'ACTIVE' : 'INACTIVE'} />
                    {Boolean(a.MustChangePassword) && (
                      <div className="text-[10px] font-medium text-amber-700">Pwd change pending</div>
                    )}
                  </div>
                ),
              },
              {
                key: 'LastLoginAt',
                header: 'Last Login',
                render: (a) => (a.LastLoginAt ? String(a.LastLoginAt).slice(0, 16).replace('T', ' ') : 'Never'),
              },
              {
                key: 'actions',
                header: 'Actions',
                render: (a) => (
                  <div className="flex flex-wrap gap-1.5">
                    <button type="button" onClick={() => startAdminEdit(a)} className="btn-secondary px-2 py-1 text-xs">
                      <Pencil className="h-3 w-3" /> Edit
                    </button>
                    {Boolean(a.IsActive) && (
                      <button type="button" onClick={() => startAdminReplace(a)} className="btn-secondary px-2 py-1 text-xs">
                        <RefreshCw className="h-3 w-3" /> Replace
                      </button>
                    )}
                    <button type="button" onClick={() => handleResetAdminPassword(a)} className="btn-secondary px-2 py-1 text-xs">
                      <KeyRound className="h-3 w-3" /> Reset Pwd
                    </button>
                    <button type="button" onClick={() => handleToggleAdminStatus(a)} className="btn-secondary px-2 py-1 text-xs">
                      {a.IsActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                ),
              },
            ]}
          />
        </div>
      </Modal>

      {/* Module Control Modal */}
      <Modal open={Boolean(openModules)} title={`Module Control — ${openModules?.Name}`} onClose={() => setOpenModules(null)}>
        {modalError && (
          <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{modalError}</div>
        )}
        <p className="mb-3 text-xs text-slate-500">
          Enable or disable modules for this college. Super Admin Control is a global platform privilege and is not configurable per college.
        </p>
        <div className="space-y-2">
          {visibleModules.map((m) => (
            <label key={m.ModuleCode} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm">
              <div>
                <span className="font-medium text-slate-800">{m.ModuleName}</span>
                <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">{m.Category}</span>
              </div>
              <input
                type="checkbox"
                checked={Boolean(m.IsEnabled)}
                onChange={(e) => {
                  const next = collegeModules.map((item) =>
                    item.ModuleCode === m.ModuleCode ? { ...item, IsEnabled: e.target.checked } : item
                  );
                  dispatch(setCollegeModulesLocal(next));
                }}
              />
            </label>
          ))}
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button onClick={() => setOpenModules(null)} className="btn-secondary">Cancel</button>
          <button onClick={saveModules} disabled={busy} className="btn-primary">
            {busy ? 'Saving...' : 'Save Module Settings'}
          </button>
        </div>
      </Modal>
    </div>
  );
}

export function SuperAdminOpsPage({ mode }) {
  const dispatch = useDispatch();
  const backupRows = useSelector((state) => state.superAdmin.opsRows);
  const [colleges, setColleges] = useState([]);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ collegeId: '', moduleCode: '', status: '', actionType: '', fromDate: '', toDate: '', search: '' });
  const [error, setError] = useState('');
  const [detailRow, setDetailRow] = useState(null);

  const loadLogs = async (nextFilters = filters, nextPage = page) => {
    if (mode === 'backups') {
      await dispatch(fetchSuperAdminOps(mode));
      return;
    }
    setError('');
    try {
      const params = { page: nextPage, limit: 25 };
      Object.entries(nextFilters).forEach(([k, v]) => { if (v) params[k] = v; });
      const url = mode === 'loginHistory' ? '/super-admin/login-history' : '/super-admin/activity-logs';
      const res = await apiClient.get(url, { params });
      setRows(res.data.data || []);
      setMeta(res.data.meta || null);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load logs');
    }
  };

  useEffect(() => {
    apiClient.get('/super-admin/colleges', { params: { limit: 200 } })
      .then((res) => setColleges(res.data.data || []))
      .catch(() => { });
  }, []);

  useEffect(() => {
    setPage(1);
    const empty = { collegeId: '', moduleCode: '', status: '', actionType: '', fromDate: '', toDate: '', search: '' };
    setFilters(empty);
    loadLogs(empty, 1);
  }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps

  const exportFile = async (format) => {
    setError('');
    try {
      const params = { format };
      Object.entries(filters).forEach(([k, v]) => { if (v) params[k] = v; });
      const url = mode === 'loginHistory' ? '/super-admin/login-history' : '/super-admin/activity-logs';
      const res = await apiClient.get(url, { params, responseType: 'blob' });
      const objectUrl = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = `${mode === 'loginHistory' ? 'login-history' : 'activity-logs'}.${format === 'excel' ? 'xlsx' : 'pdf'}`;
      a.click();
      window.URL.revokeObjectURL(objectUrl);
    } catch (err) {
      setError(err?.response?.data?.message || 'Export failed');
    }
  };

  const triggerBackup = async () => {
    await dispatch(triggerPlatformBackup()).unwrap();
    dispatch(fetchSuperAdminOps('backups'));
  };

  const totalPages = meta?.totalPages || 1;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-slate-900">
          {mode === 'loginHistory' ? 'Platform Login History' : mode === 'backups' ? 'System Backup Monitoring' : 'Platform Activity Audit Logs'}
        </h2>
        {mode === 'backups' ? (
          <button onClick={triggerBackup} className="btn-primary">
            <DatabaseBackup className="h-4 w-4" /> Trigger Platform Backup
          </button>
        ) : (
          <div className="flex gap-2">
            <button type="button" onClick={() => exportFile('excel')} className="btn-secondary">Export Excel</button>
            <button type="button" onClick={() => exportFile('pdf')} className="btn-primary">Export PDF</button>
          </div>
        )}
      </div>

      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</div>}

      {mode !== 'backups' && (
        <form
          onSubmit={(e) => { e.preventDefault(); setPage(1); loadLogs(filters, 1); }}
          className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6"
        >
          <select className="input-field" value={filters.collegeId} onChange={(e) => setFilters({ ...filters, collegeId: e.target.value })}>
            <option value="">All Colleges</option>
            {colleges.map((c) => <option key={c.CollegeId} value={c.CollegeId}>{c.CollegeCode} — {c.Name}</option>)}
          </select>
          {mode === 'loginHistory' ? (
            <select className="input-field" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
              <option value="">All Statuses</option>
              <option value="SUCCESS">SUCCESS</option>
              <option value="FAILED">FAILED</option>
              <option value="BLOCKED">BLOCKED</option>
            </select>
          ) : (
            <input className="input-field" placeholder="Module (e.g. SUPER_ADMIN)" value={filters.moduleCode} onChange={(e) => setFilters({ ...filters, moduleCode: e.target.value.toUpperCase() })} />
          )}
          <input type="date" className="input-field" value={filters.fromDate} onChange={(e) => setFilters({ ...filters, fromDate: e.target.value })} />
          <input type="date" className="input-field" value={filters.toDate} onChange={(e) => setFilters({ ...filters, toDate: e.target.value })} />
          <input className="input-field" placeholder="Search user, entity, action..." value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
          <button type="submit" className="btn-primary">Filter</button>
        </form>
      )}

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
            { key: 'CollegeName', header: 'College', render: (r) => r.CollegeCode || r.CollegeName || 'Global' },
            { key: 'ModuleCode', header: 'Module' },
            { key: 'ActionType', header: 'Action' },
            { key: 'EntityType', header: 'Entity' },
            { key: 'Username', header: 'User', render: (r) => r.Username || r.FullName || '-' },
            { key: 'CreatedAt', header: 'Timestamp', render: (r) => String(r.CreatedAt).slice(0, 19).replace('T', ' ') },
            {
              key: 'details',
              header: 'Details',
              render: (r) => (
                <button type="button" onClick={() => setDetailRow(r)} className="btn-secondary px-2 py-1 text-xs">View</button>
              ),
            },
          ]}
        />
      )}

      {mode !== 'backups' && meta && (
        <div className="flex items-center justify-between text-xs text-slate-600">
          <span>Page {meta.page} of {totalPages} ({meta.total} records)</span>
          <div className="flex gap-2">
            <button type="button" disabled={page <= 1} onClick={() => { const p = page - 1; setPage(p); loadLogs(filters, p); }} className="btn-secondary px-3 py-1 text-xs">Previous</button>
            <button type="button" disabled={page >= totalPages} onClick={() => { const p = page + 1; setPage(p); loadLogs(filters, p); }} className="btn-secondary px-3 py-1 text-xs">Next</button>
          </div>
        </div>
      )}

      {mode === 'backups' && (
        <DataTable
          keyField="BackupId"
          rows={backupRows}
          columns={[
            { key: 'FileName', header: 'Backup File' },
            { key: 'BackupType', header: 'Type' },
            { key: 'SizeBytes', header: 'Size (Bytes)' },
            { key: 'Status', header: 'Status', render: (r) => <StatusBadge status={r.Status} /> },
            { key: 'CreatedAt', header: 'Created', render: (r) => String(r.CreatedAt).slice(0, 19).replace('T', ' ') },
          ]}
        />
      )}

      <Modal open={Boolean(detailRow)} title={`Audit Log #${detailRow?.LogId} — ${detailRow?.ActionType}`} onClose={() => setDetailRow(null)}>
        {detailRow && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-3">
              <div><strong>User:</strong> {detailRow.Username || '-'}</div>
              <div><strong>College:</strong> {detailRow.CollegeName || 'Global'}</div>
              <div><strong>Module:</strong> {detailRow.ModuleCode}</div>
              <div><strong>Entity:</strong> {detailRow.EntityType} ({detailRow.EntityId || '-'})</div>
              <div><strong>IP:</strong> {detailRow.IpAddress || '-'}</div>
              <div><strong>Time:</strong> {String(detailRow.CreatedAt).slice(0, 19).replace('T', ' ')}</div>
            </div>
            {detailRow.OldValuesJson && (
              <div>
                <div className="mb-1 font-semibold text-slate-600">Previous Values</div>
                <pre className="max-h-40 overflow-auto rounded bg-slate-900 p-3 text-[11px] text-slate-100">{detailRow.OldValuesJson}</pre>
              </div>
            )}
            {detailRow.NewValuesJson && (
              <div>
                <div className="mb-1 font-semibold text-slate-600">New Values</div>
                <pre className="max-h-40 overflow-auto rounded bg-slate-900 p-3 text-[11px] text-slate-100">{detailRow.NewValuesJson}</pre>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
