import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Check, Copy, Eye, EyeOff, KeyRound, Plus, Search, ShieldAlert, Trash2 } from 'lucide-react';
import { DataTable, Modal, StatusBadge } from '../../components/common/UIPrimitives';
import { fetchAcademicUrls } from '../../redux/slices/academicSlice';
import { saveAcademicItem } from '../../redux/slices/academicSlice';
import {
  createStaff,
  createStudent,
  deleteStaff,
  deleteStudent,
  fetchStaff,
  fetchStudents,
  promoteStudent,
  resetStaffPassword,
  restoreStudent,
} from '../../redux/slices/peopleSlice';

const EMPTY_LIST = [];

export function StudentsPage() {
  const dispatch = useDispatch();
  const rows = useSelector((state) => state.people.students);
  const byUrl = useSelector((state) => state.academics.byUrl);
  const batches = byUrl['/college/academic/masters/batches?limit=200'] || EMPTY_LIST;
  const sessions = byUrl['/college/academic/sessions'] || EMPTY_LIST;
  const courses = byUrl['/college/academic/courses'] || EMPTY_LIST;
  const departments = byUrl['/college/academic/departments'] || EMPTY_LIST;
  const classes = byUrl['/college/academic/classes'] || EMPTY_LIST;
  const semesters = byUrl['/college/academic/semesters'] || EMPTY_LIST;
  const sections = byUrl['/college/academic/sections'] || EMPTY_LIST;
  const [batchFilter, setBatchFilter] = useState('');
  const [showDeleted, setShowDeleted] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [stuForm, setStuForm] = useState({ studentName: '', mobileNumber: '', email: '', rollNo: '', courseId: '', departmentId: '', sessionId: '', batchId: '', classId: '', semesterId: '', sectionId: '' });

  const load = () =>
    dispatch(fetchStudents({ showDeleted, ...(batchFilter ? { batchId: batchFilter } : {}) }));

  useEffect(() => {
    load();
  }, [showDeleted, batchFilter, dispatch]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    dispatch(
      fetchAcademicUrls([
        '/college/academic/masters/batches?limit=200',
        '/college/academic/sessions',
        '/college/academic/courses',
        '/college/academic/departments',
        '/college/academic/classes',
        '/college/academic/semesters',
        '/college/academic/sections',
      ])
    );
  }, [dispatch]);

  const createStudentProfile = async (e) => {
    e.preventDefault();
    await dispatch(
      createStudent({
        studentName: stuForm.studentName,
        mobileNumber: stuForm.mobileNumber,
        email: stuForm.email || null,
        rollNo: stuForm.rollNo || null,
        courseId: Number(stuForm.courseId),
        departmentId: stuForm.departmentId ? Number(stuForm.departmentId) : null,
        sessionId: Number(stuForm.sessionId),
        batchId: stuForm.batchId ? Number(stuForm.batchId) : null,
        classId: stuForm.classId ? Number(stuForm.classId) : null,
        semesterId: stuForm.semesterId ? Number(stuForm.semesterId) : null,
        sectionId: stuForm.sectionId ? Number(stuForm.sectionId) : null,
      })
    ).unwrap();
    setCreateOpen(false);
    setStuForm({ studentName: '', mobileNumber: '', email: '', rollNo: '', courseId: '', departmentId: '', sessionId: '', batchId: '', classId: '', semesterId: '', sectionId: '' });
    load();
  };

  const promote = async (student, actionType) => {
    await dispatch(promoteStudent({ studentId: student.StudentId, actionType })).unwrap();
    load();
  };

  const restore = async (studentId) => {
    await dispatch(restoreStudent(studentId)).unwrap();
    load();
  };

  const softDelete = async (studentId) => {
    await dispatch(deleteStudent(studentId)).unwrap();
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-slate-900">Student Management</h2>
        <div className="flex flex-wrap items-center gap-3">
          <select className="input-field w-48" value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)}>
            <option value="">All Batches</option>
            {batches.map((b) => <option key={b.BatchId} value={b.BatchId}>{b.BatchName} ({b.BatchCode})</option>)}
          </select>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <input type="checkbox" checked={showDeleted} onChange={(e) => setShowDeleted(e.target.checked)} />
            Show Soft-Deleted
          </label>
          <button type="button" onClick={() => setCreateOpen(true)} className="btn-primary text-xs">
            <Plus className="h-4 w-4" /> Add Student Profile
          </button>
        </div>
      </div>
      <DataTable
        keyField="StudentId"
        rows={rows}
        columns={[
          { key: 'AdmissionNo', header: 'Admission No' },
          { key: 'RollNo', header: 'Roll No' },
          { key: 'StudentName', header: 'Student Name' },
          { key: 'BatchName', header: 'Batch', render: (r) => r.BatchName || r.AdmissionBatch || '-' },
          { key: 'CourseName', header: 'Course' },
          { key: 'ClassName', header: 'Class' },
          { key: 'LoginStatus', header: 'Login', render: (r) => <StatusBadge status={r.LoginStatus} /> },
          { key: 'Status', header: 'Status', render: (r) => <StatusBadge status={r.Status} /> },
          {
            key: 'actions',
            header: 'Actions',
            render: (r) => showDeleted ? (
              <button onClick={() => restore(r.StudentId)} className="btn-primary px-2.5 py-1 text-xs">Restore</button>
            ) : (
              <div className="flex gap-2">
                <button onClick={() => promote(r, 'ALUMNI')} className="btn-secondary px-2 py-1 text-xs">Mark Alumni</button>
                <button onClick={() => softDelete(r.StudentId)} className="btn-danger px-2 py-1 text-xs">Delete</button>
              </div>
            ),
          },
        ]}
      />
      <Modal open={createOpen} title="Add Batch / Student Profile (Optional Login via Bulk Manager)" onClose={() => setCreateOpen(false)}>
        <form onSubmit={createStudentProfile} className="grid gap-3 text-xs sm:grid-cols-2">
          <input className="input-field" placeholder="Student Name *" required value={stuForm.studentName} onChange={(e) => setStuForm({ ...stuForm, studentName: e.target.value })} />
          <input className="input-field" placeholder="Mobile Number *" required value={stuForm.mobileNumber} onChange={(e) => setStuForm({ ...stuForm, mobileNumber: e.target.value })} />
          <input type="email" className="input-field" placeholder="Email" value={stuForm.email} onChange={(e) => setStuForm({ ...stuForm, email: e.target.value })} />
          <input className="input-field" placeholder="Roll No" value={stuForm.rollNo} onChange={(e) => setStuForm({ ...stuForm, rollNo: e.target.value })} />
          <select className="input-field" required value={stuForm.sessionId} onChange={(e) => setStuForm({ ...stuForm, sessionId: e.target.value })}>
            <option value="">Academic Session *</option>
            {sessions.map((s) => <option key={s.SessionId} value={s.SessionId}>{s.SessionName}</option>)}
          </select>
          <select className="input-field" required value={stuForm.courseId} onChange={(e) => setStuForm({ ...stuForm, courseId: e.target.value })}>
            <option value="">Course *</option>
            {courses.map((c) => <option key={c.CourseId} value={c.CourseId}>{c.CourseName}</option>)}
          </select>
          <select className="input-field" value={stuForm.batchId} onChange={(e) => setStuForm({ ...stuForm, batchId: e.target.value })}>
            <option value="">Batch (Optional)</option>
            {batches.map((b) => <option key={b.BatchId} value={b.BatchId}>{b.BatchName} ({b.BatchCode})</option>)}
          </select>
          <select className="input-field" value={stuForm.departmentId} onChange={(e) => setStuForm({ ...stuForm, departmentId: e.target.value })}>
            <option value="">Department (Optional)</option>
            {departments.map((d) => <option key={d.DepartmentId} value={d.DepartmentId}>{d.DepartmentName}</option>)}
          </select>
          <select className="input-field" value={stuForm.classId} onChange={(e) => setStuForm({ ...stuForm, classId: e.target.value })}>
            <option value="">Class (Optional)</option>
            {classes.map((cl) => <option key={cl.ClassId} value={cl.ClassId}>{cl.ClassName}</option>)}
          </select>
          <select className="input-field" value={stuForm.semesterId} onChange={(e) => setStuForm({ ...stuForm, semesterId: e.target.value })}>
            <option value="">Semester (Optional)</option>
            {semesters.map((sem) => <option key={sem.SemesterId} value={sem.SemesterId}>{sem.SemesterName}</option>)}
          </select>
          <select className="input-field" value={stuForm.sectionId} onChange={(e) => setStuForm({ ...stuForm, sectionId: e.target.value })}>
            <option value="">Section (Optional)</option>
            {sections.map((sec) => <option key={sec.SectionId} value={sec.SectionId}>{sec.ClassName} - {sec.SectionName}</option>)}
          </select>
          <div className="sm:col-span-2 flex justify-end gap-2 border-t pt-3">
            <button type="button" onClick={() => setCreateOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Student Profile</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

const INITIAL_STAFF_FORM = {
  fullName: '',
  designation: '',
  designationId: '',
  facultyTypeId: '',
  facultyCategoryId: '',
  qualification: '',
  departmentId: '',
  phone: '',
  email: '',
  username: '',
  password: '',
  userType: 'STAFF',
};

export function StaffPage() {
  const dispatch = useDispatch();
  const rows = useSelector((state) => state.people.staff);
  const actionStatus = useSelector((state) => state.people.actionStatus);
  const byUrl = useSelector((state) => state.academics.byUrl);
  const depts = byUrl['/college/academic/departments'] || EMPTY_LIST;
  const designations = byUrl['/college/academic/masters/designations?limit=200'] || EMPTY_LIST;
  const facultyTypes = byUrl['/college/academic/masters/faculty-types?limit=200'] || EMPTY_LIST;
  const facultyCategories = byUrl['/college/academic/masters/faculty-categories?limit=200'] || EMPTY_LIST;
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const submitting = actionStatus === 'loading';
  const [formError, setFormError] = useState('');
  const [banner, setBanner] = useState(null);
  const [credsModal, setCredsModal] = useState(null);
  const [copied, setCopied] = useState(false);
  const [form, setForm] = useState(INITIAL_STAFF_FORM);

  const load = () => dispatch(fetchStaff(search ? { search } : {}));

  useEffect(() => {
    load();
    dispatch(
      fetchAcademicUrls([
        '/college/academic/departments',
        '/college/academic/masters/designations?limit=200',
        '/college/academic/masters/faculty-types?limit=200',
        '/college/academic/masters/faculty-categories?limit=200',
      ])
    );
  }, [dispatch]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const t = setTimeout(() => { load(); }, 250);
    return () => clearTimeout(t);
  }, [search]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      const selectedDesg = designations.find((d) => String(d.DesignationId) === String(form.designationId));
      const payload = {
        fullName: form.fullName.trim(),
        userType: form.userType,
        designationId: form.designationId ? Number(form.designationId) : null,
        facultyTypeId: form.facultyTypeId ? Number(form.facultyTypeId) : null,
        facultyCategoryId: form.facultyCategoryId ? Number(form.facultyCategoryId) : null,
        designation: form.designation || selectedDesg?.DesignationName || null,
        qualification: form.qualification || null,
        departmentId: form.departmentId ? Number(form.departmentId) : null,
        phone: form.phone || null,
        email: form.email ? form.email.trim() : null,
        username: form.username ? form.username.trim() : null,
        password: form.password ? form.password : null,
      };
      const data = await dispatch(createStaff(payload)).unwrap();
      setOpen(false);
      setForm(INITIAL_STAFF_FORM);
      setShowPassword(false);
      setBanner({ type: 'success', text: `Staff account "${data.staff.FullName}" (${data.staff.StaffCode}) created successfully.` });
      setCopied(false);
      setCredsModal({
        title: 'Staff Login Credentials Generated (Shown Once)',
        staffName: data.staff.FullName,
        staffCode: data.staff.StaffCode,
        credentials: data.credentials,
        emailDelivery: data.emailDelivery,
      });
      await load();
    } catch (errMsg) {
      setFormError(errMsg || 'Failed to create staff account.');
    }
  };

  const resetPassword = async (staff) => {
    setBanner(null);
    try {
      const data = await dispatch(resetStaffPassword(staff.StaffId)).unwrap();
      setCopied(false);
      setCredsModal({
        title: 'Staff Password Reset (Shown Once)',
        staffName: data.fullName,
        staffCode: staff.StaffCode,
        credentials: data.credentials,
        emailDelivery: data.emailDelivery,
      });
      setBanner({ type: 'success', text: `Generated a new temporary password for ${staff.FullName}.` });
    } catch (errMsg) {
      setBanner({ type: 'error', text: errMsg || 'Failed to reset staff password.' });
    }
  };

  const deleteStaffHandler = async (staff) => {
    setBanner(null);
    try {
      await dispatch(deleteStaff(staff.StaffId)).unwrap();
      setBanner({ type: 'success', text: `Staff member "${staff.FullName}" removed.` });
      await load();
    } catch (errMsg) {
      setBanner({ type: 'error', text: errMsg || 'Failed to delete staff member.' });
    }
  };

  const copyCredentials = async () => {
    if (!credsModal?.credentials) return;
    const c = credsModal.credentials;
    const text = [
      `Multi-College ERP - Staff Portal Login`,
      `Login URL: ${window.location.origin}/login (Select "College Login")`,
      `College Code: ${c.collegeCode}`,
      `Username: ${c.username}`,
      `Temporary Password: ${c.temporaryPassword}`,
      `Note: Please change your temporary password immediately after first login.`,
    ].join('\n');
    await navigator.clipboard.writeText(text);
    setCopied(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Staff Management</h2>
          <p className="text-sm text-slate-500">Create staff/HOD accounts with automatic or custom login credentials and password resets</p>
        </div>
        <button
          onClick={() => {
            setForm(INITIAL_STAFF_FORM);
            setFormError('');
            setShowPassword(false);
            setOpen(true);
          }}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" /> Add Staff
        </button>
      </div>

      {banner && (
        <div
          className={`rounded-lg border px-4 py-3 text-xs font-medium ${banner.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}
        >
          {banner.text}
        </div>
      )}

      <div className="card p-3">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            className="input-field pl-9"
            placeholder="Search by name, staff code, or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <DataTable
        keyField="StaffId"
        rows={rows}
        columns={[
          { key: 'StaffCode', header: 'Staff Code' },
          { key: 'FullName', header: 'Full Name' },
          { key: 'Designation', header: 'Designation' },
          { key: 'DepartmentName', header: 'Department' },
          { key: 'Username', header: 'Username' },
          { key: 'Email', header: 'Email' },
          { key: 'Status', header: 'Status', render: (r) => <StatusBadge status={r.Status} /> },
          {
            key: 'actions',
            header: 'Actions',
            render: (r) => (
              <div className="flex flex-wrap gap-1.5">
                <button disabled={submitting} onClick={() => resetPassword(r)} className="btn-secondary px-2 py-1 text-xs">
                  <KeyRound className="h-3 w-3" /> Reset Password
                </button>
                <button disabled={submitting} onClick={() => deleteStaffHandler(r)} className="btn-danger px-2 py-1 text-xs">
                  <Trash2 className="h-3 w-3" /> Delete
                </button>
              </div>
            ),
          },
        ]}
      />

      {/* Add Staff & Login Modal */}
      <Modal open={open} title="Add Staff / HOD Account" onClose={() => setOpen(false)}>
        {formError && (
          <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {formError}
          </div>
        )}
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Full Name *</label>
            <input className="input-field" placeholder="e.g. Prof. Meera Verma" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Role Type *</label>
            <select className="input-field" value={form.userType} onChange={(e) => setForm({ ...form, userType: e.target.value })}>
              <option value="STAFF">Staff / Faculty</option>
              <option value="HOD">HOD</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Designation Master</label>
            <select className="input-field" value={form.designationId} onChange={(e) => setForm({ ...form, designationId: e.target.value })}>
              <option value="">Select Designation (Optional)</option>
              {designations.map((d) => <option key={d.DesignationId} value={d.DesignationId}>{d.DesignationName}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Faculty Type</label>
            <select className="input-field" value={form.facultyTypeId} onChange={(e) => setForm({ ...form, facultyTypeId: e.target.value })}>
              <option value="">Permanent / Visiting / Guest</option>
              {facultyTypes.map((ft) => <option key={ft.FacultyTypeId} value={ft.FacultyTypeId}>{ft.TypeName}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Faculty Category</label>
            <select className="input-field" value={form.facultyCategoryId} onChange={(e) => setForm({ ...form, facultyCategoryId: e.target.value })}>
              <option value="">Select Category (Optional)</option>
              {facultyCategories.map((fc) => <option key={fc.FacultyCategoryId} value={fc.FacultyCategoryId}>{fc.CategoryName}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Qualification</label>
            <input className="input-field" placeholder="M.Tech / Ph.D" value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Department</label>
            <select className="input-field" value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
              <option value="">Select Department</option>
              {depts.map((d) => <option key={d.DepartmentId} value={d.DepartmentId}>{d.DepartmentName}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Phone</label>
            <input className="input-field" placeholder="Mobile Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-700">Email (receives login credentials if SMTP enabled)</label>
            <input type="email" className="input-field" placeholder="faculty@college.edu" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Custom Username (Optional)</label>
            <input className="input-field" placeholder="Auto-generated if blank" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Temporary Password (Optional)</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                className="input-field pr-9"
                placeholder="Auto-generated if blank (8+ chars)"
                minLength={8}
                autoComplete="new-password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600">
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 border-t pt-3">
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Creating Account...' : 'Create Staff & Login'}
            </button>
          </div>
        </form>
      </Modal>

      {/* One-Time Staff Credentials Modal */}
      <Modal open={Boolean(credsModal)} title={credsModal?.title || 'Staff Credentials'} onClose={() => setCredsModal(null)}>
        {credsModal && (
          <div className="space-y-4">
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <strong>Shown Once Only:</strong> Save or copy these credentials now. For security, passwords are stored only as bcrypt hashes and cannot be viewed again. The staff member must change this temporary password after first login.
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm space-y-2">
              <div className="flex justify-between"><span className="text-slate-500">Staff Member:</span><strong>{credsModal.staffName} ({credsModal.staffCode})</strong></div>
              <div className="flex justify-between"><span className="text-slate-500">Login Portal:</span><strong>/login (College Login)</strong></div>
              <div className="flex justify-between"><span className="text-slate-500">College Code:</span><strong className="font-mono">{credsModal.credentials?.collegeCode}</strong></div>
              <div className="flex justify-between"><span className="text-slate-500">Username:</span><strong className="font-mono">{credsModal.credentials?.username}</strong></div>
              <div className="flex justify-between"><span className="text-slate-500">Temporary Password:</span><strong className="font-mono text-brand-700">{credsModal.credentials?.temporaryPassword}</strong></div>
            </div>

            {credsModal.emailDelivery && (
              <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-700">
                <strong>Email Delivery Status ({credsModal.emailDelivery.status}):</strong> {credsModal.emailDelivery.message}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button type="button" onClick={copyCredentials} className="btn-secondary">
                {copied ? <><Check className="h-4 w-4 text-emerald-600" /> Copied!</> : <><Copy className="h-4 w-4" /> Copy Credentials</>}
              </button>
              <button type="button" onClick={() => setCredsModal(null)} className="btn-primary">Done</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function AcademicsPage() {
  const dispatch = useDispatch();
  const byUrl = useSelector((state) => state.academics.byUrl);
  const staffList = useSelector((state) => state.people.staff);
  const sessions = byUrl['/college/academic/sessions'] || EMPTY_LIST;
  const departments = byUrl['/college/academic/departments'] || EMPTY_LIST;
  const courses = byUrl['/college/academic/courses'] || EMPTY_LIST;
  const classes = byUrl['/college/academic/classes'] || EMPTY_LIST;
  const sections = byUrl['/college/academic/sections'] || EMPTY_LIST;
  const subjects = byUrl['/college/academic/subjects'] || EMPTY_LIST;
  const allocations = byUrl['/college/academic/allocations'] || EMPTY_LIST;
  const timetables = byUrl['/college/academic/timetables'] || EMPTY_LIST;
  const calendar = byUrl['/college/academic/calendar'] || EMPTY_LIST;
  const holidays = byUrl['/college/academic/holidays'] || EMPTY_LIST;
  const [tab, setTab] = useState('sessions');
  const [form, setForm] = useState({});

  const loadAll = async () => {
    await Promise.all([
      dispatch(
        fetchAcademicUrls([
          '/college/academic/sessions',
          '/college/academic/departments',
          '/college/academic/courses',
          '/college/academic/classes',
          '/college/academic/sections',
          '/college/academic/subjects',
          '/college/academic/allocations',
          '/college/academic/timetables',
          '/college/academic/calendar',
          '/college/academic/holidays',
        ])
      ),
      dispatch(fetchStaff()),
    ]);
  };
  useEffect(() => { loadAll(); }, [dispatch]); // eslint-disable-line react-hooks/exhaustive-deps

  const createItem = async (e) => {
    e.preventDefault();
    await dispatch(saveAcademicItem({ tab, editingId: null, payload: form })).unwrap();
    setForm({});
    loadAll();
  };

  const tabs = ['sessions', 'departments', 'courses', 'classes', 'sections', 'subjects', 'allocations', 'timetables', 'calendar', 'holidays'];

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold text-slate-900">Academic Management</h2>
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button key={t} onClick={() => { setTab(t); setForm({}); }} className={tab === t ? 'btn-primary capitalize' : 'btn-secondary capitalize'}>
            {t}
          </button>
        ))}
      </div>

      <form onSubmit={createItem} className="card grid gap-3 p-4 sm:grid-cols-4">
        {tab === 'sessions' && (
          <>
            <input className="input-field" placeholder="Session (e.g. 2026-2027)" required value={form.sessionName || ''} onChange={(e) => setForm({ ...form, sessionName: e.target.value })} />
            <input type="date" className="input-field" required value={form.startDate || ''} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            <input type="date" className="input-field" required value={form.endDate || ''} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
          </>
        )}
        {tab === 'departments' && (
          <>
            <input className="input-field uppercase" placeholder="Dept Code" required value={form.departmentCode || ''} onChange={(e) => setForm({ ...form, departmentCode: e.target.value })} />
            <input className="input-field sm:col-span-2" placeholder="Department Name" required value={form.departmentName || ''} onChange={(e) => setForm({ ...form, departmentName: e.target.value })} />
          </>
        )}
        {tab === 'courses' && (
          <>
            <input className="input-field uppercase" placeholder="Course Code" required value={form.courseCode || ''} onChange={(e) => setForm({ ...form, courseCode: e.target.value })} />
            <input className="input-field" placeholder="Course Name" required value={form.courseName || ''} onChange={(e) => setForm({ ...form, courseName: e.target.value })} />
            <select className="input-field" value={form.departmentId || ''} onChange={(e) => setForm({ ...form, departmentId: Number(e.target.value) })}>
              <option value="">Department (Optional)</option>
              {departments.map((d) => <option key={d.DepartmentId} value={d.DepartmentId}>{d.DepartmentName}</option>)}
            </select>
          </>
        )}
        {tab === 'classes' && (
          <>
            <select className="input-field" required value={form.courseId || ''} onChange={(e) => setForm({ ...form, courseId: Number(e.target.value) })}>
              <option value="">Select Course *</option>
              {courses.map((c) => <option key={c.CourseId} value={c.CourseId}>{c.CourseName}</option>)}
            </select>
            <select className="input-field" required value={form.sessionId || ''} onChange={(e) => setForm({ ...form, sessionId: Number(e.target.value) })}>
              <option value="">Select Session *</option>
              {sessions.map((s) => <option key={s.SessionId} value={s.SessionId}>{s.SessionName}</option>)}
            </select>
            <input className="input-field" placeholder="Class Name (e.g. BCA Sem 1)" required value={form.className || ''} onChange={(e) => setForm({ ...form, className: e.target.value, semesterOrYear: e.target.value })} />
          </>
        )}
        {tab === 'sections' && (
          <>
            <select className="input-field" required value={form.classId || ''} onChange={(e) => setForm({ ...form, classId: Number(e.target.value) })}>
              <option value="">Select Class *</option>
              {classes.map((cl) => <option key={cl.ClassId} value={cl.ClassId}>{cl.ClassName}</option>)}
            </select>
            <input className="input-field" placeholder="Section Name (e.g. A)" required value={form.sectionName || ''} onChange={(e) => setForm({ ...form, sectionName: e.target.value })} />
            <input type="number" className="input-field" placeholder="Capacity" value={form.capacity || 60} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} />
          </>
        )}
        {tab === 'subjects' && (
          <>
            <select className="input-field" required value={form.courseId || ''} onChange={(e) => setForm({ ...form, courseId: Number(e.target.value) })}>
              <option value="">Select Course *</option>
              {courses.map((c) => <option key={c.CourseId} value={c.CourseId}>{c.CourseName}</option>)}
            </select>
            <input className="input-field uppercase" placeholder="Subject Code" required value={form.subjectCode || ''} onChange={(e) => setForm({ ...form, subjectCode: e.target.value })} />
            <input className="input-field" placeholder="Subject Name" required value={form.subjectName || ''} onChange={(e) => setForm({ ...form, subjectName: e.target.value })} />
          </>
        )}
        {tab === 'allocations' && (
          <>
            <select className="input-field" required value={form.staffId || ''} onChange={(e) => setForm({ ...form, staffId: Number(e.target.value) })}>
              <option value="">Staff *</option>
              {staffList.map((st) => <option key={st.StaffId} value={st.StaffId}>{st.FullName}</option>)}
            </select>
            <select className="input-field" required value={form.sessionId || ''} onChange={(e) => setForm({ ...form, sessionId: Number(e.target.value) })}>
              <option value="">Session *</option>
              {sessions.map((s) => <option key={s.SessionId} value={s.SessionId}>{s.SessionName}</option>)}
            </select>
            <select className="input-field" required value={form.classId || ''} onChange={(e) => setForm({ ...form, classId: Number(e.target.value) })}>
              <option value="">Class *</option>
              {classes.map((cl) => <option key={cl.ClassId} value={cl.ClassId}>{cl.ClassName}</option>)}
            </select>
            <select className="input-field" required value={form.subjectId || ''} onChange={(e) => setForm({ ...form, subjectId: Number(e.target.value) })}>
              <option value="">Subject *</option>
              {subjects.map((sub) => <option key={sub.SubjectId} value={sub.SubjectId}>{sub.SubjectName}</option>)}
            </select>
          </>
        )}
        {tab === 'timetables' && (
          <>
            <select className="input-field" required value={form.sessionId || ''} onChange={(e) => setForm({ ...form, sessionId: Number(e.target.value) })}>
              <option value="">Session *</option>
              {sessions.map((s) => <option key={s.SessionId} value={s.SessionId}>{s.SessionName}</option>)}
            </select>
            <select className="input-field" required value={form.classId || ''} onChange={(e) => setForm({ ...form, classId: Number(e.target.value) })}>
              <option value="">Class *</option>
              {classes.map((cl) => <option key={cl.ClassId} value={cl.ClassId}>{cl.ClassName}</option>)}
            </select>
            <select className="input-field" required value={form.subjectId || ''} onChange={(e) => setForm({ ...form, subjectId: Number(e.target.value) })}>
              <option value="">Subject *</option>
              {subjects.map((sub) => <option key={sub.SubjectId} value={sub.SubjectId}>{sub.SubjectName}</option>)}
            </select>
            <select className="input-field" required value={form.dayOfWeek || ''} onChange={(e) => setForm({ ...form, dayOfWeek: e.target.value })}>
              <option value="">Day *</option>
              {['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'].map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <input className="input-field" placeholder="Start (09:00)" required value={form.startTime || ''} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
            <input className="input-field" placeholder="End (10:00)" required value={form.endTime || ''} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
          </>
        )}
        {tab === 'calendar' && (
          <>
            <input className="input-field" placeholder="Event Title *" required value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <input type="date" className="input-field" required value={form.startDate || ''} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            <input type="date" className="input-field" required value={form.endDate || ''} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
          </>
        )}
        {tab === 'holidays' && (
          <>
            <input className="input-field" placeholder="Holiday Name *" required value={form.holidayName || ''} onChange={(e) => setForm({ ...form, holidayName: e.target.value })} />
            <input type="date" className="input-field" required value={form.holidayDate || ''} onChange={(e) => setForm({ ...form, holidayDate: e.target.value })} />
            <input className="input-field" placeholder="Description" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </>
        )}
        <button type="submit" className="btn-primary">Add Entry</button>
      </form>

      {tab === 'sessions' && <DataTable keyField="SessionId" rows={sessions} columns={[{ key: 'SessionName', header: 'Session' }, { key: 'StartDate', header: 'Start' }, { key: 'EndDate', header: 'End' }]} />}
      {tab === 'departments' && <DataTable keyField="DepartmentId" rows={departments} columns={[{ key: 'DepartmentCode', header: 'Code' }, { key: 'DepartmentName', header: 'Department' }]} />}
      {tab === 'courses' && <DataTable keyField="CourseId" rows={courses} columns={[{ key: 'CourseCode', header: 'Code' }, { key: 'CourseName', header: 'Course' }, { key: 'DepartmentName', header: 'Department' }]} />}
      {tab === 'classes' && <DataTable keyField="ClassId" rows={classes} columns={[{ key: 'ClassName', header: 'Class' }, { key: 'CourseName', header: 'Course' }, { key: 'SessionName', header: 'Session' }]} />}
      {tab === 'sections' && <DataTable keyField="SectionId" rows={sections} columns={[{ key: 'ClassName', header: 'Class' }, { key: 'SectionName', header: 'Section' }, { key: 'Capacity', header: 'Capacity' }]} />}
      {tab === 'subjects' && <DataTable keyField="SubjectId" rows={subjects} columns={[{ key: 'SubjectCode', header: 'Code' }, { key: 'SubjectName', header: 'Subject' }, { key: 'CourseName', header: 'Course' }]} />}
      {tab === 'allocations' && <DataTable keyField="AllocationId" rows={allocations} columns={[{ key: 'StaffName', header: 'Staff' }, { key: 'ClassName', header: 'Class' }, { key: 'SubjectName', header: 'Subject' }, { key: 'SessionName', header: 'Session' }]} />}
      {tab === 'timetables' && <DataTable keyField="TimetableId" rows={timetables} columns={[{ key: 'DayOfWeek', header: 'Day' }, { key: 'StartTime', header: 'Start' }, { key: 'EndTime', header: 'End' }, { key: 'ClassName', header: 'Class' }, { key: 'SubjectName', header: 'Subject' }]} />}
      {tab === 'calendar' && <DataTable keyField="CalendarId" rows={calendar} columns={[{ key: 'Title', header: 'Event' }, { key: 'EventType', header: 'Type' }, { key: 'StartDate', header: 'Start' }, { key: 'EndDate', header: 'End' }]} />}
      {tab === 'holidays' && <DataTable keyField="HolidayId" rows={holidays} columns={[{ key: 'HolidayName', header: 'Holiday' }, { key: 'HolidayDate', header: 'Date' }, { key: 'Description', header: 'Description' }]} />}
    </div>
  );
}
