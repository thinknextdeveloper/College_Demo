import React, { useEffect, useState } from 'react';
import { Download, Search } from 'lucide-react';
import apiClient from '../../services/apiClient';
import { DataTable } from '../../components/common/UIPrimitives';
import { extractApiError } from '../../redux/thunkHelper';

const REPORT_TYPES = [
  ['students', 'Students Directory'],
  ['staff', 'Staff Directory'],
  ['admissions', 'Admissions Report'],
  ['registrations', 'Registrations Report'],
  ['enquiries', 'Enquiries Report'],
  ['attendance', 'Attendance Summary'],
  ['assignments', 'Assignments Overview'],
  ['exam_results', 'Examination Results'],
  ['department_performance', 'Department Performance'],
  ['subjects', 'Subjects & Credits'],
  ['batch_admissions', 'Batch-Wise Admissions'],
  ['batch_students', 'Batch-Wise Students'],
];

export default function SuperAdminReportsPage() {
  const [type, setType] = useState('students');
  const [filters, setFilters] = useState({
    collegeId: '', departmentId: '', courseId: '', classId: '', sessionId: '', semesterId: '', batchId: '', fromDate: '', toDate: '', search: '',
  });
  const [opts, setOpts] = useState({ colleges: [], departments: [], courses: [], classes: [], sessions: [], batches: [] });
  const [report, setReport] = useState({ title: '', columns: [], rows: [], meta: null });
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient.get('/super-admin/users/filter-options', { params: filters.collegeId ? { collegeId: filters.collegeId } : {} })
      .then((res) => setOpts((prev) => ({ ...prev, ...(res.data.data || {}) })))
      .catch(() => {});
  }, [filters.collegeId]);

  const loadReport = async (nextType = type, nextFilters = filters, nextPage = page) => {
    setError('');
    try {
      const params = { page: nextPage, limit: 25 };
      Object.entries(nextFilters).forEach(([k, v]) => { if (v) params[k] = v; });
      const res = await apiClient.get(`/super-admin/reports/${nextType}`, { params });
      setReport(res.data.data || { title: '', columns: [], rows: [], meta: null });
    } catch (err) {
      setError(extractApiError(err, 'Failed to load report'));
    }
  };

  useEffect(() => {
    loadReport(type, filters, page);
  }, [type, page]); // eslint-disable-line react-hooks/exhaustive-deps

  const exportFile = async (format) => {
    setError('');
    try {
      const params = { format };
      Object.entries(filters).forEach(([k, v]) => { if (v) params[k] = v; });
      const res = await apiClient.get(`/super-admin/reports/${type}`, { params, responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `global-${type}-report.${format === 'excel' ? 'xlsx' : 'pdf'}`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(extractApiError(err, 'Failed to export report'));
    }
  };

  const totalPages = report?.meta?.totalPages || 1;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Global Reports & Exports</h2>
          <p className="text-sm text-slate-500">Cross-college live SQL reports with Excel & PDF export</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => exportFile('excel')} className="btn-secondary">
            <Download className="h-4 w-4" /> Export Excel
          </button>
          <button type="button" onClick={() => exportFile('pdf')} className="btn-primary">
            <Download className="h-4 w-4" /> Export PDF
          </button>
        </div>
      </div>

      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</div>}

      <form
        onSubmit={(e) => { e.preventDefault(); setPage(1); loadReport(type, filters, 1); }}
        className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <select className="input-field" value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}>
          {REPORT_TYPES.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
        </select>
        <select className="input-field" value={filters.collegeId} onChange={(e) => setFilters({ ...filters, collegeId: e.target.value, departmentId: '', courseId: '', sessionId: '', batchId: '' })}>
          <option value="">All Colleges</option>
          {(opts.colleges || []).map((c) => <option key={c.CollegeId} value={c.CollegeId}>{c.CollegeCode} — {c.Name}</option>)}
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
        <input type="date" className="input-field" value={filters.fromDate} onChange={(e) => setFilters({ ...filters, fromDate: e.target.value })} />
        <input type="date" className="input-field" value={filters.toDate} onChange={(e) => setFilters({ ...filters, toDate: e.target.value })} />
        <input className="input-field" placeholder="Search keyword..." value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
        <button type="submit" className="btn-primary">
          <Search className="h-4 w-4" /> Apply
        </button>
      </form>

      <DataTable
        rows={report.rows || []}
        columns={(report.columns || []).map((c) => ({ key: c.key, header: c.header }))}
      />

      {report.meta && (
        <div className="flex items-center justify-between text-xs text-slate-600">
          <span>Page {report.meta.page} of {totalPages} ({report.meta.total} records)</span>
          <div className="flex gap-2">
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="btn-secondary px-3 py-1 text-xs">Previous</button>
            <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="btn-secondary px-3 py-1 text-xs">Next</button>
          </div>
        </div>
      )}
    </div>
  );
}
