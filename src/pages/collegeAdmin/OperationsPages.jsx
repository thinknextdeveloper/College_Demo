import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import apiClient from '../../services/apiClient';
import { DataTable, Modal, StatusBadge } from '../../components/common/UIPrimitives';
import { fetchAcademicUrls } from '../../redux/slices/academicSlice';
import { fetchStudents } from '../../redux/slices/peopleSlice';
import { downloadSharedFile } from '../../redux/slices/panelsSlice';
import {
  addCustomField,
  createAssignmentWithOptionalFile,
  createExamination,
  createRbacRole,
  decideLeave,
  downloadReport,
  fetchAssignments,
  fetchAssignmentSubmissions,
  fetchAttendanceSummary,
  fetchCollegeSettingsData,
  fetchCommunicationData,
  fetchExaminations,
  fetchRbacData,
  fetchReport,
  fetchRolePermissions,
  gradeAssignmentSubmission,
  openExamMarksData,
  publishExamination,
  publishNotice,
  saveBulkAttendance,
  saveEmailBranding,
  saveExamMarks,
  saveRolePermissions,
  triggerCollegeBackup,
  triggerLowAttendanceAlerts,
} from '../../redux/slices/operationsSlice';

const EMPTY_LIST = [];

export function AttendancePage() {
  const dispatch = useDispatch();
  const summary = useSelector((state) => state.operations.attendanceSummary);
  const students = useSelector((state) => state.people.students);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [statuses, setStatuses] = useState({});

  const load = () => {
    dispatch(fetchAttendanceSummary());
    dispatch(fetchStudents())
      .unwrap()
      .then((list) => {
        const init = {};
        (list || []).forEach((s) => { init[s.StudentId] = 'PRESENT'; });
        setStatuses(init);
      })
      .catch(() => { });
  };
  useEffect(() => { load(); }, [dispatch]); // eslint-disable-line react-hooks/exhaustive-deps

  const saveBulk = async () => {
    const records = students.map((s) => ({ studentId: s.StudentId, status: statuses[s.StudentId] || 'PRESENT' }));
    await dispatch(saveBulkAttendance({ attendanceDate: date, records })).unwrap();
    load();
    alert('Bulk attendance saved!');
  };

  const triggerAlerts = async () => {
    const res = await dispatch(triggerLowAttendanceAlerts(75)).unwrap();
    alert(res.message);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-slate-900">Attendance Management</h2>
        <div className="flex items-center gap-2">
          <input type="date" className="input-field w-44" value={date} onChange={(e) => setDate(e.target.value)} />
          <button onClick={saveBulk} className="btn-primary">Save Bulk Attendance</button>
          <button onClick={triggerAlerts} className="btn-secondary">Send Low Alerts (&lt;75%)</button>
        </div>
      </div>

      <DataTable
        keyField="StudentId"
        rows={students}
        columns={[
          { key: 'RollNo', header: 'Roll No' },
          { key: 'StudentName', header: 'Student Name' },
          { key: 'ClassName', header: 'Class' },
          {
            key: 'mark',
            header: 'Mark Status',
            render: (r) => (
              <select className="input-field w-36 py-1" value={statuses[r.StudentId] || 'PRESENT'} onChange={(e) => setStatuses({ ...statuses, [r.StudentId]: e.target.value })}>
                <option value="PRESENT">PRESENT</option>
                <option value="ABSENT">ABSENT</option>
                <option value="LEAVE">LEAVE</option>
              </select>
            ),
          },
        ]}
      />

      <div>
        <h3 className="mb-2 text-sm font-semibold text-slate-700">Student Attendance Percentage Summary</h3>
        <DataTable
          keyField="StudentId"
          rows={summary}
          columns={[
            { key: 'RollNo', header: 'Roll No' },
            { key: 'StudentName', header: 'Student' },
            { key: 'TotalClasses', header: 'Total' },
            { key: 'PresentCount', header: 'Present' },
            { key: 'AbsentCount', header: 'Absent' },
            { key: 'AttendancePercentage', header: '%', render: (r) => `${r.AttendancePercentage}%` },
          ]}
        />
      </div>
    </div>
  );
}

