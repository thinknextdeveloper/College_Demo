import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCircle2, Download, Edit3, Plus, Search, Star, Trash2, Upload, Users } from 'lucide-react';
import apiClient from '../../services/apiClient';
import { DataTable, Modal, StatusBadge } from '../../components/common/UIPrimitives';
import MasterCrudPanel from '../../components/academics/MasterCrudPanel';
import {
  deleteAcademicItem,
  fetchAcademicUrls,
  fetchBatchStudents,
  saveAcademicItem,
  setCurrentAcademicSession,
  toggleAcademicItemStatus,
} from '../../redux/slices/academicSlice';
import { fetchStaff } from '../../redux/slices/peopleSlice';

const EMPTY_LIST = [];

export default function AcademicManagementPage() {
  const dispatch = useDispatch();
  const byUrl = useSelector((state) => state.academics.byUrl);
  const academicStatus = useSelector((state) => state.academics.status);
  const actionStatus = useSelector((state) => state.academics.actionStatus);
  const staffList = useSelector((state) => state.people.staff);

  const [academicConfig, setAcademicConfig] = useState({
    categories: [],
    masters: {},
    lookupUrlsByKey: {},
    lookupUrls: [],
    customTabs: [],
    operationalTabs: [],
    exportableKeys: [],
    importableKeys: [],
  });
  const [lookupOptions, setLookupOptions] = useState({
    ACTIVE_FILTER: [],
    SUBJECT_TYPE: [],
    DAY_OF_WEEK: [],
  });
  const [configLoading, setConfigLoading] = useState(true);
  const [categoryKey, setCategoryKey] = useState('');
  const [tab, setTab] = useState('');
  const loading = configLoading || academicStatus === 'loading';
  const busy = actionStatus === 'loading';
  const [feedback, setFeedback] = useState(null);

  const u = (k) => academicConfig.lookupUrlsByKey?.[k];
  const sessions = (u('sessions') && byUrl[u('sessions')]) || EMPTY_LIST;
  const departments = (u('departments') && byUrl[u('departments')]) || EMPTY_LIST;
  const courses = (u('courses') && byUrl[u('courses')]) || EMPTY_LIST;
  const specializations = (u('specializations') && byUrl[u('specializations')]) || EMPTY_LIST;
  const classes = (u('classes') && byUrl[u('classes')]) || EMPTY_LIST;
  const batches = (u('batches') && byUrl[u('batches')]) || EMPTY_LIST;
  const semesters = (u('semesters') && byUrl[u('semesters')]) || EMPTY_LIST;
  const sections = (u('sections') && byUrl[u('sections')]) || EMPTY_LIST;
  const subjects = (u('subjects') && byUrl[u('subjects')]) || EMPTY_LIST;
  const regulations = (u('regulations') && byUrl[u('regulations')]) || EMPTY_LIST;
  const shifts = (u('shifts') && byUrl[u('shifts')]) || EMPTY_LIST;
  const buildings = (u('buildings') && byUrl[u('buildings')]) || EMPTY_LIST;
  const periods = (u('lecture-periods') && byUrl[u('lecture-periods')]) || EMPTY_LIST;
  const timeSlots = (u('time-slots') && byUrl[u('time-slots')]) || EMPTY_LIST;
  const workingDays = (u('working-days') && byUrl[u('working-days')]) || EMPTY_LIST;
  const classrooms = (u('classrooms') && byUrl[u('classrooms')]) || EMPTY_LIST;
  const laboratories = (u('laboratories') && byUrl[u('laboratories')]) || EMPTY_LIST;
  const examTypes = (u('exam-types') && byUrl[u('exam-types')]) || EMPTY_LIST;
  const hodCandidates = (u('hodCandidates') && byUrl[u('hodCandidates')]) || EMPTY_LIST;
  const allocations = (u('allocations') && byUrl[u('allocations')]) || EMPTY_LIST;
  const timetables = (u('timetables') && byUrl[u('timetables')]) || EMPTY_LIST;
  const calendar = (u('calendar') && byUrl[u('calendar')]) || EMPTY_LIST;
  const holidays = (u('holidays') && byUrl[u('holidays')]) || EMPTY_LIST;

  // Filters for core custom tabs
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [deptFilter, setDeptFilter] = useState('');
  const [sessionFilter, setSessionFilter] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [semesterFilter, setSemesterFilter] = useState('');
  const [subjectTypeFilter, setSubjectTypeFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({});
  const [extraForm, setExtraForm] = useState({});

  // Batch Student List modal
  const [batchStudentsModal, setBatchStudentsModal] = useState(null);
  const [importingExcel, setImportingExcel] = useState(false);

  const exportableTabs = useMemo(() => new Set(academicConfig.exportableKeys || []), [academicConfig.exportableKeys]);
  const importableTabs = useMemo(() => new Set(academicConfig.importableKeys || []), [academicConfig.importableKeys]);
  const customMasterTabs = useMemo(() => new Set(academicConfig.customTabs || []), [academicConfig.customTabs]);
  const operationalTabs = useMemo(() => new Set(academicConfig.operationalTabs || []), [academicConfig.operationalTabs]);

  const handleExportAcademicExcel = async () => {
    setFeedback(null);
    try {
      const res = await apiClient.get(`/college/academic/export-excel/${tab}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `academic-${tab}.xlsx`;
      a.click();
      window.URL.revokeObjectURL(url);
      setFeedback({ type: 'success', text: `Exported ${tab} to Excel successfully.` });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.response?.data?.message || `Failed to export ${tab}.` });
    }
  };

  const handleImportAcademicExcel = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportingExcel(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiClient.post(`/college/academic/bulk-import/${tab}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setFeedback({ type: 'success', text: res.data.message || 'Excel import completed.' });
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'error', text: err?.response?.data?.message || `Failed to import ${tab}.` });
    } finally {
      setImportingExcel(false);
    }
  };

  const loadAll = useCallback(async (overrideUrls = null) => {
    const urls = Array.isArray(overrideUrls) ? overrideUrls : (academicConfig.lookupUrls || []);
    if (!urls.length) return;
    try {
      await Promise.all([
        dispatch(fetchAcademicUrls(urls)).unwrap(),
        dispatch(fetchStaff()).catch(() => []),
      ]);
    } catch (errMsg) {
      setFeedback({ type: 'error', text: errMsg || 'Failed to load academic records.' });
    }
  }, [dispatch, academicConfig.lookupUrls]);

  useEffect(() => {
    let active = true;
    (async () => {
      setConfigLoading(true);
      try {
        const [cfgRes, lkpRes] = await Promise.all([
          apiClient.get('/metadata/academic-config'),
          apiClient.get('/metadata/lookups', { params: { types: 'ACTIVE_FILTER,SUBJECT_TYPE,DAY_OF_WEEK' } }),
        ]);
        if (!active) return;
        const cfg = cfgRes.data?.data || {};
        setAcademicConfig({
          categories: cfg.categories || [],
          masters: cfg.masters || {},
          lookupUrlsByKey: cfg.lookupUrlsByKey || {},
          lookupUrls: cfg.lookupUrls || [],
          customTabs: cfg.customTabs || [],
          operationalTabs: cfg.operationalTabs || [],
          exportableKeys: cfg.exportableKeys || [],
          importableKeys: cfg.importableKeys || [],
        });
        setLookupOptions((prev) => ({ ...prev, ...(lkpRes.data?.data || {}) }));
        const firstCat = cfg.categories?.[0];
        if (firstCat) {
          setCategoryKey(firstCat.key);
          setTab(firstCat.items?.[0]?.key || '');
        }
        if (Array.isArray(cfg.lookupUrls) && cfg.lookupUrls.length > 0) {
          await loadAll(cfg.lookupUrls);
        }
      } catch (err) {
        if (active) setFeedback({ type: 'error', text: err?.response?.data?.message || 'Failed to load academic metadata configuration.' });
      } finally {
        if (active) setConfigLoading(false);
      }
    })();
    return () => { active = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const lookups = useMemo(
    () => ({
      sessions,
      departments,
      courses,
      specializations,
      classes,
      batches,
      semesters,
      sections,
      subjects,
      regulations,
      shifts,
      buildings,
      periods,
      examTypes,
      staffList,
      hodCandidates,
    }),
    [sessions, departments, courses, specializations, classes, batches, semesters, sections, subjects, regulations, shifts, buildings, periods, examTypes, staffList, hodCandidates]
  );

  const activeCategory = useMemo(
    () => academicConfig.categories.find((c) => c.key === categoryKey) || academicConfig.categories[0] || { key: '', label: '', items: [] },
    [academicConfig.categories, categoryKey]
  );

  const switchCategory = (cat) => {
    setCategoryKey(cat.key);
    setTab(cat.items[0].key);
    setExtraForm({});
    setFeedback(null);
    setSearch('');
  };

  const openBatchStudents = async (batch) => {
    setFeedback(null);
    try {
      const data = await dispatch(fetchBatchStudents(batch.BatchId)).unwrap();
      setBatchStudentsModal(data);
    } catch (errMsg) {
      setFeedback({ type: 'error', text: errMsg || 'Failed to load batch students' });
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    setFeedback(null);
    const defaultSessionId = sessions.find((s) => s.IsCurrent)?.SessionId || '';
    if (tab === 'sessions') setForm({ sessionName: '', startDate: '', endDate: '', isCurrent: false, isActive: true });
    if (tab === 'departments') setForm({ departmentName: '', departmentCode: '', description: '', hodUserId: '', isActive: true });
    if (tab === 'classes') setForm({ className: '', classCode: '', departmentId: '', courseId: '', sessionId: defaultSessionId, specializationId: '', regulationId: '', shiftId: '', isActive: true });
    if (tab === 'semesters') setForm({ semesterName: '', semesterNumber: '', semesterCode: '', classId: '', courseId: '', sessionId: defaultSessionId, batchId: '', startDate: '', endDate: '', isActive: true });
    if (tab === 'subjects') setForm({ subjectName: '', subjectCode: '', departmentId: '', courseId: '', classId: '', semesterId: '', specializationId: '', regulationId: '', subjectType: 'THEORY', credits: 4, maxMarks: 100, passingMarks: 40, isActive: true });
    setModalOpen(true);
  };

  const openEditModal = (row) => {
    setFeedback(null);
    if (tab === 'sessions') {
      setEditingId(row.SessionId);
      setForm({ sessionName: row.SessionName, startDate: String(row.StartDate).slice(0, 10), endDate: String(row.EndDate).slice(0, 10), isCurrent: Boolean(row.IsCurrent), isActive: Boolean(row.IsActive) });
    } else if (tab === 'departments') {
      setEditingId(row.DepartmentId);
      setForm({ departmentName: row.DepartmentName, departmentCode: row.DepartmentCode, description: row.Description || '', hodUserId: row.HodUserId || '', isActive: Boolean(row.IsActive) });
    } else if (tab === 'classes') {
      setEditingId(row.ClassId);
      setForm({
        className: row.ClassName, classCode: row.ClassCode || '', departmentId: row.DepartmentId || '',
        courseId: row.CourseId || '', sessionId: row.SessionId || '', specializationId: row.SpecializationId || '',
        regulationId: row.RegulationId || '', shiftId: row.ShiftId || '', isActive: Boolean(row.IsActive),
      });
    } else if (tab === 'semesters') {
      setEditingId(row.SemesterId);
      setForm({
        semesterName: row.SemesterName, semesterNumber: row.SemesterNumber || '', semesterCode: row.SemesterCode,
        classId: row.ClassId || '', courseId: row.CourseId || '', sessionId: row.SessionId || '', batchId: row.BatchId || '',
        startDate: row.StartDate ? String(row.StartDate).slice(0, 10) : '', endDate: row.EndDate ? String(row.EndDate).slice(0, 10) : '', isActive: Boolean(row.IsActive),
      });
    } else if (tab === 'subjects') {
      setEditingId(row.SubjectId);
      setForm({
        subjectName: row.SubjectName, subjectCode: row.SubjectCode, departmentId: row.DepartmentId || '',
        courseId: row.CourseId || '', classId: row.ClassId || '', semesterId: row.SemesterId || '',
        specializationId: row.SpecializationId || '', regulationId: row.RegulationId || '',
        subjectType: row.SubjectType || 'THEORY', credits: row.Credits ?? 4, maxMarks: row.MaxMarks ?? 100, passingMarks: row.PassingMarks ?? 40, isActive: Boolean(row.IsActive),
      });
    }
    setModalOpen(true);
  };

  const buildPayload = () => {
    if (tab === 'departments') return { ...form, hodUserId: form.hodUserId ? Number(form.hodUserId) : null };
    if (tab === 'classes') {
      return {
        ...form,
        departmentId: form.departmentId ? Number(form.departmentId) : null,
        courseId: form.courseId ? Number(form.courseId) : null,
        sessionId: Number(form.sessionId),
        specializationId: form.specializationId ? Number(form.specializationId) : null,
        regulationId: form.regulationId ? Number(form.regulationId) : null,
        shiftId: form.shiftId ? Number(form.shiftId) : null,
        classCode: form.classCode || null,
      };
    }
    if (tab === 'semesters') {
      return {
        ...form,
        semesterNumber: form.semesterNumber ? Number(form.semesterNumber) : null,
        classId: form.classId ? Number(form.classId) : null,
        courseId: form.courseId ? Number(form.courseId) : null,
        sessionId: Number(form.sessionId),
        batchId: form.batchId ? Number(form.batchId) : null,
        startDate: form.startDate || null,
        endDate: form.endDate || null,
      };
    }
    if (tab === 'subjects') {
      return {
        ...form,
        departmentId: form.departmentId ? Number(form.departmentId) : null,
        courseId: form.courseId ? Number(form.courseId) : null,
        classId: form.classId ? Number(form.classId) : null,
        semesterId: form.semesterId ? Number(form.semesterId) : null,
        specializationId: form.specializationId ? Number(form.specializationId) : null,
        regulationId: form.regulationId ? Number(form.regulationId) : null,
        credits: Number(form.credits),
        maxMarks: Number(form.maxMarks),
        passingMarks: Number(form.passingMarks),
      };
    }
    return form;
  };

  const saveMaster = async (e) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const payload = buildPayload();
      const res = await dispatch(saveAcademicItem({ tab, editingId, payload })).unwrap();
      setFeedback({
        type: 'success',
        text: res.message || (editingId ? 'Updated successfully' : 'Created successfully'),
      });
      setModalOpen(false);
      await loadAll();
    } catch (errMsg) {
      setFeedback({ type: 'error', text: errMsg || 'Save failed' });
    }
  };

  const toggleStatus = async (endpoint, id, currentActive) => {
    setFeedback(null);
    try {
      const res = await dispatch(toggleAcademicItemStatus({ endpoint, id, isActive: !currentActive })).unwrap();
      setFeedback({ type: 'success', text: res.message });
      await loadAll();
    } catch (errMsg) {
      setFeedback({ type: 'error', text: errMsg || 'Status update failed' });
    }
  };

  const setAsCurrentSession = async (sessionId) => {
    setFeedback(null);
    try {
      const res = await dispatch(setCurrentAcademicSession(sessionId)).unwrap();
      setFeedback({ type: 'success', text: res.message });
      await loadAll();
    } catch (errMsg) {
      setFeedback({ type: 'error', text: errMsg || 'Could not update current session' });
    }
  };

  const safeDelete = async (endpoint, id) => {
    setFeedback(null);
    try {
      const res = await dispatch(deleteAcademicItem({ endpoint, id })).unwrap();
      setFeedback({ type: 'success', text: res.message });
      await loadAll();
    } catch (errMsg) {
      setFeedback({ type: 'error', text: errMsg || 'Delete blocked: record is referenced' });
    }
  };

  const createExtra = async (e) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await dispatch(saveAcademicItem({ tab, editingId: null, payload: extraForm })).unwrap();
      setExtraForm({});
      setFeedback({ type: 'success', text: 'Record added successfully' });
      await loadAll();
    } catch (errMsg) {
      setFeedback({ type: 'error', text: errMsg || 'Failed to add record' });
    }
  };

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const matchStatus = (row) => {
      if (statusFilter === 'ALL') return true;
      return statusFilter === 'ACTIVE' ? Boolean(row.IsActive) : !row.IsActive;
    };
    if (tab === 'sessions') return sessions.filter((r) => matchStatus(r) && (!q || r.SessionName.toLowerCase().includes(q)));
    if (tab === 'departments') return departments.filter((r) => matchStatus(r) && (!q || r.DepartmentName.toLowerCase().includes(q) || r.DepartmentCode.toLowerCase().includes(q)));
    if (tab === 'classes') {
      return classes.filter((r) =>
        matchStatus(r) && (!deptFilter || String(r.DepartmentId) === deptFilter) && (!sessionFilter || String(r.SessionId) === sessionFilter) &&
        (!q || r.ClassName.toLowerCase().includes(q) || (r.ClassCode || '').toLowerCase().includes(q))
      );
    }
    if (tab === 'semesters') {
      return semesters.filter((r) =>
        matchStatus(r) && (!classFilter || String(r.ClassId) === classFilter) && (!sessionFilter || String(r.SessionId) === sessionFilter) &&
        (!q || r.SemesterName.toLowerCase().includes(q) || r.SemesterCode.toLowerCase().includes(q))
      );
    }
    if (tab === 'subjects') {
      return subjects.filter((r) =>
        matchStatus(r) && (!deptFilter || String(r.DepartmentId) === deptFilter) && (!classFilter || String(r.ClassId) === classFilter) &&
        (!semesterFilter || String(r.SemesterId) === semesterFilter) && (!subjectTypeFilter || r.SubjectType === subjectTypeFilter) &&
        (!q || r.SubjectName.toLowerCase().includes(q) || r.SubjectCode.toLowerCase().includes(q))
      );
    }
    return [];
  }, [tab, sessions, departments, classes, semesters, subjects, search, statusFilter, deptFilter, sessionFilter, classFilter, semesterFilter, subjectTypeFilter]);

  const isCustomMaster = customMasterTabs.has(tab);
  const registryMasterDef = academicConfig.masters?.[tab] || null;
  const isOperationalTab = operationalTabs.has(tab);

  const renderMasterActions = (row, idField) => (
    <div className="flex flex-wrap gap-1.5">
      <button onClick={() => openEditModal(row)} className="btn-secondary px-2 py-1 text-xs"><Edit3 className="h-3 w-3" /> Edit</button>
      {tab === 'sessions' && !row.IsCurrent && (
        <button disabled={busy} onClick={() => setAsCurrentSession(row.SessionId)} className="btn-primary px-2 py-1 text-xs"><Star className="h-3 w-3" /> Set Current</button>
      )}
      <button disabled={busy} onClick={() => toggleStatus(tab, row[idField], row.IsActive)} className="btn-secondary px-2 py-1 text-xs">{row.IsActive ? 'Deactivate' : 'Activate'}</button>
      <button disabled={busy} onClick={() => safeDelete(tab, row[idField])} className="btn-danger px-2 py-1 text-xs"><Trash2 className="h-3 w-3" /> Delete</button>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Academic Masters & Operations</h2>
          <p className="text-xs text-slate-500">
            Complete 33-master academic setup grouped into 5 structured categories: Structure, Faculty & Staff, Students, Timetable & Infrastructure, and Examinations.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {exportableTabs.has(tab) && (
            <button type="button" onClick={handleExportAcademicExcel} className="btn-secondary text-xs">
              <Download className="h-3.5 w-3.5" /> Export Excel
            </button>
          )}
          {importableTabs.has(tab) && (
            <label className="btn-secondary cursor-pointer text-xs">
              <Upload className="h-3.5 w-3.5" /> {importingExcel ? 'Importing...' : 'Import Excel'}
              <input type="file" accept=".xlsx,.xls" className="hidden" disabled={importingExcel} onChange={handleImportAcademicExcel} />
            </label>
          )}
          {isCustomMaster && (
            <button onClick={openCreateModal} className="btn-primary text-xs">
              <Plus className="h-4 w-4" /> Add {activeCategory.items.find((i) => i.key === tab)?.label}
            </button>
          )}
        </div>
      </div>

      {/* Category Pills (Database-Driven) */}
      <div className="flex flex-wrap gap-2">
        {academicConfig.categories.map((cat) => (
          <button
            key={cat.key}
            type="button"
            onClick={() => switchCategory(cat)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${categoryKey === cat.key
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'
              }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Sub-Tabs within Selected Category */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-3">
        {activeCategory.items.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => { setTab(item.key); setExtraForm({}); setFeedback(null); setSearch(''); }}
            className={tab === item.key ? 'btn-primary px-3 py-1.5 text-xs' : 'btn-secondary px-3 py-1.5 text-xs'}
          >
            {item.label}
          </button>
        ))}
      </div>

      {feedback && (
        <div className={`rounded-lg border px-4 py-3 text-xs font-medium ${feedback.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-rose-200 bg-rose-50 text-rose-800'}`}>
          {feedback.text}
        </div>
      )}

      {/* Registry-Powered Master Panels (28 Masters including Courses, Batches, Sections, Designations, Grading, etc.) */}
      {registryMasterDef && (
        <MasterCrudPanel
          masterDef={registryMasterDef}
          lookups={lookups}
          onChanged={loadAll}
          extraRowAction={
            tab === 'batches'
              ? (row) => (
                <button
                  type="button"
                  onClick={() => openBatchStudents(row)}
                  className="btn-primary px-2 py-1 text-[11px]"
                  title="View Batch Students"
                >
                  <Users className="h-3 w-3" /> Students ({row.StudentCount ?? 0})
                </button>
              )
              : null
          }
        />
      )}

      {/* Bespoke Custom Master Tabs (Sessions, Departments, Classes, Semesters, Subjects) */}
      {isCustomMaster && (
        <>
          <div className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative lg:col-span-2">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input className="input-field pl-9" placeholder={`Search ${tab}...`} value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <select className="input-field" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              {(lookupOptions.ACTIVE_FILTER || []).map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            {(tab === 'classes' || tab === 'subjects') && (
              <select className="input-field" value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
                <option value="">All Departments</option>
                {departments.map((d) => <option key={d.DepartmentId} value={d.DepartmentId}>{d.DepartmentName}</option>)}
              </select>
            )}
            {(tab === 'classes' || tab === 'semesters') && (
              <select className="input-field" value={sessionFilter} onChange={(e) => setSessionFilter(e.target.value)}>
                <option value="">All Sessions</option>
                {sessions.map((s) => <option key={s.SessionId} value={s.SessionId}>{s.SessionName}</option>)}
              </select>
            )}
            {(tab === 'semesters' || tab === 'subjects') && (
              <select className="input-field" value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
                <option value="">All Classes</option>
                {classes.map((c) => <option key={c.ClassId} value={c.ClassId}>{c.ClassName}</option>)}
              </select>
            )}
            {tab === 'subjects' && (
              <>
                <select className="input-field" value={semesterFilter} onChange={(e) => setSemesterFilter(e.target.value)}>
                  <option value="">All Semesters</option>
                  {semesters.map((s) => <option key={s.SemesterId} value={s.SemesterId}>{s.SemesterName}</option>)}
                </select>
                <select className="input-field" value={subjectTypeFilter} onChange={(e) => setSubjectTypeFilter(e.target.value)}>
                  <option value="">All Types</option>
                  {(lookupOptions.SUBJECT_TYPE || []).map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </>
            )}
          </div>

          {loading ? (
            <div className="card p-8 text-center text-sm text-slate-500">Loading academic data...</div>
          ) : (
            <>
              {tab === 'sessions' && (
                <DataTable
                  keyField="SessionId"
                  rows={filteredRows}
                  columns={[
                    { key: 'SessionName', header: 'Session Name' },
                    { key: 'StartDate', header: 'Start Date', render: (r) => String(r.StartDate).slice(0, 10) },
                    { key: 'EndDate', header: 'End Date', render: (r) => String(r.EndDate).slice(0, 10) },
                    { key: 'IsCurrent', header: 'Current', render: (r) => r.IsCurrent ? <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700"><CheckCircle2 className="h-3 w-3" /> Current</span> : '-' },
                    { key: 'IsActive', header: 'Status', render: (r) => <StatusBadge status={r.IsActive ? 'ACTIVE' : 'INACTIVE'} /> },
                    { key: 'actions', header: 'Actions', render: (r) => renderMasterActions(r, 'SessionId') },
                  ]}
                />
              )}

              {tab === 'departments' && (
                <DataTable
                  keyField="DepartmentId"
                  rows={filteredRows}
                  columns={[
                    { key: 'DepartmentCode', header: 'Code' },
                    { key: 'DepartmentName', header: 'Department Name' },
                    { key: 'Description', header: 'Description' },
                    { key: 'HodName', header: 'HOD', render: (r) => r.HodName || '-' },
                    { key: 'IsActive', header: 'Status', render: (r) => <StatusBadge status={r.IsActive ? 'ACTIVE' : 'INACTIVE'} /> },
                    { key: 'actions', header: 'Actions', render: (r) => renderMasterActions(r, 'DepartmentId') },
                  ]}
                />
              )}

              {tab === 'classes' && (
                <DataTable
                  keyField="ClassId"
                  rows={filteredRows}
                  columns={[
                    { key: 'ClassCode', header: 'Class Code' },
                    { key: 'ClassName', header: 'Class Name' },
                    { key: 'DepartmentName', header: 'Department', render: (r) => r.DepartmentName || '-' },
                    { key: 'CourseName', header: 'Course', render: (r) => r.CourseName || '-' },
                    { key: 'SpecializationName', header: 'Specialization', render: (r) => r.SpecializationName || '-' },
                    { key: 'ShiftName', header: 'Shift', render: (r) => r.ShiftName || '-' },
                    { key: 'SessionName', header: 'Session' },
                    { key: 'IsActive', header: 'Status', render: (r) => <StatusBadge status={r.IsActive ? 'ACTIVE' : 'INACTIVE'} /> },
                    { key: 'actions', header: 'Actions', render: (r) => renderMasterActions(r, 'ClassId') },
                  ]}
                />
              )}

              {tab === 'semesters' && (
                <DataTable
                  keyField="SemesterId"
                  rows={filteredRows}
                  columns={[
                    { key: 'SemesterCode', header: 'Code' },
                    { key: 'SemesterName', header: 'Semester' },
                    { key: 'SemesterNumber', header: 'No.' },
                    { key: 'BatchName', header: 'Batch', render: (r) => r.BatchName || '-' },
                    { key: 'ClassName', header: 'Class / Course', render: (r) => r.ClassName || r.CourseName || '-' },
                    { key: 'SessionName', header: 'Session' },
                    { key: 'IsActive', header: 'Status', render: (r) => <StatusBadge status={r.IsActive ? 'ACTIVE' : 'INACTIVE'} /> },
                    { key: 'actions', header: 'Actions', render: (r) => renderMasterActions(r, 'SemesterId') },
                  ]}
                />
              )}

              {tab === 'subjects' && (
                <DataTable
                  keyField="SubjectId"
                  rows={filteredRows}
                  columns={[
                    { key: 'SubjectCode', header: 'Code' },
                    { key: 'SubjectName', header: 'Subject Name' },
                    { key: 'DepartmentName', header: 'Department', render: (r) => r.DepartmentName || '-' },
                    { key: 'ClassName', header: 'Class / Course', render: (r) => r.ClassName || r.CourseName || '-' },
                    { key: 'SemesterName', header: 'Semester', render: (r) => r.SemesterName || '-' },
                    { key: 'SubjectType', header: 'Type' },
                    { key: 'Credits', header: 'Credits' },
                    { key: 'MaxMarks', header: 'Max / Pass', render: (r) => `${r.MaxMarks ?? 100} / ${r.PassingMarks ?? 40}` },
                    { key: 'IsActive', header: 'Status', render: (r) => <StatusBadge status={r.IsActive ? 'ACTIVE' : 'INACTIVE'} /> },
                    { key: 'actions', header: 'Actions', render: (r) => renderMasterActions(r, 'SubjectId') },
                  ]}
                />
              )}
            </>
          )}
        </>
      )}

      {/* Operational Academic Schedules & Allocations */}
      {isOperationalTab && (
        <>
          <form onSubmit={createExtra} className="card grid gap-3 p-4 sm:grid-cols-4">
            {tab === 'allocations' && (
              <>
                <select className="input-field" required value={extraForm.staffId || ''} onChange={(e) => setExtraForm({ ...extraForm, staffId: Number(e.target.value) })}>
                  <option value="">Staff / Teacher *</option>
                  {staffList.map((st) => <option key={st.StaffId} value={st.StaffId}>{st.FullName} ({st.StaffCode})</option>)}
                </select>
                <select className="input-field" required value={extraForm.sessionId || ''} onChange={(e) => setExtraForm({ ...extraForm, sessionId: Number(e.target.value) })}>
                  <option value="">Session *</option>
                  {sessions.map((s) => <option key={s.SessionId} value={s.SessionId}>{s.SessionName}</option>)}
                </select>
                <select className="input-field" value={extraForm.departmentId || ''} onChange={(e) => setExtraForm({ ...extraForm, departmentId: e.target.value ? Number(e.target.value) : null })}>
                  <option value="">Department (Optional)</option>
                  {departments.map((d) => <option key={d.DepartmentId} value={d.DepartmentId}>{d.DepartmentName}</option>)}
                </select>
                <select className="input-field" value={extraForm.courseId || ''} onChange={(e) => setExtraForm({ ...extraForm, courseId: e.target.value ? Number(e.target.value) : null })}>
                  <option value="">Course (Optional)</option>
                  {courses.map((c) => <option key={c.CourseId} value={c.CourseId}>{c.CourseName}</option>)}
                </select>
                <select className="input-field" value={extraForm.batchId || ''} onChange={(e) => setExtraForm({ ...extraForm, batchId: e.target.value ? Number(e.target.value) : null })}>
                  <option value="">Batch (Optional)</option>
                  {batches.map((b) => <option key={b.BatchId} value={b.BatchId}>{b.BatchName} ({b.BatchCode})</option>)}
                </select>
                <select className="input-field" required value={extraForm.classId || ''} onChange={(e) => setExtraForm({ ...extraForm, classId: Number(e.target.value) })}>
                  <option value="">Class *</option>
                  {classes.map((cl) => <option key={cl.ClassId} value={cl.ClassId}>{cl.ClassName}</option>)}
                </select>
                <select className="input-field" value={extraForm.semesterId || ''} onChange={(e) => setExtraForm({ ...extraForm, semesterId: e.target.value ? Number(e.target.value) : null })}>
                  <option value="">Semester (Optional)</option>
                  {semesters.map((sem) => <option key={sem.SemesterId} value={sem.SemesterId}>{sem.SemesterName}</option>)}
                </select>
                <select className="input-field" value={extraForm.sectionId || ''} onChange={(e) => setExtraForm({ ...extraForm, sectionId: e.target.value ? Number(e.target.value) : null })}>
                  <option value="">Section (Optional)</option>
                  {sections.map((sec) => <option key={sec.SectionId} value={sec.SectionId}>{sec.ClassName} - {sec.SectionName}</option>)}
                </select>
                <select className="input-field" required value={extraForm.subjectId || ''} onChange={(e) => setExtraForm({ ...extraForm, subjectId: Number(e.target.value) })}>
                  <option value="">Subject *</option>
                  {subjects.map((sub) => <option key={sub.SubjectId} value={sub.SubjectId}>{sub.SubjectName}</option>)}
                </select>
              </>
            )}
            {tab === 'timetables' && (
              <>
                <select className="input-field" required value={extraForm.sessionId || ''} onChange={(e) => setExtraForm({ ...extraForm, sessionId: Number(e.target.value) })}>
                  <option value="">Session *</option>
                  {sessions.map((s) => <option key={s.SessionId} value={s.SessionId}>{s.SessionName}</option>)}
                </select>
                <select className="input-field" value={extraForm.batchId || ''} onChange={(e) => setExtraForm({ ...extraForm, batchId: e.target.value ? Number(e.target.value) : null })}>
                  <option value="">Batch (Optional)</option>
                  {batches.map((b) => <option key={b.BatchId} value={b.BatchId}>{b.BatchName}</option>)}
                </select>
                <select className="input-field" required value={extraForm.classId || ''} onChange={(e) => setExtraForm({ ...extraForm, classId: Number(e.target.value) })}>
                  <option value="">Class *</option>
                  {classes.map((cl) => <option key={cl.ClassId} value={cl.ClassId}>{cl.ClassName}</option>)}
                </select>
                <select className="input-field" required value={extraForm.subjectId || ''} onChange={(e) => setExtraForm({ ...extraForm, subjectId: Number(e.target.value) })}>
                  <option value="">Subject *</option>
                  {subjects.map((sub) => <option key={sub.SubjectId} value={sub.SubjectId}>{sub.SubjectName}</option>)}
                </select>
                <select className="input-field" value={extraForm.staffId || ''} onChange={(e) => setExtraForm({ ...extraForm, staffId: e.target.value ? Number(e.target.value) : null })}>
                  <option value="">Faculty (Optional)</option>
                  {staffList.map((st) => <option key={st.StaffId} value={st.StaffId}>{st.FullName}</option>)}
                </select>
                <select className="input-field" value={extraForm.workingDayId || ''} onChange={(e) => setExtraForm({ ...extraForm, workingDayId: e.target.value ? Number(e.target.value) : null })}>
                  <option value="">Working Day Master (Optional)</option>
                  {workingDays.map((wd) => <option key={wd.WorkingDayId} value={wd.WorkingDayId}>{wd.DayName}</option>)}
                </select>
                <select className="input-field" value={extraForm.timeSlotId || ''} onChange={(e) => setExtraForm({ ...extraForm, timeSlotId: e.target.value ? Number(e.target.value) : null })}>
                  <option value="">Time Slot Master (Optional)</option>
                  {timeSlots.map((ts) => <option key={ts.TimeSlotId} value={ts.TimeSlotId}>{ts.SlotLabel}</option>)}
                </select>
                <select className="input-field" value={extraForm.classroomId || ''} onChange={(e) => setExtraForm({ ...extraForm, classroomId: e.target.value ? Number(e.target.value) : null })}>
                  <option value="">Classroom (Optional)</option>
                  {classrooms.map((cr) => <option key={cr.ClassroomId} value={cr.ClassroomId}>{cr.RoomName} ({cr.RoomCode})</option>)}
                </select>
                <select className="input-field" value={extraForm.labId || ''} onChange={(e) => setExtraForm({ ...extraForm, labId: e.target.value ? Number(e.target.value) : null })}>
                  <option value="">Laboratory (Optional)</option>
                  {laboratories.map((lb) => <option key={lb.LabId} value={lb.LabId}>{lb.LabName} ({lb.LabCode})</option>)}
                </select>
                <select className="input-field" required value={extraForm.dayOfWeek || ''} onChange={(e) => setExtraForm({ ...extraForm, dayOfWeek: e.target.value })}>
                  <option value="">Day of Week *</option>
                  {(lookupOptions.DAY_OF_WEEK || []).map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                <input className="input-field" placeholder="Start (09:00)" required value={extraForm.startTime || ''} onChange={(e) => setExtraForm({ ...extraForm, startTime: e.target.value })} />
                <input className="input-field" placeholder="End (10:00)" required value={extraForm.endTime || ''} onChange={(e) => setExtraForm({ ...extraForm, endTime: e.target.value })} />
              </>
            )}
            {tab === 'calendar' && (
              <>
                <input className="input-field" placeholder="Event Title *" required value={extraForm.title || ''} onChange={(e) => setExtraForm({ ...extraForm, title: e.target.value })} />
                <input type="date" className="input-field" required value={extraForm.startDate || ''} onChange={(e) => setExtraForm({ ...extraForm, startDate: e.target.value })} />
                <input type="date" className="input-field" required value={extraForm.endDate || ''} onChange={(e) => setExtraForm({ ...extraForm, endDate: e.target.value })} />
              </>
            )}
            {tab === 'holidays' && (
              <>
                <input className="input-field" placeholder="Holiday Name *" required value={extraForm.holidayName || ''} onChange={(e) => setExtraForm({ ...extraForm, holidayName: e.target.value })} />
                <input type="date" className="input-field" required value={extraForm.holidayDate || ''} onChange={(e) => setExtraForm({ ...extraForm, holidayDate: e.target.value })} />
                <input className="input-field" placeholder="Description" value={extraForm.description || ''} onChange={(e) => setExtraForm({ ...extraForm, description: e.target.value })} />
              </>
            )}
            <button type="submit" disabled={busy} className="btn-primary">Add Entry</button>
          </form>

          {tab === 'allocations' && (
            <DataTable
              keyField="AllocationId"
              rows={allocations}
              columns={[
                { key: 'StaffName', header: 'Faculty' },
                { key: 'BatchName', header: 'Batch', render: (r) => r.BatchName || '-' },
                { key: 'ClassName', header: 'Class' },
                { key: 'SectionName', header: 'Section', render: (r) => r.SectionName || 'All' },
                { key: 'SemesterName', header: 'Semester', render: (r) => r.SemesterName || '-' },
                { key: 'SubjectName', header: 'Subject' },
                { key: 'SessionName', header: 'Session' },
                {
                  key: 'actions', header: 'Actions',
                  render: (r) => <button type="button" onClick={() => safeDelete('allocations', r.AllocationId)} className="btn-danger px-2 py-1 text-xs">Remove</button>,
                },
              ]}
            />
          )}
          {tab === 'timetables' && (
            <DataTable
              keyField="TimetableId"
              rows={timetables}
              columns={[
                { key: 'DayOfWeek', header: 'Day' },
                { key: 'Time', header: 'Time', render: (r) => r.SlotLabel || `${r.StartTime} - ${r.EndTime}` },
                { key: 'BatchName', header: 'Batch', render: (r) => r.BatchName || '-' },
                { key: 'ClassName', header: 'Class' },
                { key: 'SubjectName', header: 'Subject' },
                { key: 'StaffName', header: 'Faculty', render: (r) => r.StaffName || '-' },
                { key: 'Room', header: 'Room / Lab', render: (r) => r.RoomName || r.LabName || r.RoomNo || '-' },
              ]}
            />
          )}
          {tab === 'calendar' && <DataTable keyField="CalendarId" rows={calendar} columns={[{ key: 'Title', header: 'Event' }, { key: 'EventType', header: 'Type' }, { key: 'StartDate', header: 'Start', render: (r) => String(r.StartDate).slice(0, 10) }, { key: 'EndDate', header: 'End', render: (r) => String(r.EndDate).slice(0, 10) }]} />}
          {tab === 'holidays' && <DataTable keyField="HolidayId" rows={holidays} columns={[{ key: 'HolidayName', header: 'Holiday' }, { key: 'HolidayDate', header: 'Date', render: (r) => String(r.HolidayDate).slice(0, 10) }, { key: 'Description', header: 'Description' }]} />}
        </>
      )}

      {/* Batch Students Modal */}
      <Modal
        open={Boolean(batchStudentsModal)}
        title={`Batch Students — ${batchStudentsModal?.batch?.BatchName || ''} (${batchStudentsModal?.batch?.BatchCode || ''})`}
        onClose={() => setBatchStudentsModal(null)}
      >
        {batchStudentsModal && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-3">
              <p><strong>Course:</strong> {batchStudentsModal.batch.CourseName}</p>
              <p><strong>Session:</strong> {batchStudentsModal.batch.SessionName}</p>
              <p><strong>Total Students:</strong> {batchStudentsModal.students.length}</p>
            </div>
            <DataTable
              keyField="StudentId"
              rows={batchStudentsModal.students}
              emptyMessage="No students currently assigned to this batch."
              columns={[
                { key: 'AdmissionNo', header: 'Admission No' },
                { key: 'RollNo', header: 'Roll No' },
                { key: 'StudentName', header: 'Student Name' },
                { key: 'ClassName', header: 'Class' },
                { key: 'SectionName', header: 'Section' },
                { key: 'Username', header: 'Username' },
                { key: 'LoginStatus', header: 'Login', render: (r) => <StatusBadge status={r.LoginStatus} /> },
              ]}
            />
          </div>
        )}
      </Modal>

      {/* Add / Edit Custom Master Modal (Sessions, Departments, Classes, Semesters, Subjects) */}
      <Modal
        open={modalOpen}
        title={`${editingId ? 'Edit' : 'Add'} ${activeCategory.items.find((i) => i.key === tab)?.label || ''}`}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={saveMaster} className="grid gap-3 sm:grid-cols-2">
          {tab === 'sessions' && (
            <>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">Session Name *</label>
                <input className="input-field" placeholder="e.g. 2026-2027" required value={form.sessionName || ''} onChange={(e) => setForm({ ...form, sessionName: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Start Date *</label>
                <input type="date" className="input-field" required value={form.startDate || ''} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">End Date *</label>
                <input type="date" className="input-field" required value={form.endDate || ''} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
              </div>
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input type="checkbox" checked={Boolean(form.isCurrent)} onChange={(e) => setForm({ ...form, isCurrent: e.target.checked })} />
                Set as Current Session
              </label>
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input type="checkbox" checked={form.isActive !== false} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
                Active
              </label>
            </>
          )}

          {tab === 'departments' && (
            <>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Department Name *</label>
                <input className="input-field" placeholder="e.g. Computer Science" required value={form.departmentName || ''} onChange={(e) => setForm({ ...form, departmentName: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Department Code *</label>
                <input className="input-field uppercase" placeholder="e.g. CSE" required value={form.departmentCode || ''} onChange={(e) => setForm({ ...form, departmentCode: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">Description</label>
                <textarea rows={2} className="input-field" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">HOD</label>
                <select className="input-field" value={form.hodUserId || ''} onChange={(e) => setForm({ ...form, hodUserId: e.target.value })}>
                  <option value="">Select HOD (Optional)</option>
                  {hodCandidates.map((u) => <option key={u.UserId} value={u.UserId}>{u.FullName} ({u.UserType})</option>)}
                </select>
              </div>
              <label className="flex items-center gap-2 pt-5 text-xs font-medium text-slate-700">
                <input type="checkbox" checked={form.isActive !== false} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
                Active
              </label>
            </>
          )}

          {tab === 'classes' && (
            <>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Class Name *</label>
                <input className="input-field" required value={form.className || ''} onChange={(e) => setForm({ ...form, className: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Class Code *</label>
                <input className="input-field uppercase" required value={form.classCode || ''} onChange={(e) => setForm({ ...form, classCode: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Department</label>
                <select className="input-field" value={form.departmentId || ''} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
                  <option value="">Select Department</option>
                  {departments.map((d) => <option key={d.DepartmentId} value={d.DepartmentId}>{d.DepartmentName}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Academic Session *</label>
                <select className="input-field" required value={form.sessionId || ''} onChange={(e) => setForm({ ...form, sessionId: e.target.value })}>
                  <option value="">Select Session *</option>
                  {sessions.map((s) => <option key={s.SessionId} value={s.SessionId}>{s.SessionName}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Course</label>
                <select className="input-field" value={form.courseId || ''} onChange={(e) => setForm({ ...form, courseId: e.target.value })}>
                  <option value="">Select Course</option>
                  {courses.map((c) => <option key={c.CourseId} value={c.CourseId}>{c.CourseName}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Specialization</label>
                <select className="input-field" value={form.specializationId || ''} onChange={(e) => setForm({ ...form, specializationId: e.target.value })}>
                  <option value="">Optional</option>
                  {specializations.map((sp) => <option key={sp.SpecializationId} value={sp.SpecializationId}>{sp.SpecializationName}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Academic Regulation</label>
                <select className="input-field" value={form.regulationId || ''} onChange={(e) => setForm({ ...form, regulationId: e.target.value })}>
                  <option value="">Optional</option>
                  {regulations.map((rg) => <option key={rg.RegulationId} value={rg.RegulationId}>{rg.RegulationName}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Shift</label>
                <select className="input-field" value={form.shiftId || ''} onChange={(e) => setForm({ ...form, shiftId: e.target.value })}>
                  <option value="">Optional</option>
                  {shifts.map((sh) => <option key={sh.ShiftId} value={sh.ShiftId}>{sh.ShiftName}</option>)}
                </select>
              </div>
              <label className="flex items-center gap-2 pt-2 text-xs font-medium text-slate-700">
                <input type="checkbox" checked={form.isActive !== false} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
                Active
              </label>
            </>
          )}

          {tab === 'semesters' && (
            <>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Semester Name *</label>
                <input className="input-field" required value={form.semesterName || ''} onChange={(e) => setForm({ ...form, semesterName: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Semester Code *</label>
                <input className="input-field uppercase" required value={form.semesterCode || ''} onChange={(e) => setForm({ ...form, semesterCode: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Semester Number</label>
                <input type="number" min="1" max="20" className="input-field" value={form.semesterNumber || ''} onChange={(e) => setForm({ ...form, semesterNumber: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Academic Session *</label>
                <select className="input-field" required value={form.sessionId || ''} onChange={(e) => setForm({ ...form, sessionId: e.target.value })}>
                  <option value="">Select Session *</option>
                  {sessions.map((s) => <option key={s.SessionId} value={s.SessionId}>{s.SessionName}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Batch (Optional)</label>
                <select className="input-field" value={form.batchId || ''} onChange={(e) => setForm({ ...form, batchId: e.target.value })}>
                  <option value="">Select Batch</option>
                  {batches.map((b) => <option key={b.BatchId} value={b.BatchId}>{b.BatchName} ({b.BatchCode})</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Class</label>
                <select className="input-field" value={form.classId || ''} onChange={(e) => setForm({ ...form, classId: e.target.value })}>
                  <option value="">Select Class</option>
                  {classes.map((cl) => <option key={cl.ClassId} value={cl.ClassId}>{cl.ClassName}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Course</label>
                <select className="input-field" value={form.courseId || ''} onChange={(e) => setForm({ ...form, courseId: e.target.value })}>
                  <option value="">Select Course</option>
                  {courses.map((c) => <option key={c.CourseId} value={c.CourseId}>{c.CourseName}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Start Date</label>
                <input type="date" className="input-field" value={form.startDate || ''} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">End Date</label>
                <input type="date" className="input-field" value={form.endDate || ''} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
              </div>
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input type="checkbox" checked={form.isActive !== false} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
                Active
              </label>
            </>
          )}

          {tab === 'subjects' && (
            <>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Subject Name *</label>
                <input className="input-field" required value={form.subjectName || ''} onChange={(e) => setForm({ ...form, subjectName: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Subject Code *</label>
                <input className="input-field uppercase" required value={form.subjectCode || ''} onChange={(e) => setForm({ ...form, subjectCode: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Department</label>
                <select className="input-field" value={form.departmentId || ''} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
                  <option value="">Select Department</option>
                  {departments.map((d) => <option key={d.DepartmentId} value={d.DepartmentId}>{d.DepartmentName}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Class</label>
                <select className="input-field" value={form.classId || ''} onChange={(e) => setForm({ ...form, classId: e.target.value })}>
                  <option value="">Select Class</option>
                  {classes.map((cl) => <option key={cl.ClassId} value={cl.ClassId}>{cl.ClassName}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Course</label>
                <select className="input-field" value={form.courseId || ''} onChange={(e) => setForm({ ...form, courseId: e.target.value })}>
                  <option value="">Select Course</option>
                  {courses.map((c) => <option key={c.CourseId} value={c.CourseId}>{c.CourseName}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Semester</label>
                <select className="input-field" value={form.semesterId || ''} onChange={(e) => setForm({ ...form, semesterId: e.target.value })}>
                  <option value="">Select Semester</option>
                  {semesters.map((sem) => <option key={sem.SemesterId} value={sem.SemesterId}>{sem.SemesterName}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Specialization</label>
                <select className="input-field" value={form.specializationId || ''} onChange={(e) => setForm({ ...form, specializationId: e.target.value })}>
                  <option value="">Optional</option>
                  {specializations.map((sp) => <option key={sp.SpecializationId} value={sp.SpecializationId}>{sp.SpecializationName}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Regulation</label>
                <select className="input-field" value={form.regulationId || ''} onChange={(e) => setForm({ ...form, regulationId: e.target.value })}>
                  <option value="">Optional</option>
                  {regulations.map((rg) => <option key={rg.RegulationId} value={rg.RegulationId}>{rg.RegulationName}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Subject Type *</label>
                <select className="input-field" value={form.subjectType || 'THEORY'} onChange={(e) => setForm({ ...form, subjectType: e.target.value })}>
                  {(lookupOptions.SUBJECT_TYPE || []).map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Credits *</label>
                <input type="number" step="0.5" min="0" className="input-field" required value={form.credits ?? 4} onChange={(e) => setForm({ ...form, credits: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Maximum Marks *</label>
                <input type="number" min="1" className="input-field" required value={form.maxMarks ?? 100} onChange={(e) => setForm({ ...form, maxMarks: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Passing Marks *</label>
                <input type="number" min="0" className="input-field" required value={form.passingMarks ?? 40} onChange={(e) => setForm({ ...form, passingMarks: e.target.value })} />
              </div>
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input type="checkbox" checked={form.isActive !== false} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
                Active
              </label>
            </>
          )}

          <div className="sm:col-span-2 flex justify-end gap-2 border-t pt-3">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={busy} className="btn-primary">{busy ? 'Saving...' : editingId ? 'Update' : 'Create'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
