import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Award, CalendarCheck, CheckCircle2, Clock, Download, FileText, Paperclip, Upload } from 'lucide-react';
import { DataTable, Modal, StatCard, StatusBadge } from '../../components/common/UIPrimitives';
import { changePassword } from '../../redux/slices/authSlice';
import {
  applyStudentLeave,
  downloadSharedFile,
  downloadStudentMarksheetPdf,
  fetchStudentAssignments,
  fetchStudentDashboard,
  submitStudentAssignment,
} from '../../redux/slices/panelsSlice';

export function MyAssignmentsPage() {
  const dispatch = useDispatch();
  const { studentAssignments: assignments, status, actionStatus } = useSelector((state) => state.panels);
  const loading = status === 'loading';
  const submitting = actionStatus === 'loading';
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [activeAssignment, setActiveAssignment] = useState(null);
  const [submissionText, setSubmissionText] = useState('');
  const [answerFile, setAnswerFile] = useState(null);
  const [feedbackBanner, setFeedbackBanner] = useState(null);

  const downloadProtectedFile = async (fileId, fileName = 'attachment') => {
    const { objectUrl } = await dispatch(downloadSharedFile(fileId)).unwrap();
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(objectUrl);
  };

  const loadAssignments = useCallback(
    () => dispatch(fetchStudentAssignments()),
    [dispatch]
  );

  useEffect(() => {
    loadAssignments();
  }, [loadAssignments]);

  const openAssignmentModal = (assignment) => {
    setActiveAssignment(assignment);
    setSubmissionText(assignment.SubmissionText || '');
    setAnswerFile(null);
    setFeedbackBanner(null);
  };

  const handleSubmitWork = async (e) => {
    e.preventDefault();
    if (!activeAssignment) return;
    setFeedbackBanner(null);
    try {
      await dispatch(
        submitStudentAssignment({
          assignmentId: activeAssignment.AssignmentId,
          answerFile,
          existingAttachmentFileId: activeAssignment.SubmissionFileId || null,
          submissionText,
        })
      ).unwrap();

      setFeedbackBanner({ type: 'success', text: 'Your assignment submission has been recorded successfully!' });
      await loadAssignments();
      setActiveAssignment(null);
    } catch (errMsg) {
      setFeedbackBanner({ type: 'error', text: errMsg || 'Submission failed' });
    }
  };

  const filtered = assignments.filter((a) => {
    const matchesStatus = statusFilter === 'ALL' || (a.SubmissionStatus || 'PENDING') === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      a.Title?.toLowerCase().includes(q) ||
      a.SubjectName?.toLowerCase().includes(q) ||
      a.TeacherName?.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const stats = {
    total: assignments.length,
    pending: assignments.filter((a) => (a.SubmissionStatus || 'PENDING') === 'PENDING').length,
    submitted: assignments.filter((a) => a.SubmissionStatus === 'SUBMITTED').length,
    checked: assignments.filter((a) => a.SubmissionStatus === 'CHECKED').length,
  };

  const isPastDeadline = (dueDate) => new Date() > new Date(dueDate);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">My Assignments</h2>
          <p className="text-xs text-slate-500">
            View assignments published for your class, download study files, submit work before deadlines, and check marks & teacher feedback.
          </p>
        </div>
      </div>

      {feedbackBanner && !activeAssignment && (
        <div
          className={`flex items-center justify-between rounded-lg border px-4 py-3 text-xs ${feedbackBanner.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
        >
          <span>{feedbackBanner.text}</span>
          <button onClick={() => setFeedbackBanner(null)} className="underline">Dismiss</button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard title="Total Eligible" value={stats.total} icon={FileText} />
        <StatCard title="Pending" value={stats.pending} icon={Clock} accent="bg-amber-50 text-amber-700" />
        <StatCard title="Submitted" value={stats.submitted} icon={Upload} accent="bg-blue-50 text-blue-700" />
        <StatCard title="Checked & Graded" value={stats.checked} icon={CheckCircle2} accent="bg-emerald-50 text-emerald-700" />
      </div>

      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap gap-2">
          {['ALL', 'PENDING', 'SUBMITTED', 'CHECKED'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium ${statusFilter === st ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
            >
              {st === 'ALL' ? 'All' : st}
            </button>
          ))}
        </div>
        <input
          className="input-field w-full sm:w-64"
          placeholder="Search title, subject, teacher..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <DataTable
        keyField="AssignmentId"
        rows={filtered}
        emptyMessage={loading ? 'Loading assignments...' : 'No assignments assigned to your class yet.'}
        columns={[
          {
            key: 'Title',
            header: 'Assignment',
            render: (r) => (
              <div>
                <p className="font-semibold text-slate-900">{r.Title}</p>
                {r.Description && <p className="line-clamp-1 text-xs text-slate-500">{r.Description}</p>}
              </div>
            ),
          },
          { key: 'SubjectName', header: 'Subject' },
          { key: 'TeacherName', header: 'Teacher', render: (r) => r.TeacherName || '-' },
          { key: 'AssignedDate', header: 'Assigned', render: (r) => (r.AssignedDate ? String(r.AssignedDate).slice(0, 10) : '-') },
          {
            key: 'DueDate',
            header: 'Due Date',
            render: (r) => (
              <span className={isPastDeadline(r.DueDate) && r.SubmissionStatus === 'PENDING' ? 'font-semibold text-rose-600' : ''}>
                {String(r.DueDate).slice(0, 16).replace('T', ' ')}
              </span>
            ),
          },
          { key: 'MaxMarks', header: 'Max Marks' },
          {
            key: 'AttachmentName',
            header: 'Attached File',
            render: (r) =>
              r.AttachmentFileId ? (
                <button
                  type="button"
                  onClick={() => downloadProtectedFile(r.AttachmentFileId, r.AttachmentName || 'assignment-file')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline"
                >
                  <Download className="h-3.5 w-3.5" /> {r.AttachmentName || 'Download'}
                </button>
              ) : (
                <span className="text-xs text-slate-400">None</span>
              ),
          },
          {
            key: 'SubmissionStatus',
            header: 'Status',
            render: (r) => <StatusBadge status={r.SubmissionStatus || 'PENDING'} />,
          },
          {
            key: 'MarksObtained',
            header: 'Marks & Feedback',
            render: (r) =>
              r.SubmissionStatus === 'CHECKED' ? (
                <div className="text-xs">
                  <p className="font-semibold text-emerald-700">{r.MarksObtained} / {r.MaxMarks} {r.Grade ? `(${r.Grade})` : ''}</p>
                  <p className="line-clamp-1 text-slate-500">{r.TeacherFeedback || '-'}</p>
                </div>
              ) : (
                <span className="text-xs text-slate-400">-</span>
              ),
          },
          {
            key: 'actions',
            header: 'Action',
            render: (r) => (
              <button type="button" onClick={() => openAssignmentModal(r)} className="btn-primary px-2.5 py-1 text-xs">
                {r.SubmissionStatus === 'CHECKED' ? 'View Result' : r.SubmissionStatus === 'SUBMITTED' ? 'View / Update' : 'Open & Submit'}
              </button>
            ),
          },
        ]}
      />

      <Modal
        open={Boolean(activeAssignment)}
        title={activeAssignment?.Title || 'Assignment Details'}
        onClose={() => setActiveAssignment(null)}
      >
        {activeAssignment && (
          <div className="space-y-4 text-xs">
            {feedbackBanner && (
              <div
                className={`rounded border px-3 py-2 ${feedbackBanner.type === 'error' ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  }`}
              >
                {feedbackBanner.text}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-3">
              <p><strong>Subject:</strong> {activeAssignment.SubjectName}</p>
              <p><strong>Teacher:</strong> {activeAssignment.TeacherName || '-'}</p>
              <p><strong>Assigned Date:</strong> {activeAssignment.AssignedDate ? String(activeAssignment.AssignedDate).slice(0, 10) : '-'}</p>
              <p><strong>Due Date:</strong> {String(activeAssignment.DueDate).slice(0, 16).replace('T', ' ')}</p>
              <p><strong>Max Marks:</strong> {activeAssignment.MaxMarks}</p>
              <p><strong>Status:</strong> <StatusBadge status={activeAssignment.SubmissionStatus || 'PENDING'} /></p>
            </div>

            {activeAssignment.Description && (
              <div>
                <p className="mb-1 font-semibold text-slate-700">Instructions / Description</p>
                <p className="whitespace-pre-wrap rounded border border-slate-200 bg-white p-3 text-slate-700">
                  {activeAssignment.Description}
                </p>
              </div>
            )}

            {activeAssignment.AttachmentFileId && (
              <div className="flex items-center justify-between rounded border border-slate-200 bg-slate-50 px-3 py-2">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                  <Paperclip className="h-3.5 w-3.5" /> {activeAssignment.AttachmentName || 'Teacher Attachment'}
                </span>
                <button
                  type="button"
                  onClick={() => downloadProtectedFile(activeAssignment.AttachmentFileId, activeAssignment.AttachmentName || 'assignment-file')}
                  className="btn-secondary px-2.5 py-1 text-xs"
                >
                  <Download className="h-3.5 w-3.5" /> Download File
                </button>
              </div>
            )}

            {activeAssignment.SubmissionStatus === 'CHECKED' ? (
              <div className="space-y-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-emerald-900">
                <p className="font-bold">Evaluation Completed</p>
                <p><strong>Marks Obtained:</strong> {activeAssignment.MarksObtained} / {activeAssignment.MaxMarks} {activeAssignment.Grade ? `(${activeAssignment.Grade})` : ''}</p>
                <p><strong>Teacher Feedback:</strong> {activeAssignment.TeacherFeedback || 'No additional remarks'}</p>
                {activeAssignment.SubmissionText && <p><strong>Your Answer:</strong> {activeAssignment.SubmissionText}</p>}
                {activeAssignment.SubmissionFileId && (
                  <button
                    type="button"
                    onClick={() => downloadProtectedFile(activeAssignment.SubmissionFileId, activeAssignment.SubmissionFileName || 'my-submission')}
                    className="btn-secondary mt-1 px-2.5 py-1 text-xs"
                  >
                    <Download className="h-3.5 w-3.5" /> Download Submitted File ({activeAssignment.SubmissionFileName})
                  </button>
                )}
              </div>
            ) : isPastDeadline(activeAssignment.DueDate) ? (
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-rose-800">
                <p className="font-semibold">Deadline Passed — Submissions Closed</p>
                {activeAssignment.SubmissionStatus === 'SUBMITTED' && (
                  <p className="mt-1">Submitted at: {String(activeAssignment.SubmittedAt).slice(0, 16).replace('T', ' ')}</p>
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmitWork} className="space-y-3 border-t pt-3">
                {activeAssignment.SubmissionStatus === 'SUBMITTED' && (
                  <div className="rounded border border-blue-200 bg-blue-50 px-3 py-2 text-blue-900">
                    Previously submitted at {String(activeAssignment.SubmittedAt).slice(0, 16).replace('T', ' ')}. You may update your submission before the deadline.
                  </div>
                )}
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Answer / Submission Notes</label>
                  <textarea
                    rows={3}
                    className="input-field"
                    placeholder="Write your solution notes or summary..."
                    value={submissionText}
                    onChange={(e) => setSubmissionText(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Upload Answer File (PDF, DOC, ZIP, Image)</label>
                  <input
                    type="file"
                    className="input-field"
                    onChange={(e) => setAnswerFile(e.target.files?.[0] || null)}
                  />
                  {activeAssignment.SubmissionFileId && !answerFile && (
                    <p className="mt-1 text-[11px] text-slate-500">
                      Current uploaded file: {activeAssignment.SubmissionFileName}
                    </p>
                  )}
                </div>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setActiveAssignment(null)} className="btn-secondary">Cancel</button>
                  <button type="submit" disabled={submitting} className="btn-primary">
                    {submitting ? 'Submitting...' : activeAssignment.SubmissionStatus === 'SUBMITTED' ? 'Update Submission' : 'Submit Assignment'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

export function StudentDashboardPage() {
  const dispatch = useDispatch();
  const data = useSelector((state) => state.panels.studentDashboard);

  useEffect(() => {
    dispatch(fetchStudentDashboard());
  }, [dispatch]);

  const downloadMarksheet = async () => {
    const { objectUrl } = await dispatch(downloadStudentMarksheetPdf()).unwrap();
    window.open(objectUrl, '_blank');
  };

  const p = data?.profile || {};
  const att = data?.attendance || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Student Dashboard</h2>
          <p className="text-sm text-slate-500">{p.StudentName} • {p.AdmissionNo} • Roll: {p.RollNo}</p>
        </div>
        <button onClick={downloadMarksheet} className="btn-primary">Download Marksheet PDF</button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Attendance %" value={`${att.AttendancePercentage ?? 100}%`} subtitle={`${att.PresentCount || 0} / ${att.TotalClasses || 0} classes`} icon={CalendarCheck} />
        <StatCard title="Eligible Assignments" value={data?.assignments?.length || 0} icon={FileText} accent="bg-indigo-50 text-indigo-700" />
        <StatCard title="Exam Results" value={data?.marks?.length || 0} icon={Award} accent="bg-emerald-50 text-emerald-700" />
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-800">Recent Assignments</h3>
        <DataTable
          keyField="AssignmentId"
          rows={(data?.assignments || []).slice(0, 5)}
          columns={[
            { key: 'Title', header: 'Title' },
            { key: 'SubjectName', header: 'Subject' },
            { key: 'TeacherName', header: 'Teacher', render: (r) => r.TeacherName || '-' },
            { key: 'DueDate', header: 'Due Date', render: (r) => String(r.DueDate).slice(0, 16).replace('T', ' ') },
            { key: 'SubmissionStatus', header: 'Status', render: (r) => <StatusBadge status={r.SubmissionStatus || 'PENDING'} /> },
            {
              key: 'MarksObtained',
              header: 'Marks',
              render: (r) => (r.SubmissionStatus === 'CHECKED' ? `${r.MarksObtained} / ${r.MaxMarks}` : '-'),
            },
          ]}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-slate-800">My Exam Marks</h3>
          <DataTable
            keyField="ExamMarkId"
            rows={data?.marks || []}
            emptyMessage="No published results yet."
            columns={[
              { key: 'ExamName', header: 'Exam' },
              { key: 'SubjectName', header: 'Subject' },
              { key: 'MaxMarks', header: 'Max' },
              { key: 'MarksObtained', header: 'Obtained' },
              { key: 'Grade', header: 'Grade' },
            ]}
          />
        </div>
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-slate-800">My Timetable</h3>
          <DataTable
            keyField="TimetableId"
            rows={(data?.timetable || []).slice(0, 10)}
            emptyMessage="No timetable scheduled yet."
            columns={[
              { key: 'DayOfWeek', header: 'Day' },
              { key: 'StartTime', header: 'Time', render: (r) => `${r.StartTime || '-'} - ${r.EndTime || '-'}` },
              { key: 'SubjectName', header: 'Subject' },
              { key: 'RoomNo', header: 'Room' },
            ]}
          />
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-800">Announcements</h3>
        <DataTable
          keyField="NoticeId"
          rows={(data?.notices || []).slice(0, 5)}
          emptyMessage="No announcements available."
          columns={[
            { key: 'Title', header: 'Title' },
            { key: 'Content', header: 'Message', render: (r) => <span className="line-clamp-2 max-w-md text-xs">{r.Content}</span> },
            { key: 'PublishDate', header: 'Date', render: (r) => String(r.PublishDate).slice(0, 10) },
          ]}
        />
      </div>
    </div>
  );
}

export function StudentSectionPage({ section }) {
  const dispatch = useDispatch();
  const data = useSelector((state) => state.panels.studentDashboard);
  const [leaveForm, setLeaveForm] = useState({ fromDate: '', toDate: '', reason: '' });
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '' });

  const load = () => dispatch(fetchStudentDashboard());
  useEffect(() => { load(); }, [dispatch]); // eslint-disable-line react-hooks/exhaustive-deps

  const applyLeave = async (e) => {
    e.preventDefault();
    await dispatch(applyStudentLeave(leaveForm)).unwrap();
    setLeaveForm({ fromDate: '', toDate: '', reason: '' });
    load();
  };

  const changePwd = async (e) => {
    e.preventDefault();
    await dispatch(changePassword(pwdForm)).unwrap();
    setPwdForm({ currentPassword: '', newPassword: '' });
    alert('Password changed successfully!');
  };

  if (!data) return <div className="text-sm text-slate-500">Loading...</div>;

  if (section === 'profile') {
    const p = data.profile;
    return (
      <div className="card p-6 space-y-3">
        <h2 className="text-lg font-bold text-slate-900">Profile & Admission Details</h2>
        <div className="grid gap-3 text-sm sm:grid-cols-2">
          <p><strong>Name:</strong> {p.StudentName}</p>
          <p><strong>Admission No:</strong> {p.AdmissionNo}</p>
          <p><strong>Roll No:</strong> {p.RollNo}</p>
          <p><strong>Course:</strong> {p.CourseName}</p>
          <p><strong>Semester:</strong> {p.SemesterName || '-'}</p>
          <p><strong>Class / Section:</strong> {p.ClassName || '-'} {p.SectionName || ''}</p>
          <p><strong>Session:</strong> {p.SessionName}</p>
          <p><strong>Batch:</strong> {p.AdmissionBatch || '-'}</p>
          <p><strong>Mobile:</strong> {p.MobileNumber}</p>
          <p><strong>Email:</strong> {p.Email || '-'}</p>
        </div>
      </div>
    );
  }

  if (section === 'schedule') {
    return (
      <div className="space-y-6">
        <h2 className="text-xl font-bold text-slate-900">Timetable & Notices</h2>
        <DataTable
          keyField="TimetableId"
          rows={data.timetable || []}
          columns={[
            { key: 'DayOfWeek', header: 'Day' },
            { key: 'StartTime', header: 'Start' },
            { key: 'EndTime', header: 'End' },
            { key: 'SubjectName', header: 'Subject' },
            { key: 'StaffName', header: 'Faculty' },
            { key: 'RoomNo', header: 'Room' },
          ]}
        />
        <DataTable
          keyField="NoticeId"
          rows={data.notices || []}
          columns={[
            { key: 'Title', header: 'Notice' },
            { key: 'Content', header: 'Details' },
            { key: 'PublishDate', header: 'Date', render: (r) => String(r.PublishDate).slice(0, 10) },
          ]}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-slate-900">Leave Application & Security</h2>
      <form onSubmit={applyLeave} className="card grid gap-3 p-4 sm:grid-cols-4">
        <input type="date" className="input-field" required value={leaveForm.fromDate} onChange={(e) => setLeaveForm({ ...leaveForm, fromDate: e.target.value })} />
        <input type="date" className="input-field" required value={leaveForm.toDate} onChange={(e) => setLeaveForm({ ...leaveForm, toDate: e.target.value })} />
        <input className="input-field" placeholder="Leave Reason *" required value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} />
        <button type="submit" className="btn-primary">Submit Leave</button>
      </form>
      <DataTable
        keyField="LeaveId"
        rows={data.myLeaves || []}
        columns={[
          { key: 'FromDate', header: 'From', render: (r) => String(r.FromDate).slice(0, 10) },
          { key: 'ToDate', header: 'To', render: (r) => String(r.ToDate).slice(0, 10) },
          { key: 'Reason', header: 'Reason' },
          { key: 'ApprovalStatus', header: 'Status', render: (r) => <StatusBadge status={r.ApprovalStatus} /> },
        ]}
      />
      <form onSubmit={changePwd} className="card grid gap-3 p-4 sm:grid-cols-3">
        <input type="password" className="input-field" placeholder="Current Password" required value={pwdForm.currentPassword} onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })} />
        <input type="password" className="input-field" placeholder="New Password (8+ chars)" required value={pwdForm.newPassword} onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })} />
        <button type="submit" className="btn-secondary">Change Password</button>
      </form>
    </div>
  );
}
