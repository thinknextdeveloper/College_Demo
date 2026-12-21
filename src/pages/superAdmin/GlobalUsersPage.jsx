import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Copy,
  FileSpreadsheet,
  History,
  KeyRound,
  LockOpen,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Shield,
  UserPlus,
  Users,
} from 'lucide-react';
import apiClient from '../../services/apiClient';
import { DataTable, Modal, StatusBadge } from '../../components/common/UIPrimitives';
import {
  createGlobalUser,
  fetchGlobalUserFilterOptions,
  fetchGlobalUsers,
  resetGlobalUserPassword,
  updateGlobalUser,
  updateGlobalUserStatus,
} from '../../redux/slices/superAdminSlice';
import { extractApiError } from '../../redux/thunkHelper';

const INITIAL_FILTERS = {
  collegeId: '',
  userType: '',
  roleId: '',
  departmentId: '',
  courseId: '',
  sessionId: '',
  batchId: '',
  status: '',
  search: '',
};

const INITIAL_CREATE_FORM = {
  collegeId: '',
  userType: 'STAFF',
  roleId: '',
  departmentId: '',
  staffId: '',
  staffCode: '',
  designation: '',
  studentId: '',
  fullName: '',
  username: '',
  email: '',
  phone: '',
};

function OneTimeCredentialsBanner({ banner, onDismiss }) {
  const [copied, setCopied] = useState(false);
  if (!banner?.temporaryPassword) return null;

  const copyText = [
    banner.collegeCode ? `College Code: ${banner.collegeCode}` : null,
    `Username: ${banner.username}`,
    `Temporary Password: ${banner.temporaryPassword}`,
    'Note: Password change is required on first login.',
  ].filter(Boolean).join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(copyText);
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
          <div className="font-semibold">{banner.heading || 'One-Time Temporary Credentials'}</div>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {banner.collegeCode && <span>College Code: <strong className="font-mono">{banner.collegeCode}</strong></span>}
            <span>Username: <strong className="font-mono">{banner.username}</strong></span>
            <span>Temporary Password: <strong className="font-mono">{banner.temporaryPassword}</strong></span>
          </div>
          <div className="text-[11px] text-emerald-700">
            First-login password change is mandatory. Shown only once.
            {banner.emailStatus ? ` Email delivery: ${banner.emailStatus}.` : ''}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={handleCopy} className="btn-secondary px-2.5 py-1 text-xs">
            <Copy className="h-3.5 w-3.5" /> {copied ? 'Copied' : 'Copy'}
          </button>
          <button type="button" onClick={onDismiss} className="text-xs font-medium text-emerald-700 hover:underline">
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}

