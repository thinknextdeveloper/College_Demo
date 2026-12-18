import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileSpreadsheet,
  KeyRound,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import apiClient from '../../services/apiClient';
import { Modal, StatCard, StatusBadge } from '../../components/common/UIPrimitives';

const INITIAL_FILTERS = {
  sessionId: '',
  batchId: '',
  admissionBatch: '',
  courseId: '',
  departmentId: '',
  classId: '',
  semesterId: '',
  sectionId: '',
  status: '',
  loginStatus: '',
  search: '',
};

function escapeCsvCell(val) {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export default function StudentLoginManagementPage() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [students, setStudents] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const limit = 50;

  const [masters, setMasters] = useState({
    sessions: [],
    batches: [],
    batchRecords: [],
    courses: [],
    departments: [],
    classes: [],
    semesters: [],
    sections: [],
  });

  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState(null);

  // Preview & Confirmation State
  const [previewModal, setPreviewModal] = useState(null);
  const [sendEmails, setSendEmails] = useState(true);
  const [runningBulk, setRunningBulk] = useState(false);
  const [progressPct, setProgressPct] = useState(0);

  // One-time Credentials Report State (explicitly cleared on unmount / navigation)
  const [resultReport, setResultReport] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);

  useEffect(() => {
    return () => {
      // Clear sensitive one-time temporary passwords from memory when leaving screen
      setResultReport(null);
    };
  }, []);

  const loadMasters = useCallback(async () => {
    const [sesRes, batchRes, batchMasterRes, crsRes, deptRes, clsRes, semRes, secRes] = await Promise.all([
      apiClient.get('/college/academic/sessions'),
      apiClient.get('/college/student-logins/batches'),
      apiClient.get('/college/academic/masters/batches?limit=200').catch(() => ({ data: { data: [] } })),
      apiClient.get('/college/academic/courses'),
      apiClient.get('/college/academic/departments'),
      apiClient.get('/college/academic/classes'),
      apiClient.get('/college/academic/semesters'),
      apiClient.get('/college/academic/sections'),
    ]);
    setMasters({
      sessions: sesRes.data.data || [],
      batches: batchRes.data.data || [],
      batchRecords: batchMasterRes.data.data || [],
      courses: crsRes.data.data || [],
      departments: deptRes.data.data || [],
      classes: clsRes.data.data || [],
      semesters: semRes.data.data || [],
      sections: secRes.data.data || [],
    });
  }, []);

  const loadStudents = useCallback(async (pageOverride = page) => {
    setLoading(true);
    try {
      const params = { page: pageOverride, limit };
      Object.entries(filters).forEach(([k, v]) => {
        if (v !== '' && v !== null && v !== undefined) params[k] = v;
      });
      const res = await apiClient.get('/college/student-logins', { params });
      setStudents(res.data.data || []);
      setTotal(res.data.meta?.pagination?.total || 0);
      setSelectedIds([]);
    } catch (err) {
      setBanner({ type: 'error', text: err.response?.data?.message || 'Failed to load students' });
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    loadMasters().catch(() => {});
  }, [loadMasters]);

  useEffect(() => {
    loadStudents(1);
    setPage(1);
  }, [filters]); // eslint-disable-line react-hooks/exhaustive-deps

  const allOnPageSelected = students.length > 0 && students.every((s) => selectedIds.includes(s.StudentId));

  const toggleSelectAll = () => {
    if (allOnPageSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(students.map((s) => s.StudentId));
    }
  };

  const toggleSelectOne = (studentId) => {
    setSelectedIds((prev) => (prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId]));
  };

  const counts = useMemo(() => {
    const withLogin = students.filter((s) => s.LoginStatus === 'CREATED').length;
    const withoutLogin = students.filter((s) => s.LoginStatus !== 'CREATED').length;
    return { showing: students.length, withLogin, withoutLogin };
  }, [students]);

  const requestPreview = async (mode, operationType = 'GENERATE', overrideStudentIds = null) => {
    setBanner(null);
    const ids = overrideStudentIds || selectedIds;
    try {
      const res = await apiClient.post('/college/student-logins/preview', {
        mode,
        operationType,
        filters,
        studentIds: ids,
      });
      setPreviewModal({
        ...res.data.data,
        studentIds: ids,
        filtersSnapshot: { ...filters },
      });
    } catch (err) {
      setBanner({ type: 'error', text: err.response?.data?.message || 'Cannot preview this action with current selection/filters.' });
    }
  };

  const executeConfirmedAction = async () => {
    if (!previewModal) return;
    setRunningBulk(true);
    setProgressPct(25);
    setBanner(null);

    const timer = setInterval(() => {
      setProgressPct((p) => (p < 85 ? p + 12 : p));
    }, 250);

    try {
      const endpoint =
        previewModal.operationType === 'RESET_PASSWORD'
          ? '/college/student-logins/bulk-reset'
          : '/college/student-logins/bulk-generate';

      const res = await apiClient.post(endpoint, {
        mode: previewModal.mode,
        filters: previewModal.filtersSnapshot,
        studentIds: previewModal.studentIds,
        sendEmails,
      });

      clearInterval(timer);
      setProgressPct(100);
      setPreviewModal(null);
      setResultReport(res.data.data);
      setBanner({ type: 'success', text: res.data.message });
      await loadStudents(page);
      await loadMasters();
    } catch (err) {
      clearInterval(timer);
      setBanner({ type: 'error', text: err.response?.data?.message || 'Bulk operation failed' });
    } finally {
      setRunningBulk(false);
    }
  };

  const retryFailed = async () => {
    if (!resultReport?.failedStudentIds?.length) return;
    await requestPreview('SELECTED', resultReport.operationType || 'GENERATE', resultReport.failedStudentIds);
  };

  const handleCopy = async (key, text) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleDownloadCsv = async () => {
    if (!resultReport?.credentialsReport?.length) return;
    const rows = resultReport.credentialsReport;
    await apiClient.post('/college/student-logins/export-audit', {
      format: 'CSV',
      count: rows.length,
      operationType: resultReport.operationType,
    });

    const headers = ['Student Name', 'Admission Number', 'Roll Number', 'College Code', 'Username', 'Temporary Password', 'Status', 'Email Status'];
    const csvLines = [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((r) =>
        [r.studentName, r.admissionNo, r.rollNo, r.collegeCode, r.username || '', r.temporaryPassword || '', r.status, r.emailStatus]
          .map(escapeCsvCell)
          .join(',')
      ),
    ];
    const blob = new Blob([csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `student-credentials-${resultReport.collegeCode || 'report'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadExcel = async () => {
    if (!resultReport?.credentialsReport?.length) return;
    const res = await apiClient.post(
      '/college/student-logins/export-excel',
      {
        rows: resultReport.credentialsReport,
        operationType: resultReport.operationType,
      },
      { responseType: 'blob' }
    );
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = `student-credentials-${resultReport.collegeCode || 'report'}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintCredentials = async () => {
    if (!resultReport?.credentialsReport?.length) return;
    await apiClient.post('/college/student-logins/export-audit', {
      format: 'PRINT',
      count: resultReport.credentialsReport.length,
      operationType: resultReport.operationType,
    });
    const win = window.open('', '_blank', 'width=960,height=720');
    if (!win) {
      window.print();
      return;
    }
    const rowsHtml = resultReport.credentialsReport
      .map(
        (r) => `
      <tr>
        <td>${r.studentName || ''}</td>
        <td>${r.admissionNo || ''}</td>
        <td>${r.rollNo || '-'}</td>
        <td>${r.collegeCode || ''}</td>
        <td>${r.username || '-'}</td>
        <td><strong>${r.temporaryPassword || '-'}</strong></td>
        <td>${r.status || ''}</td>
      </tr>`
      )
      .join('');
    win.document.write(`
      <html>
        <head>
          <title>Student Login Credentials Report</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; color: #0f172a; }
            h2 { margin: 0 0 6px; }
            p { font-size: 12px; color: #475569; margin: 0 0 14px; }
            table { width: 100%; border-collapse: collapse; font-size: 12px; }
            th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
            th { background: #f8fafc; }
          </style>
        </head>
        <body>
          <h2>Student Portal Login Credentials Report</h2>
          <p>College Code: ${resultReport.collegeCode} • One-Time Temporary Passwords (Must Change Password at First Login)</p>
          <table>
            <thead>
              <tr>
                <th>Student Name</th><th>Admission No</th><th>Roll No</th><th>College Code</th><th>Username</th><th>Temporary Password</th><th>Status</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </body>
      </html>
    `);
    win.document.close();
    win.focus();
    win.print();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Student Login Management & Bulk Accounts</h2>
          <p className="text-xs text-slate-500">
            Generate unique student portal credentials in bulk by batch, session, class/section, or selection with mandatory first-login password change.
          </p>
        </div>
        <button onClick={() => loadStudents(page)} className="btn-secondary text-xs">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh List
        </button>
      </div>

      {banner && (
        <div
          className={`flex items-center justify-between rounded-lg border px-4 py-3 text-xs ${
            banner.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          <span>{banner.text}</span>
          <button onClick={() => setBanner(null)} className="font-semibold underline">Dismiss</button>
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard title="Matching Students" value={total} subtitle={`Showing ${counts.showing} on page`} icon={Users} />
        <StatCard title="With Login Account" value={counts.withLogin} subtitle="On current page" icon={ShieldCheck} accent="bg-emerald-50 text-emerald-700" />
        <StatCard title="Without Login Account" value={counts.withoutLogin} subtitle="Ready for provisioning" icon={UserPlus} accent="bg-amber-50 text-amber-700" />
        <StatCard title="Selected Rows" value={selectedIds.length} subtitle="Checked for bulk action" icon={KeyRound} accent="bg-indigo-50 text-indigo-700" />
      </div>

      {/* Filters */}
      <div className="card space-y-3 p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-800">Filter Students</h3>
          <button
            onClick={() => setFilters(INITIAL_FILTERS)}
            className="text-xs font-medium text-brand-700 hover:underline"
          >
            Reset All Filters
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <select className="input-field" value={filters.sessionId} onChange={(e) => setFilters({ ...filters, sessionId: e.target.value })}>
            <option value="">All Academic Sessions</option>
            {masters.sessions.map((s) => (
              <option key={s.SessionId} value={s.SessionId}>{s.SessionName}</option>
            ))}
          </select>

          <select className="input-field" value={filters.batchId} onChange={(e) => setFilters({ ...filters, batchId: e.target.value })}>
            <option value="">All Batches (Master)</option>
            {masters.batchRecords.map((b) => (
              <option key={b.BatchId} value={b.BatchId}>{b.BatchName} ({b.BatchCode})</option>
            ))}
          </select>

          <select className="input-field" value={filters.admissionBatch} onChange={(e) => setFilters({ ...filters, admissionBatch: e.target.value })}>
            <option value="">All Admission Batches</option>
            {masters.batches.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>

          <select className="input-field" value={filters.courseId} onChange={(e) => setFilters({ ...filters, courseId: e.target.value })}>
            <option value="">All Courses</option>
            {masters.courses.map((c) => (
              <option key={c.CourseId} value={c.CourseId}>{c.CourseName}</option>
            ))}
          </select>

          <select className="input-field" value={filters.departmentId} onChange={(e) => setFilters({ ...filters, departmentId: e.target.value })}>
            <option value="">All Departments</option>
            {masters.departments.map((d) => (
              <option key={d.DepartmentId} value={d.DepartmentId}>{d.DepartmentName}</option>
            ))}
          </select>

          <select className="input-field" value={filters.classId} onChange={(e) => setFilters({ ...filters, classId: e.target.value })}>
            <option value="">All Classes</option>
            {masters.classes.map((c) => (
              <option key={c.ClassId} value={c.ClassId}>{c.ClassName}</option>
            ))}
          </select>

          <select className="input-field" value={filters.semesterId} onChange={(e) => setFilters({ ...filters, semesterId: e.target.value })}>
            <option value="">All Semesters</option>
            {masters.semesters.map((s) => (
              <option key={s.SemesterId} value={s.SemesterId}>{s.SemesterName}</option>
            ))}
          </select>

          <select className="input-field" value={filters.sectionId} onChange={(e) => setFilters({ ...filters, sectionId: e.target.value })}>
            <option value="">All Sections</option>
            {masters.sections.map((s) => (
              <option key={s.SectionId} value={s.SectionId}>{s.SectionName}</option>
            ))}
          </select>

          <select className="input-field" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
            <option value="">All Student Statuses</option>
            {['ACTIVE', 'PROMOTED', 'TRANSFERRED', 'ALUMNI', 'INACTIVE'].map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>

          <select className="input-field" value={filters.loginStatus} onChange={(e) => setFilters({ ...filters, loginStatus: e.target.value })}>
            <option value="">All Login Statuses</option>
            <option value="CREATED">Created</option>
            <option value="NOT_CREATED">Not Created</option>
          </select>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              className="input-field pl-9"
              placeholder="Search name, adm no, roll..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            />
          </div>
        </div>
      </div>

      {/* Bulk Action Bar */}
      <div className="card space-y-3 p-4">
        <h3 className="text-sm font-semibold text-slate-800">Bulk Login Generation & Password Reset Actions</h3>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={selectedIds.length === 0}
            onClick={() => requestPreview('SELECTED', 'GENERATE')}
            className="btn-primary text-xs disabled:opacity-50"
          >
            <UserPlus className="h-3.5 w-3.5" /> Generate Login for Selected Students ({selectedIds.length})
          </button>
          <button type="button" onClick={() => requestPreview('FILTERED', 'GENERATE')} className="btn-secondary text-xs">
            Generate Login for All Filtered Students
          </button>
          <button
            type="button"
            disabled={!filters.admissionBatch && !filters.batchId}
            onClick={() => requestPreview('BATCH', 'GENERATE')}
            className="btn-secondary text-xs disabled:opacity-50"
          >
            Generate Login for Entire Batch
          </button>
          <button
            type="button"
            disabled={!filters.sessionId}
            onClick={() => requestPreview('SESSION', 'GENERATE')}
            className="btn-secondary text-xs disabled:opacity-50"
          >
            Generate Login for Entire Session
          </button>
          <button
            type="button"
            disabled={!filters.classId}
            onClick={() => requestPreview('CLASS_SECTION', 'GENERATE')}
            className="btn-secondary text-xs disabled:opacity-50"
          >
            Generate Login for Selected Class/Section
          </button>
        </div>
        <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-2">
          <button
            type="button"
            disabled={selectedIds.length === 0}
            onClick={() => requestPreview('SELECTED', 'RESET_PASSWORD')}
            className="btn-danger text-xs disabled:opacity-50"
          >
            <KeyRound className="h-3.5 w-3.5" /> Reset Password for Selected Students ({selectedIds.length})
          </button>
          <button
            type="button"
            disabled={!filters.admissionBatch && !filters.batchId}
            onClick={() => requestPreview('BATCH', 'RESET_PASSWORD')}
            className="btn-danger text-xs disabled:opacity-50"
          >
            Reset Password for Entire Selected Batch
          </button>
        </div>
      </div>

      {/* One-Time Credentials Report (shown immediately after generation/reset only) */}
      {resultReport && (
        <div className="card space-y-4 border-2 border-emerald-200 bg-emerald-50/30 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-emerald-800">
                <CheckCircle2 className="h-5 w-5" />
                <h3 className="text-base font-bold">One-Time Student Credentials Report</h3>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Security Notice: Temporary passwords are shown ONCE right now and are cleared automatically when you leave this page. Existing accounts were not overwritten.
              </p>
              <p className="mt-1 text-xs font-medium text-slate-700">
                Targeted: {resultReport.totalTargeted} |{' '}
                {resultReport.operationType === 'RESET_PASSWORD'
                  ? `Reset: ${resultReport.resetCount}`
                  : `Created: ${resultReport.createdCount} | Existing Skipped: ${resultReport.skippedExistingCount}`}{' '}
                | Failed: {resultReport.failedCount} | Email Queued: {resultReport.emailSummary?.queued || 0}, Skipped (SMTP disabled): {resultReport.emailSummary?.skipped || 0}, No Email: {resultReport.emailSummary?.noEmail || 0}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {resultReport.failedStudentIds?.length > 0 && (
                <button type="button" onClick={retryFailed} className="btn-danger text-xs">
                  <RefreshCw className="h-3.5 w-3.5" /> Retry Failed ({resultReport.failedStudentIds.length})
                </button>
              )}
              <button type="button" onClick={handleDownloadExcel} className="btn-secondary text-xs">
                <FileSpreadsheet className="h-3.5 w-3.5" /> Download Excel
              </button>
              <button type="button" onClick={handleDownloadCsv} className="btn-secondary text-xs">
                <Download className="h-3.5 w-3.5" /> Download CSV
              </button>
              <button type="button" onClick={handlePrintCredentials} className="btn-secondary text-xs">
                <Printer className="h-3.5 w-3.5" /> Print Credentials
              </button>
              <button type="button" onClick={() => setResultReport(null)} className="btn-primary text-xs">
                Clear & Close Report
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
            <table className="min-w-full divide-y divide-slate-200 text-xs">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold text-slate-600">Student Name</th>
                  <th className="px-3 py-2 text-left font-semibold text-slate-600">Admission No</th>
                  <th className="px-3 py-2 text-left font-semibold text-slate-600">Roll No</th>
                  <th className="px-3 py-2 text-left font-semibold text-slate-600">College Code</th>
                  <th className="px-3 py-2 text-left font-semibold text-slate-600">Username</th>
                  <th className="px-3 py-2 text-left font-semibold text-slate-600">Temporary Password</th>
                  <th className="px-3 py-2 text-left font-semibold text-slate-600">Status</th>
                  <th className="px-3 py-2 text-left font-semibold text-slate-600">Email</th>
                  <th className="px-3 py-2 text-left font-semibold text-slate-600">Quick Copy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(resultReport.credentialsReport || []).map((r) => (
                  <tr key={r.studentId} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-medium text-slate-900">{r.studentName}</td>
                    <td className="px-3 py-2">{r.admissionNo}</td>
                    <td className="px-3 py-2">{r.rollNo || '-'}</td>
                    <td className="px-3 py-2 font-mono">{r.collegeCode}</td>
                    <td className="px-3 py-2 font-mono">{r.username || '-'}</td>
                    <td className="px-3 py-2 font-mono font-semibold text-slate-900">
                      {r.temporaryPassword || (r.status === 'SKIPPED_EXISTING' ? '(Unchanged)' : '-')}
                    </td>
                    <td className="px-3 py-2"><StatusBadge status={r.status} /></td>
                    <td className="px-3 py-2"><StatusBadge status={r.emailStatus} /></td>
                    <td className="px-3 py-2">
                      <div className="flex gap-1">
                        {r.username && (
                          <button
                            type="button"
                            onClick={() => handleCopy(`u-${r.studentId}`, r.username)}
                            className="btn-secondary px-2 py-1 text-[11px]"
                          >
                            {copiedKey === `u-${r.studentId}` ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                            Copy Username
                          </button>
                        )}
                        {r.temporaryPassword && (
                          <button
                            type="button"
                            onClick={() =>
                              handleCopy(
                                `c-${r.studentId}`,
                                `College Code: ${r.collegeCode} | Username: ${r.username} | Password: ${r.temporaryPassword}`
                              )
                            }
                            className="btn-primary px-2 py-1 text-[11px]"
                          >
                            {copiedKey === `c-${r.studentId}` ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                            Copy Credentials
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Students Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-xs">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-3 py-3 text-left">
                  <input type="checkbox" checked={allOnPageSelected} onChange={toggleSelectAll} aria-label="Select All" />
                </th>
                <th className="px-3 py-3 text-left font-semibold uppercase text-slate-600">Student ID</th>
                <th className="px-3 py-3 text-left font-semibold uppercase text-slate-600">Admission No</th>
                <th className="px-3 py-3 text-left font-semibold uppercase text-slate-600">Roll No</th>
                <th className="px-3 py-3 text-left font-semibold uppercase text-slate-600">Student Name</th>
                <th className="px-3 py-3 text-left font-semibold uppercase text-slate-600">Course</th>
                <th className="px-3 py-3 text-left font-semibold uppercase text-slate-600">Class</th>
                <th className="px-3 py-3 text-left font-semibold uppercase text-slate-600">Semester</th>
                <th className="px-3 py-3 text-left font-semibold uppercase text-slate-600">Section</th>
                <th className="px-3 py-3 text-left font-semibold uppercase text-slate-600">Academic Session</th>
                <th className="px-3 py-3 text-left font-semibold uppercase text-slate-600">Batch</th>
                <th className="px-3 py-3 text-left font-semibold uppercase text-slate-600">Username</th>
                <th className="px-3 py-3 text-left font-semibold uppercase text-slate-600">Login Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {loading ? (
                <tr>
                  <td colSpan={13} className="px-4 py-8 text-center text-slate-500">Loading student login records...</td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={13} className="px-4 py-8 text-center text-slate-500">No students match the selected filters.</td>
                </tr>
              ) : (
                students.map((s) => (
                  <tr key={s.StudentId} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(s.StudentId)}
                        onChange={() => toggleSelectOne(s.StudentId)}
                        aria-label={`Select ${s.StudentName}`}
                      />
                    </td>
                    <td className="px-3 py-2.5 font-mono">{s.StudentId}</td>
                    <td className="px-3 py-2.5 font-medium">{s.AdmissionNo}</td>
                    <td className="px-3 py-2.5">{s.RollNo || '-'}</td>
                    <td className="px-3 py-2.5 font-medium text-slate-900">
                      <div>{s.StudentName}</div>
                      {s.Email && <div className="text-[11px] text-slate-500">{s.Email}</div>}
                    </td>
                    <td className="px-3 py-2.5">{s.CourseName}</td>
                    <td className="px-3 py-2.5">{s.ClassName || '-'}</td>
                    <td className="px-3 py-2.5">{s.SemesterName || '-'}</td>
                    <td className="px-3 py-2.5">{s.SectionName || '-'}</td>
                    <td className="px-3 py-2.5">{s.SessionName}</td>
                    <td className="px-3 py-2.5">{s.AdmissionBatch || '-'}</td>
                    <td className="px-3 py-2.5 font-mono">{s.Username || '-'}</td>
                    <td className="px-3 py-2.5"><StatusBadge status={s.LoginStatus} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {total > limit && (
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2 text-xs text-slate-600">
            <span>Page {page} • Total {total}</span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => { const next = page - 1; setPage(next); loadStudents(next); }}
                className="btn-secondary px-2 py-1 text-xs disabled:opacity-50"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page * limit >= total}
                onClick={() => { const next = page + 1; setPage(next); loadStudents(next); }}
                className="btn-secondary px-2 py-1 text-xs disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Preview & Confirmation Modal */}
      <Modal
        open={Boolean(previewModal)}
        title={previewModal?.operationType === 'RESET_PASSWORD' ? 'Preview Bulk Password Reset' : 'Preview Bulk Student Login Generation'}
        onClose={() => !runningBulk && setPreviewModal(null)}
      >
        {previewModal && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3">
              <div>
                <p className="text-slate-500">Operation Mode</p>
                <p className="font-semibold text-slate-900">{previewModal.mode}</p>
              </div>
              <div>
                <p className="text-slate-500">College Code</p>
                <p className="font-mono font-semibold text-slate-900">{previewModal.collegeCode}</p>
              </div>
              <div>
                <p className="text-slate-500">Total Matched Students</p>
                <p className="text-base font-bold text-slate-900">{previewModal.totalMatched}</p>
              </div>
              <div>
                <p className="text-slate-500">Already Have Login Account</p>
                <p className="text-base font-bold text-emerald-700">{previewModal.existingLogins}</p>
              </div>
              <div>
                <p className="text-slate-500">Without Login Account</p>
                <p className="text-base font-bold text-amber-700">{previewModal.withoutLogins}</p>
              </div>
              <div>
                <p className="text-slate-500">
                  {previewModal.operationType === 'RESET_PASSWORD' ? 'Accounts To Reset' : 'New Accounts To Create'}
                </p>
                <p className="text-base font-bold text-brand-700">{previewModal.eligibleForAction}</p>
              </div>
            </div>

            {previewModal.operationType === 'GENERATE' ? (
              <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 p-3 text-blue-900">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Existing login accounts ({previewModal.existingLogins}) will be safely skipped and their passwords will NEVER be overwritten. Newly created accounts get cryptographically random temporary passwords with forced password change on first login.
                </span>
              </div>
            ) : (
              <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Resetting passwords generates new temporary passwords for {previewModal.eligibleForAction} existing student accounts and requires them to change their password on next login.
                </span>
              </div>
            )}

            <label className="flex items-center gap-2 text-slate-700">
              <input type="checkbox" checked={sendEmails} onChange={(e) => setSendEmails(e.target.checked)} />
              Send credentials via Email (only when Gmail SMTP Manager is enabled and student email is on file)
            </label>

            {runningBulk && (
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-medium text-slate-600">
                  <span>Processing chunked SQL Server transactions...</span>
                  <span>{progressPct}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div className="h-full bg-brand-600 transition-all duration-300" style={{ width: `${progressPct}%` }} />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 border-t pt-3">
              <button type="button" disabled={runningBulk} onClick={() => setPreviewModal(null)} className="btn-secondary">
                Cancel
              </button>
              <button
                type="button"
                disabled={runningBulk || previewModal.eligibleForAction === 0}
                onClick={executeConfirmedAction}
                className={previewModal.operationType === 'RESET_PASSWORD' ? 'btn-danger' : 'btn-primary'}
              >
                {runningBulk
                  ? 'Processing...'
                  : previewModal.operationType === 'RESET_PASSWORD'
                    ? `Confirm Reset (${previewModal.eligibleForAction})`
                    : `Confirm Generate (${previewModal.eligibleForAction})`}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