export function AssignmentsPage() {
  const dispatch = useDispatch();
  const { assignments: rows, submissions } = useSelector((state) => state.operations);
  const byUrl = useSelector((state) => state.academics.byUrl);
  const sessions = byUrl['/college/academic/sessions'] || EMPTY_LIST;
  const classes = byUrl['/college/academic/classes'] || EMPTY_LIST;
  const semesters = byUrl['/college/academic/semesters'] || EMPTY_LIST;
  const sections = byUrl['/college/academic/sections'] || EMPTY_LIST;
  const subjects = byUrl['/college/academic/subjects'] || EMPTY_LIST;
  const [subsModal, setSubsModal] = useState(null);
  const [gradeInputs, setGradeInputs] = useState({});
  const [attachFile, setAttachFile] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [form, setForm] = useState({
    title: '',
    description: '',
    sessionId: '',
    classId: '',
    semesterId: '',
    sectionId: '',
    subjectId: '',
    dueDate: '',
    maxMarks: 20,
  });

  const load = () => dispatch(fetchAssignments());
  useEffect(() => {
    load();
    dispatch(
      fetchAcademicUrls([
        '/college/academic/sessions',
        '/college/academic/classes',
        '/college/academic/semesters',
        '/college/academic/sections',
        '/college/academic/subjects',
      ])
    );
  }, [dispatch]); // eslint-disable-line react-hooks/exhaustive-deps

  const create = async (e) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      await dispatch(
        createAssignmentWithOptionalFile({
          attachFile,
          payload: {
            title: form.title,
            description: form.description || null,
            sessionId: Number(form.sessionId),
            classId: Number(form.classId),
            semesterId: form.semesterId ? Number(form.semesterId) : null,
            sectionId: form.sectionId ? Number(form.sectionId) : null,
            subjectId: Number(form.subjectId),
            dueDate: form.dueDate,
            maxMarks: Number(form.maxMarks),
          },
        })
      ).unwrap();
      setForm({ title: '', description: '', sessionId: '', classId: '', semesterId: '', sectionId: '', subjectId: '', dueDate: '', maxMarks: 20 });
      setAttachFile(null);
      load();
    } catch (errMsg) {
      setErrorMsg(errMsg || 'Failed to create assignment');
    }
  };

  const openSubmissions = async (assignment) => {
    setErrorMsg(null);
    try {
      const list = await dispatch(fetchAssignmentSubmissions(assignment.AssignmentId)).unwrap();
      const init = {};
      list.forEach((s) => {
        init[s.SubmissionId] = {
          marksObtained: s.MarksObtained ?? assignment.MaxMarks ?? 10,
          grade: s.Grade || '',
          teacherFeedback: s.TeacherFeedback || '',
        };
      });
      setGradeInputs(init);
      setSubsModal(assignment);
    } catch (errMsg) {
      setErrorMsg(errMsg || 'Not authorized to view submissions for this assignment');
    }
  };

  const downloadSubmissionFile = async (fileId, fileName) => {
    const { objectUrl } = await dispatch(downloadSharedFile(fileId)).unwrap();
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = fileName || 'submission-file';
    a.click();
    URL.revokeObjectURL(objectUrl);
  };

  const gradeSubmission = async (subId) => {
    const g = gradeInputs[subId] || {};
    await dispatch(
      gradeAssignmentSubmission({
        submissionId: subId,
        payload: {
          marksObtained: Number(g.marksObtained),
          grade: g.grade || null,
          teacherFeedback: g.teacherFeedback || null,
        },
      })
    ).unwrap();
    openSubmissions(subsModal);
  };

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold text-slate-900">Assignment Management</h2>
      {errorMsg && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-800">{errorMsg}</div>}
      <form onSubmit={create} className="card grid gap-3 p-4 sm:grid-cols-3">
        <input className="input-field" placeholder="Assignment Title *" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <select className="input-field" required value={form.sessionId} onChange={(e) => setForm({ ...form, sessionId: e.target.value })}>
          <option value="">Session *</option>
          {sessions.map((s) => <option key={s.SessionId} value={s.SessionId}>{s.SessionName}</option>)}
        </select>
        <select className="input-field" required value={form.classId} onChange={(e) => setForm({ ...form, classId: e.target.value })}>
          <option value="">Class *</option>
          {classes.map((c) => <option key={c.ClassId} value={c.ClassId}>{c.ClassName}</option>)}
        </select>
        <select className="input-field" value={form.semesterId} onChange={(e) => setForm({ ...form, semesterId: e.target.value })}>
          <option value="">All Semesters</option>
          {semesters.map((s) => <option key={s.SemesterId} value={s.SemesterId}>{s.SemesterName}</option>)}
        </select>
        <select className="input-field" value={form.sectionId} onChange={(e) => setForm({ ...form, sectionId: e.target.value })}>
          <option value="">All Sections</option>
          {sections.map((s) => <option key={s.SectionId} value={s.SectionId}>{s.SectionName}</option>)}
        </select>
        <select className="input-field" required value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })}>
          <option value="">Subject *</option>
          {subjects.map((sub) => <option key={sub.SubjectId} value={sub.SubjectId}>{sub.SubjectName}</option>)}
        </select>
        <input type="datetime-local" className="input-field" required value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
        <input type="number" min="1" className="input-field" placeholder="Max Marks" value={form.maxMarks} onChange={(e) => setForm({ ...form, maxMarks: e.target.value })} />
        <input type="file" className="input-field" onChange={(e) => setAttachFile(e.target.files?.[0] || null)} />
        <input className="input-field sm:col-span-2" placeholder="Assignment Instructions / Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <button type="submit" className="btn-primary">Create Assignment</button>
      </form>
      <DataTable
        keyField="AssignmentId"
        rows={rows}
        columns={[
          { key: 'Title', header: 'Title' },
          { key: 'ClassName', header: 'Class' },
          { key: 'SemesterName', header: 'Semester', render: (r) => r.SemesterName || 'All' },
          { key: 'SectionName', header: 'Section', render: (r) => r.SectionName || 'All' },
          { key: 'SubjectName', header: 'Subject' },
          { key: 'DueDate', header: 'Due Date', render: (r) => String(r.DueDate).slice(0, 16).replace('T', ' ') },
          { key: 'MaxMarks', header: 'Max Marks' },
          { key: 'SubmissionCount', header: 'Submissions' },
          {
            key: 'actions',
            header: 'Actions',
            render: (r) => <button onClick={() => openSubmissions(r)} className="btn-secondary px-2 py-1 text-xs">Check Submissions</button>,
          },
        ]}
      />
      <Modal open={Boolean(subsModal)} title={`Submissions — ${subsModal?.Title}`} onClose={() => setSubsModal(null)}>
        {submissions.length === 0 ? <p className="text-xs text-slate-500">No submissions yet.</p> : (
          <div className="space-y-3 text-xs">
            {submissions.map((sub) => {
              const g = gradeInputs[sub.SubmissionId] || { marksObtained: '', grade: '', teacherFeedback: '' };
              return (
                <div key={sub.SubmissionId} className="space-y-2 rounded border p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold">{sub.StudentName} ({sub.RollNo || sub.AdmissionNo})</p>
                      <p className="text-slate-600">{sub.SubmissionText || '-'}</p>
                      {sub.SubmissionFileId && (
                        <button
                          type="button"
                          onClick={() => downloadSubmissionFile(sub.SubmissionFileId, sub.SubmissionFileName)}
                          className="mt-1 font-medium text-brand-700 underline"
                        >
                          Download Answer File ({sub.SubmissionFileName})
                        </button>
                      )}
                    </div>
                    <StatusBadge status={sub.Status} />
                  </div>
                  <div className="grid gap-2 border-t pt-2 sm:grid-cols-4">
                    <input
                      type="number"
                      min="0"
                      max={subsModal?.MaxMarks || 100}
                      className="input-field"
                      placeholder={`Marks / ${subsModal?.MaxMarks}`}
                      value={g.marksObtained}
                      onChange={(e) => setGradeInputs({ ...gradeInputs, [sub.SubmissionId]: { ...g, marksObtained: e.target.value } })}
                    />
                    <input
                      className="input-field"
                      placeholder="Grade (A/B/C)"
                      value={g.grade}
                      onChange={(e) => setGradeInputs({ ...gradeInputs, [sub.SubmissionId]: { ...g, grade: e.target.value } })}
                    />
                    <input
                      className="input-field"
                      placeholder="Teacher feedback"
                      value={g.teacherFeedback}
                      onChange={(e) => setGradeInputs({ ...gradeInputs, [sub.SubmissionId]: { ...g, teacherFeedback: e.target.value } })}
                    />
                    <button type="button" onClick={() => gradeSubmission(sub.SubmissionId)} className="btn-primary px-2 py-1 text-xs">
                      Save Evaluation
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Modal>
    </div>
  );
}

export function ExaminationsPage() {
  const dispatch = useDispatch();
  const { examinations: exams, examMarksStudents: students } = useSelector((state) => state.operations);
  const byUrl = useSelector((state) => state.academics.byUrl);
  const sessions = byUrl['/college/academic/sessions'] || EMPTY_LIST;
  const batches = byUrl['/college/academic/masters/batches?limit=200'] || EMPTY_LIST;
  const classes = byUrl['/college/academic/classes'] || EMPTY_LIST;
  const semesters = byUrl['/college/academic/semesters'] || EMPTY_LIST;
  const subjects = byUrl['/college/academic/subjects'] || EMPTY_LIST;
  const examTypes = byUrl['/college/academic/masters/exam-types?limit=200'] || EMPTY_LIST;
  const gradings = byUrl['/college/academic/masters/grading-systems?limit=200'] || EMPTY_LIST;
  const passingRules = byUrl['/college/academic/masters/passing-criteria?limit=200'] || EMPTY_LIST;
  const [marksModal, setMarksModal] = useState(null);
  const [marksMap, setMarksMap] = useState({});
  const [form, setForm] = useState({ examName: '', examType: 'INTERNAL', sessionId: '', batchId: '', classId: '', semesterId: '', subjectId: '', examTypeId: '', gradingId: '', passingCriteriaId: '', examDate: '', maxMarks: 100, passingMarks: 40 });

  const load = () => dispatch(fetchExaminations());
  useEffect(() => {
    load();
    dispatch(
      fetchAcademicUrls([
        '/college/academic/sessions',
        '/college/academic/masters/batches?limit=200',
        '/college/academic/classes',
        '/college/academic/semesters',
        '/college/academic/subjects',
        '/college/academic/masters/exam-types?limit=200',
        '/college/academic/masters/grading-systems?limit=200',
        '/college/academic/masters/passing-criteria?limit=200',
      ])
    );
  }, [dispatch]); // eslint-disable-line react-hooks/exhaustive-deps

  const create = async (e) => {
    e.preventDefault();
    await dispatch(
      createExamination({
        ...form,
        sessionId: Number(form.sessionId),
        batchId: form.batchId ? Number(form.batchId) : null,
        classId: Number(form.classId),
        semesterId: form.semesterId ? Number(form.semesterId) : null,
        subjectId: Number(form.subjectId),
        examTypeId: form.examTypeId ? Number(form.examTypeId) : null,
        gradingId: form.gradingId ? Number(form.gradingId) : null,
        passingCriteriaId: form.passingCriteriaId ? Number(form.passingCriteriaId) : null,
        maxMarks: Number(form.maxMarks),
        passingMarks: Number(form.passingMarks),
      })
    ).unwrap();
    load();
  };

  const openMarksEntry = async (exam) => {
    const { marks } = await dispatch(
      openExamMarksData({ classId: exam.ClassId, examinationId: exam.ExaminationId })
    ).unwrap();
    const init = {};
    marks.forEach((m) => { init[m.StudentId] = m.MarksObtained ?? ''; });
    setMarksMap(init);
    setMarksModal(exam);
  };

  const saveMarks = async () => {
    const entries = students.map((s) => ({
      studentId: s.StudentId,
      marksObtained: marksMap[s.StudentId] === '' || marksMap[s.StudentId] === undefined ? 0 : Number(marksMap[s.StudentId]),
      isAbsent: false,
    }));
    await dispatch(saveExamMarks({ examinationId: marksModal.ExaminationId, entries })).unwrap();
    setMarksModal(null);
    alert('Marks saved!');
  };

  const publish = async (id) => {
    await dispatch(publishExamination(id)).unwrap();
    load();
  };

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold text-slate-900">Examination & Result Management</h2>
      <form onSubmit={create} className="card grid gap-3 p-4 sm:grid-cols-4">
        <input className="input-field" placeholder="Exam Name *" required value={form.examName} onChange={(e) => setForm({ ...form, examName: e.target.value })} />
        <select className="input-field" value={form.examType} onChange={(e) => setForm({ ...form, examType: e.target.value })}>
          <option value="INTERNAL">INTERNAL</option>
          <option value="EXTERNAL">EXTERNAL</option>
          <option value="PRACTICAL">PRACTICAL</option>
        </select>
        <select className="input-field" required value={form.sessionId} onChange={(e) => setForm({ ...form, sessionId: e.target.value })}>
          <option value="">Session *</option>
          {sessions.map((s) => <option key={s.SessionId} value={s.SessionId}>{s.SessionName}</option>)}
        </select>
        <select className="input-field" value={form.batchId} onChange={(e) => setForm({ ...form, batchId: e.target.value })}>
          <option value="">Batch (Optional)</option>
          {batches.map((b) => <option key={b.BatchId} value={b.BatchId}>{b.BatchName} ({b.BatchCode})</option>)}
        </select>
        <select className="input-field" required value={form.classId} onChange={(e) => setForm({ ...form, classId: e.target.value })}>
          <option value="">Class *</option>
          {classes.map((c) => <option key={c.ClassId} value={c.ClassId}>{c.ClassName}</option>)}
        </select>
        <select className="input-field" value={form.semesterId} onChange={(e) => setForm({ ...form, semesterId: e.target.value })}>
          <option value="">Semester (Optional)</option>
          {semesters.map((s) => <option key={s.SemesterId} value={s.SemesterId}>{s.SemesterName}</option>)}
        </select>
        <select className="input-field" required value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })}>
          <option value="">Subject *</option>
          {subjects.map((sub) => <option key={sub.SubjectId} value={sub.SubjectId}>{sub.SubjectName}</option>)}
        </select>
        <select className="input-field" value={form.examTypeId} onChange={(e) => setForm({ ...form, examTypeId: e.target.value })}>
          <option value="">Exam Type Master (Optional)</option>
          {examTypes.map((et) => <option key={et.ExamTypeId} value={et.ExamTypeId}>{et.ExamTypeName}</option>)}
        </select>
        <select className="input-field" value={form.gradingId} onChange={(e) => setForm({ ...form, gradingId: e.target.value })}>
          <option value="">Grading Scale (Optional)</option>
          {gradings.map((g) => <option key={g.GradingId} value={g.GradingId}>{g.SystemName} ({g.GradeCode})</option>)}
        </select>
        <select className="input-field" value={form.passingCriteriaId} onChange={(e) => setForm({ ...form, passingCriteriaId: e.target.value })}>
          <option value="">Passing Criteria (Optional)</option>
          {passingRules.map((p) => <option key={p.PassingCriteriaId} value={p.PassingCriteriaId}>{p.CriteriaName}</option>)}
        </select>
        <input type="date" className="input-field" required value={form.examDate} onChange={(e) => setForm({ ...form, examDate: e.target.value })} />
        <input type="number" className="input-field" placeholder="Max Marks" value={form.maxMarks} onChange={(e) => setForm({ ...form, maxMarks: e.target.value })} />
        <button type="submit" className="btn-primary">Schedule Exam</button>
      </form>
      <DataTable
        keyField="ExaminationId"
        rows={exams}
        columns={[
          { key: 'ExamName', header: 'Exam' },
          { key: 'ExamType', header: 'Type' },
          { key: 'ClassName', header: 'Class' },
          { key: 'SubjectName', header: 'Subject' },
          { key: 'ExamDate', header: 'Date', render: (r) => String(r.ExamDate).slice(0, 10) },
          { key: 'Status', header: 'Status', render: (r) => <StatusBadge status={r.Status} /> },
          {
            key: 'actions',
            header: 'Actions',
            render: (r) => (
              <div className="flex gap-2">
                <button onClick={() => openMarksEntry(r)} className="btn-secondary px-2 py-1 text-xs">Enter Marks</button>
                {r.Status !== 'PUBLISHED' && (
                  <button onClick={() => publish(r.ExaminationId)} className="btn-primary px-2 py-1 text-xs">Publish</button>
                )}
              </div>
            ),
          },
        ]}
      />
      <Modal open={Boolean(marksModal)} title={`Enter Marks — ${marksModal?.ExamName} (Max: ${marksModal?.MaxMarks})`} onClose={() => setMarksModal(null)}>
        <div className="space-y-2">
          {students.map((s) => (
            <div key={s.StudentId} className="flex items-center justify-between border-b pb-2 text-xs">
              <span>{s.RollNo || s.AdmissionNo} — <strong>{s.StudentName}</strong></span>
              <input
                type="number"
                className="input-field w-28 py-1"
                value={marksMap[s.StudentId] ?? ''}
                onChange={(e) => setMarksMap({ ...marksMap, [s.StudentId]: e.target.value })}
              />
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button onClick={() => setMarksModal(null)} className="btn-secondary">Cancel</button>
          <button onClick={saveMarks} className="btn-primary">Save Marks</button>
        </div>
      </Modal>
    </div>
  );
}

export function CommunicationPage() {
  const dispatch = useDispatch();
  const { notices, leaves, emailLogs } = useSelector((state) => state.operations);
  const [form, setForm] = useState({ title: '', content: '', targetAudience: 'ALL' });

  const load = () => dispatch(fetchCommunicationData());
  useEffect(() => { load(); }, [dispatch]); // eslint-disable-line react-hooks/exhaustive-deps

  const publish = async (e) => {
    e.preventDefault();
    await dispatch(publishNotice(form)).unwrap();
    setForm({ title: '', content: '', targetAudience: 'ALL' });
    load();
  };

  const decideLeaveHandler = async (id, approvalStatus) => {
    await dispatch(decideLeave({ leaveId: id, approvalStatus })).unwrap();
    load();
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-slate-900">Communication & Leave Approvals</h2>
      <form onSubmit={publish} className="card grid gap-3 p-4 sm:grid-cols-4">
        <input className="input-field" placeholder="Notice Title *" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <select className="input-field" value={form.targetAudience} onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}>
          <option value="ALL">ALL</option>
          <option value="STAFF">STAFF</option>
          <option value="STUDENT">STUDENT</option>
        </select>
        <input className="input-field sm:col-span-2" placeholder="Content *" required value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
        <button type="submit" className="btn-primary sm:col-span-1">Publish Notice</button>
      </form>
      <DataTable
        keyField="NoticeId"
        rows={notices}
        columns={[
          { key: 'Title', header: 'Title' },
          { key: 'TargetAudience', header: 'Audience' },
          { key: 'Content', header: 'Message' },
          { key: 'PublishDate', header: 'Date', render: (r) => String(r.PublishDate).slice(0, 10) },
        ]}
      />
      <h3 className="text-sm font-semibold text-slate-800">Leave Applications</h3>
      <DataTable
        keyField="LeaveId"
        rows={leaves}
        columns={[
          { key: 'ApplicantName', header: 'Applicant' },
          { key: 'ApplicantType', header: 'Type' },
          { key: 'FromDate', header: 'From', render: (r) => String(r.FromDate).slice(0, 10) },
          { key: 'ToDate', header: 'To', render: (r) => String(r.ToDate).slice(0, 10) },
          { key: 'Reason', header: 'Reason' },
          { key: 'ApprovalStatus', header: 'Status', render: (r) => <StatusBadge status={r.ApprovalStatus} /> },
          {
            key: 'actions',
            header: 'Decision',
            render: (r) => r.ApprovalStatus === 'PENDING' && (
              <div className="flex gap-2">
                <button onClick={() => decideLeaveHandler(r.LeaveId, 'APPROVED')} className="btn-secondary px-2 py-1 text-xs">Approve</button>
                <button onClick={() => decideLeaveHandler(r.LeaveId, 'REJECTED')} className="btn-danger px-2 py-1 text-xs">Reject</button>
              </div>
            ),
          },
        ]}
      />
      <h3 className="text-sm font-semibold text-slate-800">Email Notification Delivery Logs</h3>
      <DataTable
        keyField="EmailLogId"
        rows={emailLogs}
        columns={[
          { key: 'RecipientEmail', header: 'Recipient' },
          { key: 'TemplateCode', header: 'Template' },
          { key: 'Subject', header: 'Subject' },
          { key: 'AttemptCount', header: 'Attempts' },
          { key: 'Status', header: 'Status', render: (r) => <StatusBadge status={r.Status} /> },
          { key: 'ErrorMessage', header: 'Error' },
          { key: 'CreatedAt', header: 'Timestamp', render: (r) => String(r.CreatedAt).slice(0, 19).replace('T', ' ') },
        ]}
      />
    </div>
  );
}

export function ReportsPage() {
  const dispatch = useDispatch();
  const byUrl = useSelector((state) => state.academics.byUrl);
  const departments = byUrl['/college/academic/departments'] || EMPTY_LIST;
  const courses = byUrl['/college/academic/courses'] || EMPTY_LIST;
  const classes = byUrl['/college/academic/classes'] || EMPTY_LIST;
  const sessions = byUrl['/college/academic/sessions'] || EMPTY_LIST;
  const semesters = byUrl['/college/academic/semesters'] || EMPTY_LIST;
  const batches = byUrl['/college/academic/masters/batches?limit=200'] || EMPTY_LIST;

  const [tab, setTab] = useState('reports'); // 'reports' | 'audit'
  const [type, setType] = useState('students');
  const [filters, setFilters] = useState({
    departmentId: '', courseId: '', classId: '', sessionId: '', semesterId: '', batchId: '', fromDate: '', toDate: '', search: '',
  });
  const [report, setReport] = useState({ title: '', columns: [], rows: [], meta: null });
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');

  // College-isolated Audit Logs state
  const [auditTab, setAuditTab] = useState('activity'); // 'activity' | 'logins' | 'permissions'
  const [auditFilters, setAuditFilters] = useState({ moduleCode: '', status: '', fromDate: '', toDate: '', search: '' });
  const [auditRows, setAuditRows] = useState([]);
  const [auditMeta, setAuditMeta] = useState(null);
  const [auditPage, setAuditPage] = useState(1);

  useEffect(() => {
    dispatch(fetchAcademicUrls([
      '/college/academic/departments',
      '/college/academic/courses',
      '/college/academic/classes',
      '/college/academic/sessions',
      '/college/academic/semesters',
      '/college/academic/masters/batches?limit=200',
    ]));
  }, [dispatch]);

  const loadReport = async (nextType = type, nextFilters = filters, nextPage = page) => {
    setError('');
    try {
      const params = { page: nextPage, limit: 25 };
      Object.entries(nextFilters).forEach(([k, v]) => { if (v) params[k] = v; });
      const res = await apiClient.get(`/college/reports/${nextType}`, { params });
      setReport(res.data.data || { title: '', columns: [], rows: [], meta: null });
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load report');
    }
  };

  const loadAudit = async (nextAuditTab = auditTab, nextFilters = auditFilters, nextPage = auditPage) => {
    setError('');
    try {
      const params = { page: nextPage, limit: 25 };
      Object.entries(nextFilters).forEach(([k, v]) => { if (v) params[k] = v; });
      const url = nextAuditTab === 'logins'
        ? '/college/settings/login-history'
        : nextAuditTab === 'permissions'
          ? '/college/settings/permission-history'
          : '/college/settings/audit-logs';
      const res = await apiClient.get(url, { params });
      setAuditRows(res.data.data || []);
      setAuditMeta(res.data.meta || null);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load audit logs');
    }
  };

  useEffect(() => {
    if (tab === 'reports') loadReport(type, filters, page);
  }, [tab, type, page]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (tab === 'audit') loadAudit(auditTab, auditFilters, auditPage);
  }, [tab, auditTab, auditPage]); // eslint-disable-line react-hooks/exhaustive-deps

  const download = async (format) => {
    setError('');
    try {
      const params = { format };
      Object.entries(filters).forEach(([k, v]) => { if (v) params[k] = v; });
      const res = await apiClient.get(`/college/reports/${type}`, { params, responseType: 'blob' });
      const objectUrl = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = `${type}-report.${format === 'excel' ? 'xlsx' : 'pdf'}`;
      a.click();
      URL.revokeObjectURL(objectUrl);
    } catch (err) {
      setError(err?.response?.data?.message || 'Export failed (check REPORTS.EXPORT permission)');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Reports, Exports & Audit Logs</h2>
          <p className="text-sm text-slate-500">College-scoped analytics, Excel/PDF exports, and audit history</p>
        </div>
        {tab === 'reports' && (
          <div className="flex gap-2">
            <button onClick={() => download('excel')} className="btn-secondary">Export Excel</button>
            <button onClick={() => download('pdf')} className="btn-primary">Export PDF</button>
          </div>
        )}
      </div>

      <div className="flex gap-2 border-b border-slate-200">
        <button type="button" onClick={() => setTab('reports')} className={`border-b-2 px-4 py-2 text-sm font-medium ${tab === 'reports' ? 'border-brand-700 text-brand-700' : 'border-transparent text-slate-500'}`}>Reports & Exports</button>
        <button type="button" onClick={() => setTab('audit')} className={`border-b-2 px-4 py-2 text-sm font-medium ${tab === 'audit' ? 'border-brand-700 text-brand-700' : 'border-transparent text-slate-500'}`}>Audit & Login Logs</button>
      </div>

      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</div>}

      {tab === 'reports' ? (
        <div className="space-y-4">
          <form onSubmit={(e) => { e.preventDefault(); setPage(1); loadReport(type, filters, 1); }} className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
            <select className="input-field" value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}>
              <option value="enquiries">Enquiries Report</option>
              <option value="registrations">Registrations Report</option>
              <option value="admissions">Admissions Report</option>
              <option value="batch_admissions">Batch-Wise Admissions</option>
              <option value="students">Students Report</option>
              <option value="batch_students">Batch-Wise Students</option>
              <option value="staff">Staff Report</option>
              <option value="attendance">Attendance Summary</option>
              <option value="assignments">Assignments Overview</option>
              <option value="exam_results">Exam Results</option>
              <option value="department_performance">Department Performance</option>
              <option value="subjects">Subjects & Credits</option>
            </select>
            <select className="input-field" value={filters.departmentId} onChange={(e) => setFilters({ ...filters, departmentId: e.target.value })}>
              <option value="">All Departments</option>
              {departments.map((d) => <option key={d.DepartmentId} value={d.DepartmentId}>{d.DepartmentName}</option>)}
            </select>
            <select className="input-field" value={filters.courseId} onChange={(e) => setFilters({ ...filters, courseId: e.target.value })}>
              <option value="">All Courses</option>
              {courses.map((c) => <option key={c.CourseId} value={c.CourseId}>{c.CourseName}</option>)}
            </select>
            <select className="input-field" value={filters.classId} onChange={(e) => setFilters({ ...filters, classId: e.target.value })}>
              <option value="">All Classes</option>
              {classes.map((c) => <option key={c.ClassId} value={c.ClassId}>{c.ClassName}</option>)}
            </select>
            <select className="input-field" value={filters.sessionId} onChange={(e) => setFilters({ ...filters, sessionId: e.target.value })}>
              <option value="">All Sessions</option>
              {sessions.map((s) => <option key={s.SessionId} value={s.SessionId}>{s.SessionName}</option>)}
            </select>
            <select className="input-field" value={filters.semesterId} onChange={(e) => setFilters({ ...filters, semesterId: e.target.value })}>
              <option value="">All Semesters</option>
              {semesters.map((s) => <option key={s.SemesterId} value={s.SemesterId}>{s.SemesterName}</option>)}
            </select>
            <select className="input-field" value={filters.batchId} onChange={(e) => setFilters({ ...filters, batchId: e.target.value })}>
              <option value="">All Batches</option>
              {batches.map((b) => <option key={b.BatchId} value={b.BatchId}>{b.BatchName}</option>)}
            </select>
            <input type="date" className="input-field" value={filters.fromDate} onChange={(e) => setFilters({ ...filters, fromDate: e.target.value })} />
            <input type="date" className="input-field" value={filters.toDate} onChange={(e) => setFilters({ ...filters, toDate: e.target.value })} />
            <div className="flex gap-2">
              <input className="input-field" placeholder="Search..." value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
              <button type="submit" className="btn-primary px-3">Apply</button>
            </div>
          </form>

          <DataTable rows={report.rows || []} columns={(report.columns || []).map((c) => ({ key: c.key, header: c.header }))} />

          {report.meta && (
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Page {report.meta.page} of {report.meta.totalPages} ({report.meta.total} records)</span>
              <div className="flex gap-2">
                <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="btn-secondary px-3 py-1 text-xs">Previous</button>
                <button type="button" disabled={page >= report.meta.totalPages} onClick={() => setPage((p) => p + 1)} className="btn-secondary px-3 py-1 text-xs">Next</button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => { setAuditTab('activity'); setAuditPage(1); }} className={`rounded px-3 py-1.5 text-xs font-medium ${auditTab === 'activity' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700'}`}>Activity Logs</button>
            <button type="button" onClick={() => { setAuditTab('logins'); setAuditPage(1); }} className={`rounded px-3 py-1.5 text-xs font-medium ${auditTab === 'logins' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700'}`}>Login History</button>
            <button type="button" onClick={() => { setAuditTab('permissions'); setAuditPage(1); }} className={`rounded px-3 py-1.5 text-xs font-medium ${auditTab === 'permissions' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700'}`}>Permission Changes</button>
          </div>

          {auditTab !== 'permissions' && (
            <form onSubmit={(e) => { e.preventDefault(); setAuditPage(1); loadAudit(auditTab, auditFilters, 1); }} className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
              {auditTab === 'activity' ? (
                <input className="input-field" placeholder="Module (e.g. STUDENT)" value={auditFilters.moduleCode} onChange={(e) => setAuditFilters({ ...auditFilters, moduleCode: e.target.value.toUpperCase() })} />
              ) : (
                <select className="input-field" value={auditFilters.status} onChange={(e) => setAuditFilters({ ...auditFilters, status: e.target.value })}>
                  <option value="">All Statuses</option>
                  <option value="SUCCESS">SUCCESS</option>
                  <option value="FAILED">FAILED</option>
                  <option value="BLOCKED">BLOCKED</option>
                </select>
              )}
              <input type="date" className="input-field" value={auditFilters.fromDate} onChange={(e) => setAuditFilters({ ...auditFilters, fromDate: e.target.value })} />
              <input type="date" className="input-field" value={auditFilters.toDate} onChange={(e) => setAuditFilters({ ...auditFilters, toDate: e.target.value })} />
              <input className="input-field" placeholder="Search..." value={auditFilters.search} onChange={(e) => setAuditFilters({ ...auditFilters, search: e.target.value })} />
              <button type="submit" className="btn-primary">Filter</button>
            </form>
          )}

          {auditTab === 'activity' && (
            <DataTable
              keyField="LogId"
              rows={auditRows}
              columns={[
                { key: 'ModuleCode', header: 'Module' },
                { key: 'ActionType', header: 'Action' },
                { key: 'EntityType', header: 'Entity' },
                { key: 'Username', header: 'User', render: (r) => r.Username || r.FullName || '-' },
                { key: 'CreatedAt', header: 'Time', render: (r) => String(r.CreatedAt).slice(0, 19).replace('T', ' ') },
              ]}
            />
          )}
          {auditTab === 'logins' && (
            <DataTable
              keyField="LoginHistoryId"
              rows={auditRows}
              columns={[
                { key: 'UsernameAttempted', header: 'Username' },
                { key: 'Status', header: 'Status', render: (r) => <StatusBadge status={r.Status} /> },
                { key: 'FailureReason', header: 'Reason' },
                { key: 'IpAddress', header: 'IP' },
                { key: 'CreatedAt', header: 'Time', render: (r) => String(r.CreatedAt).slice(0, 19).replace('T', ' ') },
              ]}
            />
          )}
          {auditTab === 'permissions' && (
            <DataTable
              keyField="HistoryId"
              rows={auditRows}
              columns={[
                { key: 'TargetType', header: 'Target' },
                { key: 'PermissionKey', header: 'Key' },
                { key: 'OldValue', header: 'Old' },
                { key: 'NewValue', header: 'New' },
                { key: 'ChangedByName', header: 'Changed By' },
                { key: 'ChangedAt', header: 'Time', render: (r) => String(r.ChangedAt).slice(0, 19).replace('T', ' ') },
              ]}
            />
          )}
          {auditTab !== 'permissions' && auditMeta && (
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Page {auditMeta.page} of {auditMeta.totalPages} ({auditMeta.total} records)</span>
              <div className="flex gap-2">
                <button type="button" disabled={auditPage <= 1} onClick={() => setAuditPage((p) => p - 1)} className="btn-secondary px-3 py-1 text-xs">Previous</button>
                <button type="button" disabled={auditPage >= auditMeta.totalPages} onClick={() => setAuditPage((p) => p + 1)} className="btn-secondary px-3 py-1 text-xs">Next</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function RbacPage() {
  const dispatch = useDispatch();
  const { roles, permissionsCatalog: catalog, rbacHistory: history } = useSelector((state) => state.operations);
  const [selectedRole, setSelectedRole] = useState(null);
  const [selectedPermIds, setSelectedPermIds] = useState(new Set());
  const [roleForm, setRoleForm] = useState({ roleCode: '', roleName: '', dataScope: 'COLLEGE' });

  const load = () => dispatch(fetchRbacData());
  useEffect(() => { load(); }, [dispatch]); // eslint-disable-line react-hooks/exhaustive-deps

  const createRole = async (e) => {
    e.preventDefault();
    await dispatch(createRbacRole(roleForm)).unwrap();
    setRoleForm({ roleCode: '', roleName: '', dataScope: 'COLLEGE' });
    load();
  };

  const selectRole = async (role) => {
    setSelectedRole(role);
    const permIds = await dispatch(fetchRolePermissions(role.RoleId)).unwrap();
    setSelectedPermIds(new Set(permIds));
  };

  const savePermissions = async () => {
    if (!selectedRole) return;
    await dispatch(
      saveRolePermissions({
        roleId: selectedRole.RoleId,
        permissionIds: Array.from(selectedPermIds),
      })
    ).unwrap();
    alert('Permissions saved!');
  };

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold text-slate-900">Dynamic Role & Permission Management</h2>
      <form onSubmit={createRole} className="card grid gap-3 p-4 sm:grid-cols-4">
        <input className="input-field uppercase" placeholder="Custom Role Code *" required value={roleForm.roleCode} onChange={(e) => setRoleForm({ ...roleForm, roleCode: e.target.value })} />
        <input className="input-field" placeholder="Role Name *" required value={formSafe(roleForm.roleName)} onChange={(e) => setRoleForm({ ...roleForm, roleName: e.target.value })} />
        <select className="input-field" value={roleForm.dataScope} onChange={(e) => setRoleForm({ ...roleForm, dataScope: e.target.value })}>
          <option value="COLLEGE">COLLEGE</option>
          <option value="DEPARTMENT">DEPARTMENT</option>
          <option value="ASSIGNED_CLASSES">ASSIGNED_CLASSES</option>
          <option value="SELF">SELF</option>
        </select>
        <button type="submit" className="btn-primary">Create Custom Role</button>
      </form>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card p-4 space-y-2">
          <h3 className="text-sm font-semibold text-slate-800">Roles</h3>
          {roles.map((r) => (
            <button
              key={r.RoleId}
              onClick={() => selectRole(r)}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium ${selectedRole?.RoleId === r.RoleId ? 'bg-brand-50 text-brand-700' : 'hover:bg-slate-50'
                }`}
            >
              <span>{r.RoleName}</span>
              <span className="text-[10px] text-slate-400">{r.DataScope}</span>
            </button>
          ))}
        </div>

        <div className="card lg:col-span-2 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-800">
              {selectedRole ? `Permissions for ${selectedRole.RoleName}` : 'Select a role to configure permissions'}
            </h3>
            {selectedRole && <button onClick={savePermissions} className="btn-primary px-3 py-1.5 text-xs">Save Matrix</button>}
          </div>
          {selectedRole && (
            <div className="grid max-h-96 gap-2 overflow-y-auto sm:grid-cols-2">
              {catalog.map((p) => (
                <label key={p.PermissionId} className="flex items-center justify-between rounded border border-slate-100 px-2.5 py-1.5 text-xs">
                  <span>{p.PermissionKey}</span>
                  <input
                    type="checkbox"
                    checked={selectedPermIds.has(p.PermissionId)}
                    onChange={(e) => {
                      const next = new Set(selectedPermIds);
                      if (e.target.checked) next.add(p.PermissionId);
                      else next.delete(p.PermissionId);
                      setSelectedPermIds(next);
                    }}
                  />
                </label>
              ))}
            </div>
          )}
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-slate-800">Permission Change History</h3>
        <DataTable
          keyField="HistoryId"
          rows={history}
          columns={[
            { key: 'TargetType', header: 'Target' },
            { key: 'TargetId', header: 'Target ID' },
            { key: 'PermissionKey', header: 'Permission' },
            { key: 'NewValue', header: 'Change' },
            { key: 'ChangedByName', header: 'Changed By' },
            { key: 'ChangedAt', header: 'Date', render: (r) => String(r.ChangedAt).slice(0, 19).replace('T', ' ') },
          ]}
        />
      </div>
    </div>
  );
}

function formSafe(v) { return v || ''; }

export function SettingsPage() {
  const dispatch = useDispatch();
  const fields = useSelector((state) => state.operations.customFields);
  const [fieldForm, setFieldForm] = useState({ moduleCode: 'ENQUIRY', fieldKey: '', fieldLabel: '', fieldType: 'TEXT' });
  const [brandingForm, setBrandingForm] = useState({ emailSenderName: '', emailFromAddress: '', emailReplyTo: '', emailBrandColor: '#1e3a8a', emailFooterText: '' });
  const load = () => {
    dispatch(fetchCollegeSettingsData())
      .unwrap()
      .then(({ collegeSettings: c }) => {
        if (c) {
          setBrandingForm({
            emailSenderName: c.EmailSenderName || '',
            emailFromAddress: c.EmailFromAddress || '',
            emailReplyTo: c.EmailReplyTo || '',
            emailBrandColor: c.EmailBrandColor || '#1e3a8a',
            emailFooterText: c.EmailFooterText || '',
          });
        }
      })
      .catch(() => { });
  };
  useEffect(() => { load(); }, [dispatch]); // eslint-disable-line react-hooks/exhaustive-deps

  const addField = async (e) => {
    e.preventDefault();
    await dispatch(addCustomField(fieldForm)).unwrap();
    setFieldForm({ moduleCode: 'ENQUIRY', fieldKey: '', fieldLabel: '', fieldType: 'TEXT' });
    load();
  };

  const saveBranding = async (e) => {
    e.preventDefault();
    await dispatch(saveEmailBranding(brandingForm)).unwrap();
    alert('College email branding saved!');
  };

  const triggerBackup = async () => {
    await dispatch(triggerCollegeBackup()).unwrap();
    alert('College backup exported!');
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-900">Custom Fields & College Settings</h2>
        <button onClick={triggerBackup} className="btn-secondary">Export College Backup</button>
      </div>
      <form onSubmit={saveBranding} className="card grid gap-3 p-4 sm:grid-cols-3">
        <h3 className="sm:col-span-3 text-sm font-semibold text-slate-800">College Email Branding (SMTP credentials managed securely on server)</h3>
        <input className="input-field" placeholder="Sender Name" value={brandingForm.emailSenderName} onChange={(e) => setBrandingForm({ ...brandingForm, emailSenderName: e.target.value })} />
        <input className="input-field" placeholder="From Email Address" value={brandingForm.emailFromAddress} onChange={(e) => setBrandingForm({ ...brandingForm, emailFromAddress: e.target.value })} />
        <input className="input-field" placeholder="Reply-To Email" value={brandingForm.emailReplyTo} onChange={(e) => setBrandingForm({ ...brandingForm, emailReplyTo: e.target.value })} />
        <input className="input-field" placeholder="Brand Hex Color (#1e3a8a)" value={brandingForm.emailBrandColor} onChange={(e) => setBrandingForm({ ...brandingForm, emailBrandColor: e.target.value })} />
        <input className="input-field sm:col-span-2" placeholder="Email Footer Text" value={brandingForm.emailFooterText} onChange={(e) => setBrandingForm({ ...brandingForm, emailFooterText: e.target.value })} />
        <button type="submit" className="btn-primary sm:col-span-1">Save Email Branding</button>
      </form>
      <form onSubmit={addField} className="card grid gap-3 p-4 sm:grid-cols-5">
        <select className="input-field" value={fieldForm.moduleCode} onChange={(e) => setFieldForm({ ...fieldForm, moduleCode: e.target.value })}>
          <option value="ENQUIRY">ENQUIRY</option>
          <option value="REGISTRATION">REGISTRATION</option>
          <option value="ADMISSION">ADMISSION</option>
          <option value="STUDENT">STUDENT</option>
        </select>
        <input className="input-field" placeholder="Field Key (e.g. blood_group)" required value={fieldForm.fieldKey} onChange={(e) => setFieldForm({ ...fieldForm, fieldKey: e.target.value })} />
        <input className="input-field" placeholder="Field Label" required value={fieldForm.fieldLabel} onChange={(e) => setFieldForm({ ...fieldForm, fieldLabel: e.target.value })} />
        <select className="input-field" value={fieldForm.fieldType} onChange={(e) => setFieldForm({ ...fieldForm, fieldType: e.target.value })}>
          <option value="TEXT">TEXT</option>
          <option value="NUMBER">NUMBER</option>
          <option value="DATE">DATE</option>
          <option value="SELECT">SELECT</option>
        </select>
        <button type="submit" className="btn-primary">Add Custom Field</button>
      </form>
      <DataTable
        keyField="CustomFieldId"
        rows={fields}
        columns={[
          { key: 'ModuleCode', header: 'Module' },
          { key: 'FieldKey', header: 'Key' },
          { key: 'FieldLabel', header: 'Label' },
          { key: 'FieldType', header: 'Type' },
        ]}
      />
    </div>
  );
}