function StudentBulkLoginTab({ colleges }) {
  const [collegeId, setCollegeId] = useState('');
  const [opts, setOpts] = useState({ sessions: [], batches: [], admissionBatches: [], courses: [], departments: [] });
  const [filters, setFilters] = useState({ sessionId: '', batchId: '', admissionBatch: '', courseId: '', departmentId: '', loginStatus: '', search: '' });
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [sendEmails, setSendEmails] = useState(true);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(null);
  const [report, setReport] = useState(null);

  useEffect(() => () => {
    setReport(null);
    setPreview(null);
  }, []);

  const loadCollegeMeta = useCallback(async (cid) => {
    if (!cid) return;
    try {
      const res = await apiClient.get('/super-admin/users/filter-options', { params: { collegeId: cid } });
      const d = res.data.data || {};
      setOpts({
        sessions: d.sessions || [],
        batches: d.batches || [],
        admissionBatches: d.admissionBatches || [],
        courses: d.courses || [],
        departments: d.departments || [],
      });
    } catch (err) {
      setError(extractApiError(err, 'Failed to load college filters'));
    }
  }, []);

  const loadStudents = useCallback(async (cid = collegeId, activeFilters = filters) => {
    if (!cid) {
      setRows([]);
      setTotal(0);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const params = { limit: 50 };
      Object.entries(activeFilters).forEach(([k, v]) => { if (v) params[k] = v; });
      const res = await apiClient.get(`/super-admin/colleges/${cid}/student-logins`, { params });
      setRows(res.data.data || []);
      setTotal(res.data.meta?.total || 0);
      setSelectedIds([]);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load student login records'));
    } finally {
      setLoading(false);
    }
  }, [collegeId, filters]);

  const handleCollegeChange = (cid) => {
    setCollegeId(cid);
    const empty = { sessionId: '', batchId: '', admissionBatch: '', courseId: '', departmentId: '', loginStatus: '', search: '' };
    setFilters(empty);
    setReport(null);
    setPreview(null);
    setSelectedIds([]);
    if (cid) {
      loadCollegeMeta(cid);
      loadStudents(cid, empty);
    } else {
      setRows([]);
      setTotal(0);
    }
  };

  const openPreview = async (operationType, mode) => {
    if (!collegeId) return;
    setError('');
    try {
      const res = await apiClient.post(`/super-admin/colleges/${collegeId}/student-logins/preview`, {
        mode,
        operationType,
        filters,
        studentIds: mode === 'SELECTED' ? selectedIds : [],
      });
      setPreview({ ...res.data.data, mode, operationType });
    } catch (err) {
      setError(extractApiError(err, 'Failed to preview bulk student login operation'));
    }
  };

  const confirmBulk = async () => {
    if (!preview || !collegeId) return;
    setRunning(true);
    setError('');
    try {
      const endpoint = preview.operationType === 'RESET_PASSWORD' ? 'bulk-reset' : 'bulk-generate';
      const res = await apiClient.post(`/super-admin/colleges/${collegeId}/student-logins/${endpoint}`, {
        mode: preview.mode,
        filters,
        studentIds: preview.mode === 'SELECTED' ? selectedIds : [],
        sendEmails,
      });
      setReport({ ...res.data.data, message: res.data.message });
      setPreview(null);
      loadStudents();
    } catch (err) {
      setError(extractApiError(err, 'Bulk operation failed'));
    } finally {
      setRunning(false);
    }
  };

  const handleExportExcel = async () => {
    if (!report?.credentials?.length || !collegeId) return;
    try {
      const res = await apiClient.post(
        `/super-admin/colleges/${collegeId}/student-logins/export-excel`,
        { credentials: report.credentials },
        { responseType: 'blob' }
      );
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `student-credentials-college-${collegeId}.xlsx`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(extractApiError(err, 'Failed to export Excel report'));
    }
  };

  const allSelected = rows.length > 0 && selectedIds.length === rows.length;

  return (
    <div className="space-y-4">
      <div className="card p-4 space-y-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select className="input-field" value={collegeId} onChange={(e) => handleCollegeChange(e.target.value)}>
            <option value="">Select College *</option>
            {colleges.map((c) => (
              <option key={c.CollegeId} value={c.CollegeId}>{c.CollegeCode} — {c.Name}</option>
            ))}
          </select>
          <select className="input-field" disabled={!collegeId} value={filters.sessionId} onChange={(e) => setFilters({ ...filters, sessionId: e.target.value })}>
            <option value="">All Sessions</option>
            {opts.sessions.map((s) => <option key={s.SessionId} value={s.SessionId}>{s.SessionName}</option>)}
          </select>
          <select className="input-field" disabled={!collegeId} value={filters.batchId} onChange={(e) => setFilters({ ...filters, batchId: e.target.value })}>
            <option value="">All Batches</option>
            {opts.batches.map((b) => <option key={b.BatchId} value={b.BatchId}>{b.BatchName}</option>)}
          </select>
          <select className="input-field" disabled={!collegeId} value={filters.courseId} onChange={(e) => setFilters({ ...filters, courseId: e.target.value })}>
            <option value="">All Courses</option>
            {opts.courses.map((c) => <option key={c.CourseId} value={c.CourseId}>{c.CourseName}</option>)}
          </select>
          <select className="input-field" disabled={!collegeId} value={filters.departmentId} onChange={(e) => setFilters({ ...filters, departmentId: e.target.value })}>
            <option value="">All Departments</option>
            {opts.departments.map((d) => <option key={d.DepartmentId} value={d.DepartmentId}>{d.DepartmentName}</option>)}
          </select>
          <select className="input-field" disabled={!collegeId} value={filters.loginStatus} onChange={(e) => setFilters({ ...filters, loginStatus: e.target.value })}>
            <option value="">All Login Statuses</option>
            <option value="NOT_CREATED">Without Login</option>
            <option value="CREATED">With Login</option>
          </select>
          <input
            className="input-field"
            disabled={!collegeId}
            placeholder="Search student / admission / roll..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
          <button type="button" disabled={!collegeId || loading} onClick={() => loadStudents()} className="btn-secondary">
            <Search className="h-4 w-4" /> Apply Filters
          </button>
        </div>

        {collegeId && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <span className="text-xs text-slate-600">{total} students matched • {selectedIds.length} selected</span>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={!selectedIds.length} onClick={() => openPreview('GENERATE', 'SELECTED')} className="btn-primary px-3 py-1.5 text-xs">
                <UserPlus className="h-3.5 w-3.5" /> Generate (Selected)
              </button>
              <button type="button" onClick={() => openPreview('GENERATE', 'FILTERED')} className="btn-secondary px-3 py-1.5 text-xs">
                <UserPlus className="h-3.5 w-3.5" /> Generate (Filtered)
              </button>
              <button type="button" disabled={!selectedIds.length} onClick={() => openPreview('RESET_PASSWORD', 'SELECTED')} className="btn-secondary px-3 py-1.5 text-xs">
                <KeyRound className="h-3.5 w-3.5" /> Reset Pwd (Selected)
              </button>
              <button type="button" onClick={() => openPreview('RESET_PASSWORD', 'FILTERED')} className="btn-secondary px-3 py-1.5 text-xs">
                <KeyRound className="h-3.5 w-3.5" /> Reset Pwd (Filtered)
              </button>
            </div>
          </div>
        )}
      </div>

      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</div>}

      {report && (
        <div className="card p-4 space-y-3 border border-emerald-200 bg-emerald-50/40">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-semibold text-emerald-900">{report.message}</div>
            <div className="flex gap-2">
              {report.credentials?.length > 0 && (
                <button type="button" onClick={handleExportExcel} className="btn-secondary px-2.5 py-1 text-xs">
                  <FileSpreadsheet className="h-3.5 w-3.5" /> Export Excel
                </button>
              )}
              <button type="button" onClick={() => setReport(null)} className="text-xs font-medium text-emerald-700 hover:underline">Clear</button>
            </div>
          </div>
          {report.credentials?.length > 0 && (
            <DataTable
              keyField="studentId"
              rows={report.credentials}
              columns={[
                { key: 'studentName', header: 'Student' },
                { key: 'admissionNo', header: 'Admission No' },
                { key: 'username', header: 'Username' },
                { key: 'temporaryPassword', header: 'Temp Password (One-Time)' },
                { key: 'emailStatus', header: 'Email' },
              ]}
            />
          )}
        </div>
      )}

      {!collegeId ? (
        <div className="card p-8 text-center text-sm text-slate-500">
          Select a college above to manage bulk student login creation and password resets (reuses the existing Student Bulk Login engine).
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={(e) => setSelectedIds(e.target.checked ? rows.map((r) => r.StudentId) : [])}
                    />
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Student</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Course / Batch</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Username</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Login Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {loading ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Loading students...</td></tr>
                ) : rows.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No students found for selected filters.</td></tr>
                ) : rows.map((s) => (
                  <tr key={s.StudentId} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(s.StudentId)}
                        onChange={(e) => setSelectedIds((prev) => e.target.checked ? [...prev, s.StudentId] : prev.filter((id) => id !== s.StudentId))}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{s.StudentName}</div>
                      <div className="text-xs text-slate-500">{s.AdmissionNo} {s.RollNo ? `• Roll: ${s.RollNo}` : ''}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <div>{s.CourseName || '-'}</div>
                      <div className="text-slate-400">{s.SessionName || '-'} {s.AdmissionBatch ? `• ${s.AdmissionBatch}` : ''}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">{s.Username || '-'}</td>
                    <td className="px-4 py-3"><StatusBadge status={s.UserId ? 'CREATED' : 'NOT_CREATED'} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={Boolean(preview)} title={`Confirm ${preview?.operationType === 'RESET_PASSWORD' ? 'Bulk Password Reset' : 'Bulk Login Generation'}`} onClose={() => setPreview(null)}>
        {preview && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg bg-slate-50 p-3"><div className="text-xs text-slate-500">Matched</div><div className="text-lg font-bold">{preview.totalMatched}</div></div>
              <div className="rounded-lg bg-slate-50 p-3"><div className="text-xs text-slate-500">With Login</div><div className="text-lg font-bold">{preview.existingLogins}</div></div>
              <div className="rounded-lg bg-slate-50 p-3"><div className="text-xs text-slate-500">Without Login</div><div className="text-lg font-bold">{preview.withoutLogins}</div></div>
              <div className="rounded-lg bg-brand-50 p-3"><div className="text-xs text-brand-700">Eligible</div><div className="text-lg font-bold text-brand-800">{preview.eligibleForAction}</div></div>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input type="checkbox" checked={sendEmails} onChange={(e) => setSendEmails(e.target.checked)} />
              Send branded credential email asynchronously (Email Only)
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPreview(null)} className="btn-secondary">Cancel</button>
              <button type="button" disabled={running || !preview.eligibleForAction} onClick={confirmBulk} className="btn-primary">
                {running ? 'Processing...' : 'Confirm & Execute'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default function GlobalUsersPage() {
  const dispatch = useDispatch();
  const { globalUsers: rows, globalUsersMeta: meta, userFilterOptions: opts, actionStatus } = useSelector((state) => state.superAdmin);
  const busy = actionStatus === 'loading';

  const [tab, setTab] = useState('users'); // 'users' | 'studentBulk'
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const limit = 25;

  const [banner, setBanner] = useState(null);
  const [pageError, setPageError] = useState('');
  const [modalError, setModalError] = useState('');

  const [openCreate, setOpenCreate] = useState(false);
  const [createForm, setCreateForm] = useState(INITIAL_CREATE_FORM);
  const [createOpts, setCreateOpts] = useState({ roles: [], departments: [], unlinkedStaff: [], unlinkedStudents: [] });

  const [editingUser, setEditingUser] = useState(null);
  const [editForm, setEditForm] = useState({ fullName: '', username: '', email: '', phone: '', roleId: '', departmentId: '' });
  const [editOpts, setEditOpts] = useState({ roles: [], departments: [] });

  const [sessionModalUser, setSessionModalUser] = useState(null);
  const [sessionTab, setSessionTab] = useState('sessions');
  const [activeSessions, setActiveSessions] = useState([]);
  const [userLoginHistory, setUserLoginHistory] = useState([]);

  const [rbacUser, setRbacUser] = useState(null);
  const [permCatalog, setPermCatalog] = useState([]);
  const [userOverrides, setUserOverrides] = useState({});
  const [rbacRemarks, setRbacRemarks] = useState('');

  const loadUsers = useCallback(async (nextFilters = filters, nextPage = page) => {
    setPageError('');
    try {
      await dispatch(fetchGlobalUsers({ ...nextFilters, page: nextPage, limit })).unwrap();
    } catch (err) {
      setPageError(String(err || 'Failed to load users'));
    }
  }, [dispatch, filters, page]);

  useEffect(() => {
    dispatch(fetchGlobalUserFilterOptions(filters.collegeId || null));
  }, [dispatch, filters.collegeId]);

  useEffect(() => {
    loadUsers(filters, page);
  }, [page]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleApplyFilters = (e) => {
    if (e) e.preventDefault();
    setPage(1);
    loadUsers(filters, 1);
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
    setPage(1);
    loadUsers(INITIAL_FILTERS, 1);
  };

  const loadCreateCollegeOptions = async (collegeId) => {
    if (!collegeId) {
      setCreateOpts({ roles: [], departments: [], unlinkedStaff: [], unlinkedStudents: [] });
      return;
    }
    try {
      const res = await apiClient.get('/super-admin/users/filter-options', { params: { collegeId } });
      const d = res.data.data || {};
      setCreateOpts({
        roles: (d.roles || []).filter((r) => r.RoleCode !== 'SUPER_ADMIN'),
        departments: d.departments || [],
        unlinkedStaff: d.unlinkedStaff || [],
        unlinkedStudents: d.unlinkedStudents || [],
      });
    } catch (err) {
      setModalError(extractApiError(err, 'Failed to load college options'));
    }
  };

  const openCreateModal = () => {
    setModalError('');
    const nextCollegeId = filters.collegeId || '';
    setCreateForm({ ...INITIAL_CREATE_FORM, collegeId: nextCollegeId });
    setOpenCreate(true);
    if (nextCollegeId) loadCreateCollegeOptions(nextCollegeId);
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setModalError('');
    try {
      const payload = {
        collegeId: Number(createForm.collegeId),
        userType: createForm.userType,
        roleId: createForm.roleId ? Number(createForm.roleId) : null,
        departmentId: createForm.departmentId ? Number(createForm.departmentId) : null,
        staffId: createForm.staffId ? Number(createForm.staffId) : null,
        staffCode: createForm.staffCode || null,
        designation: createForm.designation || null,
        studentId: createForm.studentId ? Number(createForm.studentId) : null,
        fullName: createForm.fullName,
        username: createForm.username,
        email: createForm.email || null,
        phone: createForm.phone || null,
      };
      const res = await dispatch(createGlobalUser(payload)).unwrap();
      const col = opts.colleges.find((c) => c.CollegeId === Number(createForm.collegeId));
      setBanner({
        heading: `User "${res.Username}" (${res.UserType}) created`,
        collegeCode: col?.CollegeCode || null,
        username: res.Username,
        temporaryPassword: res.temporaryPassword,
        emailStatus: res?.emailDelivery?.status || null,
      });
      setOpenCreate(false);
      loadUsers();
    } catch (err) {
      setModalError(String(err || 'Failed to create user'));
    }
  };

  const openEditModal = async (user) => {
    setModalError('');
    setEditingUser(user);
    setEditForm({
      fullName: user.FullName || '',
      username: user.Username || '',
      email: user.Email || '',
      phone: user.Phone || '',
      roleId: user.RoleId ? String(user.RoleId) : '',
      departmentId: user.DepartmentId ? String(user.DepartmentId) : '',
    });
    try {
      const res = await apiClient.get('/super-admin/users/filter-options', { params: { collegeId: user.CollegeId || undefined } });
      const d = res.data.data || {};
      setEditOpts({
        roles: user.UserType === 'SUPER_ADMIN'
          ? (d.roles || []).filter((r) => r.RoleCode === 'SUPER_ADMIN')
          : (d.roles || []).filter((r) => r.RoleCode !== 'SUPER_ADMIN'),
        departments: d.departments || [],
      });
    } catch (err) {
      setModalError(extractApiError(err, 'Failed to load role options'));
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    setModalError('');
    try {
      await dispatch(
        updateGlobalUser({
          userId: editingUser.UserId,
          payload: {
            fullName: editForm.fullName,
            username: editForm.username,
            email: editForm.email || null,
            phone: editForm.phone || null,
            roleId: editForm.roleId ? Number(editForm.roleId) : null,
            departmentId: editForm.departmentId ? Number(editForm.departmentId) : null,
          },
        })
      ).unwrap();
      setEditingUser(null);
      loadUsers();
    } catch (err) {
      setModalError(String(err || 'Failed to update user'));
    }
  };

  const handleStatusAction = async (user, action) => {
    setPageError('');
    try {
      await dispatch(updateGlobalUserStatus({ userId: user.UserId, payload: { action } })).unwrap();
      loadUsers();
    } catch (err) {
      setPageError(String(err || 'Failed to update user status'));
    }
  };

  const handleResetPassword = async (user) => {
    setPageError('');
    try {
      const data = await dispatch(resetGlobalUserPassword(user.UserId)).unwrap();
      setBanner({
        heading: `Password reset for "${user.Username}" (${data.sessionsRevoked || 0} active session(s) revoked)`,
        collegeCode: user.CollegeCode || 'Global / Super Admin',
        username: data.username || user.Username,
        temporaryPassword: data.temporaryPassword,
        emailStatus: data?.emailDelivery?.status || null,
      });
      loadUsers();
    } catch (err) {
      setPageError(String(err || 'Failed to reset user password'));
    }
  };

  const openSessionsModal = async (user) => {
    setModalError('');
    setSessionModalUser(user);
    setSessionTab('sessions');
    try {
      const [sRes, hRes] = await Promise.all([
        apiClient.get(`/super-admin/users/${user.UserId}/sessions`),
        apiClient.get(`/super-admin/users/${user.UserId}/login-history`, { params: { limit: 25 } }),
      ]);
      setActiveSessions(sRes.data.data || []);
      setUserLoginHistory(hRes.data.data || []);
    } catch (err) {
      setModalError(extractApiError(err, 'Failed to load sessions & login history'));
    }
  };

  const handleRevokeSession = async (sessionId) => {
    if (!sessionModalUser) return;
    setModalError('');
    try {
      await apiClient.delete(`/super-admin/users/${sessionModalUser.UserId}/sessions/${sessionId}`);
      const sRes = await apiClient.get(`/super-admin/users/${sessionModalUser.UserId}/sessions`);
      setActiveSessions(sRes.data.data || []);
      loadUsers();
    } catch (err) {
      setModalError(extractApiError(err, 'Failed to revoke session'));
    }
  };

  const handleRevokeAllSessions = async () => {
    if (!sessionModalUser) return;
    setModalError('');
    try {
      await apiClient.delete(`/super-admin/users/${sessionModalUser.UserId}/sessions`);
      setActiveSessions([]);
      loadUsers();
    } catch (err) {
      setModalError(extractApiError(err, 'Failed to revoke all sessions'));
    }
  };

  const openRbacModal = async (user) => {
    setModalError('');
    setRbacRemarks('');
    setRbacUser(user);
    try {
      const [catRes, ovRes] = await Promise.all([
        apiClient.get('/super-admin/roles/permissions-catalog'),
        apiClient.get(`/super-admin/users/${user.UserId}/permissions`),
      ]);
      const cat = (catRes.data.data || []).filter((p) => p.ModuleCode !== 'SUPER_ADMIN');
      setPermCatalog(cat);
      const map = {};
      (ovRes.data.data || []).forEach((ov) => {
        map[ov.PermissionId] = ov.Effect; // 'ALLOW' | 'DENY'
      });
      setUserOverrides(map);
    } catch (err) {
      setModalError(extractApiError(err, 'Failed to load user RBAC permissions'));
    }
  };

  const handleSaveOverrides = async () => {
    if (!rbacUser) return;
    setModalError('');
    try {
      const overrides = Object.entries(userOverrides)
        .filter(([, effect]) => effect === 'ALLOW' || effect === 'DENY')
        .map(([permissionId, effect]) => ({ permissionId: Number(permissionId), effect }));
      await apiClient.put(`/super-admin/users/${rbacUser.UserId}/permissions`, {
        overrides,
        remarks: rbacRemarks || 'Updated via Super Admin Global User Management',
      });
      setRbacUser(null);
    } catch (err) {
      setModalError(extractApiError(err, 'Failed to save RBAC overrides'));
    }
  };

  const totalPages = meta?.totalPages || 1;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Global User Management</h2>
          <p className="text-sm text-slate-500">Manage College Admins, HODs, Staff, and Students across all colleges with RBAC, sessions, and audit logging</p>
        </div>
        {tab === 'users' && (
          <button type="button" onClick={openCreateModal} className="btn-primary">
            <Plus className="h-4 w-4" /> Create User
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setTab('users')}
          className={`flex items-center gap-1.5 border-b-2 px-4 py-2 text-sm font-medium ${tab === 'users' ? 'border-brand-700 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
        >
          <Users className="h-4 w-4" /> All Users
        </button>
        <button
          type="button"
          onClick={() => setTab('studentBulk')}
          className={`flex items-center gap-1.5 border-b-2 px-4 py-2 text-sm font-medium ${tab === 'studentBulk' ? 'border-brand-700 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
        >
          <UserPlus className="h-4 w-4" /> Student Bulk Login
        </button>
      </div>

      {tab === 'studentBulk' ? (
        <StudentBulkLoginTab colleges={opts.colleges || []} />
      ) : (
        <div className="space-y-4">
          {pageError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{pageError}</div>
          )}
          <OneTimeCredentialsBanner banner={banner} onDismiss={() => setBanner(null)} />

          {/* Filter Bar */}
          <form onSubmit={handleApplyFilters} className="card p-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <select className="input-field" value={filters.collegeId} onChange={(e) => setFilters({ ...filters, collegeId: e.target.value, departmentId: '', courseId: '', sessionId: '', batchId: '' })}>
                <option value="">All Colleges</option>
                {(opts.colleges || []).map((c) => <option key={c.CollegeId} value={c.CollegeId}>{c.CollegeCode} — {c.Name}</option>)}
              </select>
              <select className="input-field" value={filters.userType} onChange={(e) => setFilters({ ...filters, userType: e.target.value })}>
                <option value="">All User Types</option>
                <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                <option value="COLLEGE_ADMIN">COLLEGE_ADMIN</option>
                <option value="HOD">HOD</option>
                <option value="STAFF">STAFF</option>
                <option value="STUDENT">STUDENT</option>
                <option value="CUSTOM">CUSTOM</option>
              </select>
              <select className="input-field" value={filters.roleId} onChange={(e) => setFilters({ ...filters, roleId: e.target.value })}>
                <option value="">All Roles</option>
                {(opts.roles || []).map((r) => <option key={r.RoleId} value={r.RoleId}>{r.RoleName}</option>)}
              </select>
              <select className="input-field" value={filters.departmentId} onChange={(e) => setFilters({ ...filters, departmentId: e.target.value })}>
                <option value="">All Departments</option>
                {(opts.departments || []).map((d) => <option key={d.DepartmentId} value={d.DepartmentId}>{d.DepartmentName}</option>)}
              </select>
              <select className="input-field" value={filters.courseId} onChange={(e) => setFilters({ ...filters, courseId: e.target.value })}>
                <option value="">All Courses</option>
                {(opts.courses || []).map((c) => <option key={c.CourseId} value={c.CourseId}>{c.CourseName}</option>)}
              </select>
              <select className="input-field" value={filters.sessionId} onChange={(e) => setFilters({ ...filters, sessionId: e.target.value })}>
                <option value="">All Sessions</option>
                {(opts.sessions || []).map((s) => <option key={s.SessionId} value={s.SessionId}>{s.SessionName}</option>)}
              </select>
              <select className="input-field" value={filters.batchId} onChange={(e) => setFilters({ ...filters, batchId: e.target.value })}>
                <option value="">All Batches</option>
                {(opts.batches || []).map((b) => <option key={b.BatchId} value={b.BatchId}>{b.BatchName}</option>)}
              </select>
              <select className="input-field" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
                <option value="">All Statuses</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
                <option value="LOCKED">LOCKED</option>
              </select>
              <input
                className="input-field"
                placeholder="Search name, username, email, ID..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              />
              <div className="flex gap-2">
                <button type="submit" className="btn-primary flex-1 px-3 py-2 text-xs">
                  <Search className="h-3.5 w-3.5" /> Filter
                </button>
                <button type="button" onClick={handleResetFilters} className="btn-secondary px-3 py-2 text-xs">
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </form>

          {/* Users Table */}
          <DataTable
            keyField="UserId"
            rows={rows}
            columns={[
              {
                key: 'FullName',
                header: 'User',
                render: (r) => (
                  <div>
                    <div className="font-medium text-slate-900">{r.FullName}</div>
                    <div className="font-mono text-xs text-slate-500">{r.Username}</div>
                    <div className="text-[11px] text-slate-400">{r.Email || '-'}</div>
                  </div>
                ),
              },
              {
                key: 'CollegeName',
                header: 'College / Profile',
                render: (r) => (
                  <div className="text-xs">
                    <div className="font-medium text-slate-800">{r.CollegeCode ? `${r.CollegeCode} — ${r.CollegeName}` : 'Platform Global'}</div>
                    {r.StaffCode && <div className="text-slate-500">Staff: {r.StaffCode}</div>}
                    {r.AdmissionNo && <div className="text-slate-500">Adm: {r.AdmissionNo} {r.RollNo ? `• Roll: ${r.RollNo}` : ''}</div>}
                  </div>
                ),
              },
              {
                key: 'RoleName',
                header: 'Role / Dept',
                render: (r) => (
                  <div className="text-xs">
                    <div className="font-medium text-slate-800">{r.RoleName || r.UserType}</div>
                    <div className="text-slate-500">{r.UserType}{r.DepartmentName ? ` • ${r.DepartmentName}` : ''}</div>
                    {r.CourseName && (
                      <div className="text-slate-400">{r.CourseName}{r.SessionName ? ` • ${r.SessionName}` : ''}{r.BatchName ? ` • ${r.BatchName}` : ''}</div>
                    )}
                  </div>
                ),
              },
              {
                key: 'IsActive',
                header: 'Status',
                render: (r) => (
                  <div className="space-y-1 text-xs">
                    <StatusBadge status={r.IsLocked ? 'BLOCKED' : r.IsActive ? 'ACTIVE' : 'INACTIVE'} />
                    {Boolean(r.IsLocked) && <div className="text-[10px] font-medium text-rose-700">Account Locked</div>}
                    {Boolean(r.MustChangePassword) && <div className="text-[10px] font-medium text-amber-700">Pwd change pending</div>}
                    <div className="text-[10px] text-slate-500">{r.ActiveSessionCount || 0} active session(s)</div>
                  </div>
                ),
              },
              {
                key: 'actions',
                header: 'Actions',
                render: (r) => (
                  <div className="flex flex-wrap gap-1.5">
                    <button type="button" onClick={() => openEditModal(r)} className="btn-secondary px-2 py-1 text-xs">
                      <Pencil className="h-3 w-3" /> Edit
                    </button>
                    <button type="button" onClick={() => handleResetPassword(r)} className="btn-secondary px-2 py-1 text-xs">
                      <KeyRound className="h-3 w-3" /> Reset Pwd
                    </button>
                    {Boolean(r.IsLocked) && (
                      <button type="button" onClick={() => handleStatusAction(r, 'UNLOCK')} className="btn-secondary px-2 py-1 text-xs">
                        <LockOpen className="h-3 w-3" /> Unlock
                      </button>
                    )}
                    {r.UserType !== 'SUPER_ADMIN' && (
                      <button
                        type="button"
                        onClick={() => handleStatusAction(r, r.IsActive ? 'DEACTIVATE' : 'ACTIVATE')}
                        className="btn-secondary px-2 py-1 text-xs"
                      >
                        {r.IsActive ? 'Deactivate' : 'Activate'}
                      </button>
                    )}
                    <button type="button" onClick={() => openSessionsModal(r)} className="btn-secondary px-2 py-1 text-xs">
                      <History className="h-3 w-3" /> Sessions
                    </button>
                    {r.UserType !== 'SUPER_ADMIN' && (
                      <button type="button" onClick={() => openRbacModal(r)} className="btn-secondary px-2 py-1 text-xs">
                        <Shield className="h-3 w-3" /> RBAC
                      </button>
                    )}
                  </div>
                ),
              },
            ]}
          />

          {/* Pagination */}
          {meta && (
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Showing page {meta.page} of {totalPages} ({meta.total} total users)</span>
              <div className="flex gap-2">
                <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="btn-secondary px-3 py-1 text-xs">Previous</button>
                <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="btn-secondary px-3 py-1 text-xs">Next</button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create User Modal */}
      <Modal open={openCreate} title="Create User Account" onClose={() => setOpenCreate(false)} maxWidth="max-w-3xl">
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          {modalError && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{modalError}</div>}
          <div className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-800">
            A secure temporary password is auto-generated and bcrypt-hashed. Password change is mandatory on first login.
            Credentials are sent via Email Only if SMTP is configured.
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <select
              className="input-field"
              required
              value={createForm.collegeId}
              onChange={(e) => {
                setCreateForm({ ...createForm, collegeId: e.target.value, roleId: '', departmentId: '', staffId: '', studentId: '' });
                loadCreateCollegeOptions(e.target.value);
              }}
            >
              <option value="">Select College *</option>
              {(opts.colleges || []).map((c) => <option key={c.CollegeId} value={c.CollegeId}>{c.CollegeCode} — {c.Name}</option>)}
            </select>
            <select
              className="input-field"
              value={createForm.userType}
              onChange={(e) => setCreateForm({ ...createForm, userType: e.target.value, roleId: '', staffId: '', studentId: '' })}
            >
              <option value="COLLEGE_ADMIN">COLLEGE_ADMIN</option>
              <option value="HOD">HOD</option>
              <option value="STAFF">STAFF</option>
              <option value="STUDENT">STUDENT (Link to Existing Profile)</option>
              <option value="CUSTOM">CUSTOM</option>
            </select>

            <select className="input-field" value={createForm.roleId} onChange={(e) => setCreateForm({ ...createForm, roleId: e.target.value })}>
              <option value="">Default Role for {createForm.userType}</option>
              {createOpts.roles.map((r) => <option key={r.RoleId} value={r.RoleId}>{r.RoleName}</option>)}
            </select>

            <select className="input-field" value={createForm.departmentId} onChange={(e) => setCreateForm({ ...createForm, departmentId: e.target.value })}>
              <option value="">No Department</option>
              {createOpts.departments.map((d) => <option key={d.DepartmentId} value={d.DepartmentId}>{d.DepartmentName}</option>)}
            </select>

            {(createForm.userType === 'STAFF' || createForm.userType === 'HOD') && (
              <>
                <select
                  className="input-field sm:col-span-2"
                  value={createForm.staffId}
                  onChange={(e) => {
                    const st = createOpts.unlinkedStaff.find((x) => String(x.StaffId) === e.target.value);
                    setCreateForm({
                      ...createForm,
                      staffId: e.target.value,
                      fullName: st?.FullName || createForm.fullName,
                      email: st?.Email || createForm.email,
                      phone: st?.Phone || createForm.phone,
                      departmentId: st?.DepartmentId ? String(st.DepartmentId) : createForm.departmentId,
                    });
                  }}
                >
                  <option value="">Create New Linked Staff Profile (or pick existing unlinked staff)</option>
                  {createOpts.unlinkedStaff.map((st) => (
                    <option key={st.StaffId} value={st.StaffId}>{st.StaffCode} — {st.FullName}</option>
                  ))}
                </select>
                {!createForm.staffId && (
                  <>
                    <input className="input-field" placeholder="Staff Code (optional, auto-generated)" value={createForm.staffCode} onChange={(e) => setCreateForm({ ...createForm, staffCode: e.target.value })} />
                    <input className="input-field" placeholder="Designation (e.g. Assistant Professor)" value={createForm.designation} onChange={(e) => setCreateForm({ ...createForm, designation: e.target.value })} />
                  </>
                )}
              </>
            )}

            {createForm.userType === 'STUDENT' && (
              <select
                className="input-field sm:col-span-2"
                required
                value={createForm.studentId}
                onChange={(e) => {
                  const stu = createOpts.unlinkedStudents.find((x) => String(x.StudentId) === e.target.value);
                  setCreateForm({
                    ...createForm,
                    studentId: e.target.value,
                    fullName: stu?.StudentName || createForm.fullName,
                    email: stu?.Email || createForm.email,
                    phone: stu?.MobileNumber || createForm.phone,
                    departmentId: stu?.DepartmentId ? String(stu.DepartmentId) : createForm.departmentId,
                  });
                }}
              >
                <option value="">Select Existing Unlinked Student Profile *</option>
                {createOpts.unlinkedStudents.map((stu) => (
                  <option key={stu.StudentId} value={stu.StudentId}>{stu.AdmissionNo} — {stu.StudentName}</option>
                ))}
              </select>
            )}

            <input className="input-field" placeholder="Full Name *" value={createForm.fullName} onChange={(e) => setCreateForm({ ...createForm, fullName: e.target.value })} required />
            <input className="input-field" placeholder="Username *" minLength={3} value={createForm.username} onChange={(e) => setCreateForm({ ...createForm, username: e.target.value })} required />
            <input type="email" className="input-field" placeholder="Email" value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} />
            <input className="input-field" placeholder="Phone" value={createForm.phone} onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpenCreate(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={busy} className="btn-primary">{busy ? 'Creating...' : 'Create User'}</button>
          </div>
        </form>
      </Modal>

      {/* Edit User Modal */}
      <Modal open={Boolean(editingUser)} title={`Edit User — ${editingUser?.Username}`} onClose={() => setEditingUser(null)}>
        <form onSubmit={handleEditSubmit} className="grid gap-3 sm:grid-cols-2">
          {modalError && <div className="sm:col-span-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{modalError}</div>}
          <input className="input-field" placeholder="Full Name *" value={editForm.fullName} onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })} required />
          <input className="input-field" placeholder="Username *" minLength={3} value={editForm.username} onChange={(e) => setEditForm({ ...editForm, username: e.target.value })} required />
          <input type="email" className="input-field" placeholder="Email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
          <input className="input-field" placeholder="Phone" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
          <select className="input-field" value={editForm.roleId} onChange={(e) => setEditForm({ ...editForm, roleId: e.target.value })}>
            <option value="">Select Role</option>
            {editOpts.roles.map((r) => <option key={r.RoleId} value={r.RoleId}>{r.RoleName}</option>)}
          </select>
          {editingUser?.UserType !== 'SUPER_ADMIN' && (
            <select className="input-field" value={editForm.departmentId} onChange={(e) => setEditForm({ ...editForm, departmentId: e.target.value })}>
              <option value="">No Department</option>
              {editOpts.departments.map((d) => <option key={d.DepartmentId} value={d.DepartmentId}>{d.DepartmentName}</option>)}
            </select>
          )}
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditingUser(null)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={busy} className="btn-primary">{busy ? 'Saving...' : 'Save Changes'}</button>
          </div>
        </form>
      </Modal>

      {/* Sessions & Login History Modal */}
      <Modal
        open={Boolean(sessionModalUser)}
        title={`Sessions & Login History — ${sessionModalUser?.Username}`}
        onClose={() => setSessionModalUser(null)}
        maxWidth="max-w-4xl"
      >
        <div className="space-y-4">
          {modalError && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{modalError}</div>}
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <div className="flex gap-2">
              <button type="button" onClick={() => setSessionTab('sessions')} className={`rounded px-3 py-1 text-xs font-medium ${sessionTab === 'sessions' ? 'bg-brand-50 text-brand-700' : 'text-slate-600'}`}>
                Active Sessions ({activeSessions.length})
              </button>
              <button type="button" onClick={() => setSessionTab('history')} className={`rounded px-3 py-1 text-xs font-medium ${sessionTab === 'history' ? 'bg-brand-50 text-brand-700' : 'text-slate-600'}`}>
                Login History ({userLoginHistory.length})
              </button>
            </div>
            {sessionTab === 'sessions' && activeSessions.length > 0 && (
              <button type="button" onClick={handleRevokeAllSessions} className="btn-secondary px-2.5 py-1 text-xs text-rose-700">
                <LogOut className="h-3.5 w-3.5" /> Revoke All
              </button>
            )}
          </div>

          {sessionTab === 'sessions' ? (
            <DataTable
              keyField="SessionId"
              rows={activeSessions}
              emptyMessage="No active sessions found."
              columns={[
                { key: 'IpAddress', header: 'IP Address' },
                { key: 'UserAgent', header: 'Device / Browser', render: (s) => <span className="line-clamp-1 max-w-xs text-xs">{s.UserAgent || '-'}</span> },
                { key: 'CreatedAt', header: 'Started', render: (s) => String(s.CreatedAt).slice(0, 19).replace('T', ' ') },
                { key: 'ExpiresAt', header: 'Expires', render: (s) => String(s.ExpiresAt).slice(0, 19).replace('T', ' ') },
                {
                  key: 'actions',
                  header: 'Action',
                  render: (s) => (
                    <button type="button" onClick={() => handleRevokeSession(s.SessionId)} className="btn-secondary px-2 py-1 text-xs text-rose-700">
                      Revoke
                    </button>
                  ),
                },
              ]}
            />
          ) : (
            <DataTable
              keyField="LoginHistoryId"
              rows={userLoginHistory}
              emptyMessage="No login history found."
              columns={[
                { key: 'Status', header: 'Status', render: (l) => <StatusBadge status={l.Status} /> },
                { key: 'CollegeCodeAttempted', header: 'College Code' },
                { key: 'FailureReason', header: 'Reason' },
                { key: 'IpAddress', header: 'IP' },
                { key: 'CreatedAt', header: 'Timestamp', render: (l) => String(l.CreatedAt).slice(0, 19).replace('T', ' ') },
              ]}
            />
          )}
        </div>
      </Modal>

      {/* RBAC Permission Overrides Modal */}
      <Modal
        open={Boolean(rbacUser)}
        title={`RBAC Permission Overrides — ${rbacUser?.FullName} (${rbacUser?.RoleName || rbacUser?.UserType})`}
        onClose={() => setRbacUser(null)}
        maxWidth="max-w-4xl"
      >
        <div className="space-y-4">
          {modalError && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{modalError}</div>}
          <p className="text-xs text-slate-500">
            Configure user-level ALLOW / DENY overrides on top of the assigned role using the existing RBAC engine. Leave on “Inherit Role” to keep default role access.
          </p>
          <input
            className="input-field"
            placeholder="Remarks for permission audit history (optional)"
            value={rbacRemarks}
            onChange={(e) => setRbacRemarks(e.target.value)}
          />
          <div className="max-h-96 overflow-y-auto rounded-lg border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-xs">
              <thead className="sticky top-0 bg-slate-50">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold text-slate-600">Module</th>
                  <th className="px-3 py-2 text-left font-semibold text-slate-600">Permission</th>
                  <th className="px-3 py-2 text-left font-semibold text-slate-600">Override</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {permCatalog.map((p) => (
                  <tr key={p.PermissionId}>
                    <td className="px-3 py-2 font-medium text-slate-700">{p.ModuleName}</td>
                    <td className="px-3 py-2 font-mono text-slate-600">{p.PermissionKey}</td>
                    <td className="px-3 py-2">
                      <select
                        className="input-field py-1 text-xs"
                        value={userOverrides[p.PermissionId] || ''}
                        onChange={(e) => setUserOverrides((prev) => ({ ...prev, [p.PermissionId]: e.target.value }))}
                      >
                        <option value="">Inherit Role</option>
                        <option value="ALLOW">ALLOW</option>
                        <option value="DENY">DENY</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRbacUser(null)} className="btn-secondary">Cancel</button>
            <button type="button" onClick={handleSaveOverrides} className="btn-primary">Save Permission Overrides</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
