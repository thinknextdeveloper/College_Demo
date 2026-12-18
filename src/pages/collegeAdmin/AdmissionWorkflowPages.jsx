import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Plus } from 'lucide-react';
import { DataTable, DynamicFieldsSection, Modal, StatusBadge } from '../../components/common/UIPrimitives';
import { PermissionGate } from '../../components/guards/RouteGuards';
import { fetchAcademicUrls } from '../../redux/slices/academicSlice';
import {
  addEnquiryFollowup,
  createAdmission,
  createEnquiry,
  createRegistration,
  decideAdmission,
  decideRegistration,
  downloadAdmissionPdf,
  fetchAdmissions,
  fetchEnquiries,
  fetchEnquiryCustomFields,
  fetchEnquiryFollowups,
  fetchRegistrations,
  verifyAdmissionDocs,
} from '../../redux/slices/admissionSlice';

const EMPTY_LIST = [];

export function EnquiriesPage() {
  const dispatch = useDispatch();
  const { enquiries: rows, followups, enquiryCustomFields: customFields } = useSelector((state) => state.admissions);
  const byUrl = useSelector((state) => state.academics.byUrl);
  const courses = byUrl['/college/academic/courses'] || EMPTY_LIST;
  const sessions = byUrl['/college/academic/sessions'] || EMPTY_LIST;
  const [open, setOpen] = useState(false);
  const [followupModal, setFollowupModal] = useState(null);
  const [followupForm, setFollowupForm] = useState({ outcomeStatus: 'FOLLOW_UP', nextFollowupDate: '', notes: '' });
  const [warning, setWarning] = useState('');
  const [form, setForm] = useState({ studentName: '', fatherOrGuardianName: '', mobileNumber: '', email: '', courseId: '', sessionId: '', enquirySource: 'Walk-in', followUpDate: '', customFields: {} });

  const load = () => dispatch(fetchEnquiries());
  useEffect(() => {
    load();
    dispatch(fetchAcademicUrls(['/college/academic/courses', '/college/academic/sessions']));
    dispatch(fetchEnquiryCustomFields());
  }, [dispatch]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (e) => {
    e.preventDefault();
    const data = await dispatch(
      createEnquiry({
        ...form,
        courseId: form.courseId ? Number(form.courseId) : null,
        sessionId: form.sessionId ? Number(form.sessionId) : null,
      })
    ).unwrap();
    if (data?.duplicateWarning) {
      setWarning(`Duplicate detected: ${data.duplicateWarning.EnquiryNo}`);
    } else setWarning('');
    setOpen(false);
    load();
  };

  const openFollowups = async (enq) => {
    await dispatch(fetchEnquiryFollowups(enq.EnquiryId)).unwrap();
    setFollowupModal(enq);
  };

  const addFollowup = async (e) => {
    e.preventDefault();
    await dispatch(addEnquiryFollowup({ enquiryId: followupModal.EnquiryId, payload: followupForm })).unwrap();
    setFollowupForm({ outcomeStatus: 'FOLLOW_UP', nextFollowupDate: '', notes: '' });
    openFollowups(followupModal);
    load();
  };

  const convertToReg = async (enq) => {
    if (!enq.CourseId || !enq.SessionId) return alert('Assign Course & Session before converting');
    await dispatch(createRegistration({ enquiryId: enq.EnquiryId, courseId: enq.CourseId, sessionId: enq.SessionId })).unwrap();
    load();
    alert('Converted to Registration!');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-900">Enquiry Management</h2>
        <PermissionGate permission="ENQUIRY.ADD">
          <button onClick={() => setOpen(true)} className="btn-primary"><Plus className="h-4 w-4" /> New Enquiry</button>
        </PermissionGate>
      </div>
      {warning && <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">{warning}</div>}
      <DataTable
        keyField="EnquiryId"
        rows={rows}
        columns={[
          { key: 'EnquiryNo', header: 'Enquiry No' },
          { key: 'StudentName', header: 'Student Name' },
          { key: 'MobileNumber', header: 'Mobile' },
          { key: 'CourseName', header: 'Course' },
          { key: 'Status', header: 'Status', render: (r) => <StatusBadge status={r.Status} /> },
          {
            key: 'actions',
            header: 'Actions',
            render: (r) => (
              <div className="flex flex-wrap gap-2">
                <button onClick={() => openFollowups(r)} className="btn-secondary px-2 py-1 text-xs">Follow-ups</button>
                <PermissionGate permission="REGISTRATION.ADD">
                  <button onClick={() => convertToReg(r)} className="btn-secondary px-2 py-1 text-xs">To Registration</button>
                </PermissionGate>
              </div>
            ),
          },
        ]}
      />
      <Modal open={open} title="New Student Enquiry" onClose={() => setOpen(false)}>
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
          <input className="input-field" placeholder="Student Name *" required value={form.studentName} onChange={(e) => setForm({ ...form, studentName: e.target.value })} />
          <input className="input-field" placeholder="Father / Guardian Name" value={form.fatherOrGuardianName} onChange={(e) => setForm({ ...form, fatherOrGuardianName: e.target.value })} />
          <input className="input-field" placeholder="Mobile Number *" required value={form.mobileNumber} onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })} />
          <input className="input-field" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <select className="input-field" value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })}>
            <option value="">Select Course</option>
            {courses.map((c) => <option key={c.CourseId} value={c.CourseId}>{c.CourseName}</option>)}
          </select>
          <select className="input-field" value={form.sessionId} onChange={(e) => setForm({ ...form, sessionId: e.target.value })}>
            <option value="">Select Session</option>
            {sessions.map((s) => <option key={s.SessionId} value={s.SessionId}>{s.SessionName}</option>)}
          </select>
          <input type="date" className="input-field" value={form.followUpDate} onChange={(e) => setForm({ ...form, followUpDate: e.target.value })} />
          <input className="input-field" placeholder="Enquiry Source" value={form.enquirySource} onChange={(e) => setForm({ ...form, enquirySource: e.target.value })} />
          <div className="sm:col-span-2">
            <DynamicFieldsSection
              fields={customFields}
              values={form.customFields}
              onChange={(k, v) => setForm({ ...form, customFields: { ...form.customFields, [k]: v } })}
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Enquiry</button>
          </div>
        </form>
      </Modal>
      <Modal open={Boolean(followupModal)} title={`Follow-up History — ${followupModal?.EnquiryNo}`} onClose={() => setFollowupModal(null)}>
        <form onSubmit={addFollowup} className="mb-4 grid gap-2 sm:grid-cols-3">
          <select className="input-field" value={followupForm.outcomeStatus} onChange={(e) => setFollowupForm({ ...followupForm, outcomeStatus: e.target.value })}>
            <option value="CONTACTED">CONTACTED</option>
            <option value="INTERESTED">INTERESTED</option>
            <option value="FOLLOW_UP">FOLLOW_UP</option>
            <option value="NOT_INTERESTED">NOT_INTERESTED</option>
          </select>
          <input type="date" className="input-field" value={followupForm.nextFollowupDate} onChange={(e) => setFollowupForm({ ...followupForm, nextFollowupDate: e.target.value })} />
          <input className="input-field" placeholder="Notes" value={followupForm.notes} onChange={(e) => setFollowupForm({ ...followupForm, notes: e.target.value })} />
          <button type="submit" className="btn-primary sm:col-span-3">Add Follow-up</button>
        </form>
        <div className="space-y-2 text-xs">
          {followups.length === 0 ? <p className="text-slate-500">No follow-ups recorded yet.</p> : followups.map((f) => (
            <div key={f.FollowupId} className="rounded border border-slate-200 p-2">
              <div className="flex justify-between font-semibold"><span>{f.OutcomeStatus}</span><span>{String(f.FollowupDate).slice(0, 10)}</span></div>
              <p className="mt-1 text-slate-600">{f.Notes || '-'}</p>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}

export function RegistrationsPage() {
  const dispatch = useDispatch();
  const rows = useSelector((state) => state.admissions.registrations);
  const byUrl = useSelector((state) => state.academics.byUrl);
  const courses = byUrl['/college/academic/courses'] || EMPTY_LIST;
  const sessions = byUrl['/college/academic/sessions'] || EMPTY_LIST;
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ studentName: '', mobileNumber: '', email: '', courseId: '', sessionId: '', previousQualification: '', percentageOrCgpa: '' });

  const load = () => dispatch(fetchRegistrations());
  useEffect(() => {
    load();
    dispatch(fetchAcademicUrls(['/college/academic/courses', '/college/academic/sessions']));
  }, [dispatch]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (e) => {
    e.preventDefault();
    await dispatch(createRegistration({ ...form, courseId: Number(form.courseId), sessionId: Number(form.sessionId) })).unwrap();
    setOpen(false);
    load();
  };

  const decide = async (id, approvalStatus) => {
    await dispatch(decideRegistration({ registrationId: id, approvalStatus })).unwrap();
    load();
  };

  const convertToAdmission = async (reg) => {
    await dispatch(createAdmission({ registrationId: reg.RegistrationId, courseId: reg.CourseId, sessionId: reg.SessionId })).unwrap();
    alert('Converted to Admission!');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-900">Registration Management</h2>
        <button onClick={() => setOpen(true)} className="btn-primary"><Plus className="h-4 w-4" /> New Registration</button>
      </div>
      <DataTable
        keyField="RegistrationId"
        rows={rows}
        columns={[
          { key: 'RegistrationNo', header: 'Reg No' },
          { key: 'StudentName', header: 'Student Name' },
          { key: 'CourseName', header: 'Course' },
          { key: 'ApprovalStatus', header: 'Status', render: (r) => <StatusBadge status={r.ApprovalStatus} /> },
          {
            key: 'actions',
            header: 'Actions',
            render: (r) => (
              <div className="flex gap-2">
                {r.ApprovalStatus === 'PENDING' && (
                  <>
                    <button onClick={() => decide(r.RegistrationId, 'APPROVED')} className="btn-secondary px-2 py-1 text-xs">Approve</button>
                    <button onClick={() => decide(r.RegistrationId, 'REJECTED')} className="btn-danger px-2 py-1 text-xs">Reject</button>
                  </>
                )}
                {r.ApprovalStatus === 'APPROVED' && (
                  <button onClick={() => convertToAdmission(r)} className="btn-primary px-2 py-1 text-xs">To Admission</button>
                )}
              </div>
            ),
          },
        ]}
      />
      <Modal open={open} title="New Registration" onClose={() => setOpen(false)}>
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
          <input className="input-field" placeholder="Student Name *" required value={form.studentName} onChange={(e) => setForm({ ...form, studentName: e.target.value })} />
          <input className="input-field" placeholder="Mobile *" required value={form.mobileNumber} onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })} />
          <input className="input-field" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <select className="input-field" required value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })}>
            <option value="">Select Course *</option>
            {courses.map((c) => <option key={c.CourseId} value={c.CourseId}>{c.CourseName}</option>)}
          </select>
          <select className="input-field" required value={form.sessionId} onChange={(e) => setForm({ ...form, sessionId: e.target.value })}>
            <option value="">Select Session *</option>
            {sessions.map((s) => <option key={s.SessionId} value={s.SessionId}>{s.SessionName}</option>)}
          </select>
          <input className="input-field" placeholder="Qualification" value={form.previousQualification} onChange={(e) => setForm({ ...form, previousQualification: e.target.value })} />
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Create Registration</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function AdmissionsPage() {
  const dispatch = useDispatch();
  const rows = useSelector((state) => state.admissions.admissions);
  const byUrl = useSelector((state) => state.academics.byUrl);
  const courses = byUrl['/college/academic/courses'] || EMPTY_LIST;
  const departments = byUrl['/college/academic/departments'] || EMPTY_LIST;
  const sessions = byUrl['/college/academic/sessions'] || EMPTY_LIST;
  const batches = byUrl['/college/academic/masters/batches?limit=200'] || EMPTY_LIST;
  const classes = byUrl['/college/academic/classes'] || EMPTY_LIST;
  const semesters = byUrl['/college/academic/semesters'] || EMPTY_LIST;
  const sections = byUrl['/college/academic/sections'] || EMPTY_LIST;
  const specializations = byUrl['/college/academic/masters/specializations?limit=200'] || EMPTY_LIST;
  const admissionTypes = byUrl['/college/academic/masters/admission-types?limit=200'] || EMPTY_LIST;
  const studentCategories = byUrl['/college/academic/masters/student-categories?limit=200'] || EMPTY_LIST;
  const houses = byUrl['/college/academic/masters/student-houses?limit=200'] || EMPTY_LIST;
  const shifts = byUrl['/college/academic/masters/shifts?limit=200'] || EMPTY_LIST;
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    studentName: '', mobileNumber: '', email: '', courseId: '', departmentId: '', sessionId: '', batchId: '',
    classId: '', semesterId: '', sectionId: '', specializationId: '', admissionTypeId: '', studentCategoryId: '',
    houseId: '', shiftId: '',
  });
  const [credsBanner, setCredsBanner] = useState(null);
  const load = () => dispatch(fetchAdmissions());
  useEffect(() => {
    load();
    dispatch(
      fetchAcademicUrls([
        '/college/academic/courses',
        '/college/academic/departments',
        '/college/academic/sessions',
        '/college/academic/masters/batches?limit=200',
        '/college/academic/classes',
        '/college/academic/semesters',
        '/college/academic/sections',
        '/college/academic/masters/specializations?limit=200',
        '/college/academic/masters/admission-types?limit=200',
        '/college/academic/masters/student-categories?limit=200',
        '/college/academic/masters/student-houses?limit=200',
        '/college/academic/masters/shifts?limit=200',
      ])
    );
  }, [dispatch]); // eslint-disable-line react-hooks/exhaustive-deps

  const createAdmissionHandler = async (e) => {
    e.preventDefault();
    await dispatch(
      createAdmission({
        ...form,
        courseId: Number(form.courseId),
        departmentId: form.departmentId ? Number(form.departmentId) : null,
        sessionId: Number(form.sessionId),
        batchId: form.batchId ? Number(form.batchId) : null,
        classId: form.classId ? Number(form.classId) : null,
        semesterId: form.semesterId ? Number(form.semesterId) : null,
        sectionId: form.sectionId ? Number(form.sectionId) : null,
        specializationId: form.specializationId ? Number(form.specializationId) : null,
        admissionTypeId: form.admissionTypeId ? Number(form.admissionTypeId) : null,
        studentCategoryId: form.studentCategoryId ? Number(form.studentCategoryId) : null,
        houseId: form.houseId ? Number(form.houseId) : null,
        shiftId: form.shiftId ? Number(form.shiftId) : null,
      })
    ).unwrap();
    setOpen(false);
    setForm({
      studentName: '', mobileNumber: '', email: '', courseId: '', departmentId: '', sessionId: '', batchId: '',
      classId: '', semesterId: '', sectionId: '', specializationId: '', admissionTypeId: '', studentCategoryId: '',
      houseId: '', shiftId: '',
    });
    load();
  };

  const verifyDocs = async (adm) => {
    await dispatch(verifyAdmissionDocs({ admissionId: adm.AdmissionId, status: 'VERIFIED' })).unwrap();
    load();
  };

  const approve = async (adm) => {
    const data = await dispatch(decideAdmission({ admissionId: adm.AdmissionId, approvalStatus: 'APPROVED' })).unwrap();
    setCredsBanner(data?.generatedCredentials || null);
    load();
  };

  const downloadPdf = async (id, type) => {
    const { objectUrl } = await dispatch(downloadAdmissionPdf({ admissionId: id, type })).unwrap();
    window.open(objectUrl, '_blank');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-900">Admission Management</h2>
        <button onClick={() => setOpen(true)} className="btn-primary"><Plus className="h-4 w-4" /> Direct Admission</button>
      </div>
      {credsBanner && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
          Student Account Auto-Generated — Username: <strong>{credsBanner.username}</strong> | Temporary Password: <strong>{credsBanner.temporaryPassword}</strong>
        </div>
      )}
      <DataTable
        keyField="AdmissionId"
        rows={rows}
        columns={[
          { key: 'AdmissionNo', header: 'Admission No' },
          { key: 'RollNo', header: 'Roll No' },
          { key: 'StudentName', header: 'Student' },
          { key: 'CourseName', header: 'Course' },
          { key: 'BatchName', header: 'Batch', render: (r) => r.BatchName || r.AdmissionBatch || '-' },
          { key: 'DocumentVerificationStatus', header: 'Docs', render: (r) => <StatusBadge status={r.DocumentVerificationStatus} /> },
          { key: 'ApprovalStatus', header: 'Approval', render: (r) => <StatusBadge status={r.ApprovalStatus} /> },
          {
            key: 'actions',
            header: 'Actions',
            render: (r) => (
              <div className="flex flex-wrap gap-2">
                {r.DocumentVerificationStatus === 'PENDING' && (
                  <button onClick={() => verifyDocs(r)} className="btn-secondary px-2 py-1 text-xs">Verify Docs</button>
                )}
                {r.ApprovalStatus === 'PENDING' && (
                  <button onClick={() => approve(r)} className="btn-primary px-2.5 py-1 text-xs">Approve & Create Account</button>
                )}
                {r.ApprovalStatus === 'APPROVED' && (
                  <>
                    <button onClick={() => downloadPdf(r.AdmissionId, 'letter-pdf')} className="btn-secondary px-2 py-1 text-xs">Letter PDF</button>
                    <button onClick={() => downloadPdf(r.AdmissionId, 'id-card-pdf')} className="btn-secondary px-2 py-1 text-xs">ID Card PDF</button>
                  </>
                )}
              </div>
            ),
          },
        ]}
      />
      <Modal open={open} title="New Direct Admission" onClose={() => setOpen(false)}>
        <form onSubmit={createAdmissionHandler} className="grid gap-3 sm:grid-cols-2">
          <input className="input-field" placeholder="Student Name *" required value={form.studentName} onChange={(e) => setForm({ ...form, studentName: e.target.value })} />
          <input className="input-field" placeholder="Mobile *" required value={form.mobileNumber} onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })} />
          <input className="input-field" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <select className="input-field" required value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })}>
            <option value="">Select Course *</option>
            {courses.map((c) => <option key={c.CourseId} value={c.CourseId}>{c.CourseName}</option>)}
          </select>
          <select className="input-field" required value={form.sessionId} onChange={(e) => setForm({ ...form, sessionId: e.target.value })}>
            <option value="">Select Session *</option>
            {sessions.map((s) => <option key={s.SessionId} value={s.SessionId}>{s.SessionName}</option>)}
          </select>
          <select className="input-field" value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
            <option value="">Department (Optional)</option>
            {departments.map((d) => <option key={d.DepartmentId} value={d.DepartmentId}>{d.DepartmentName}</option>)}
          </select>
          <select className="input-field" value={form.batchId} onChange={(e) => setForm({ ...form, batchId: e.target.value })}>
            <option value="">Batch (Optional)</option>
            {batches.map((b) => <option key={b.BatchId} value={b.BatchId}>{b.BatchName} ({b.BatchCode})</option>)}
          </select>
          <select className="input-field" value={form.classId} onChange={(e) => setForm({ ...form, classId: e.target.value })}>
            <option value="">Select Class (Optional)</option>
            {classes.map((cl) => <option key={cl.ClassId} value={cl.ClassId}>{cl.ClassName}</option>)}
          </select>
          <select className="input-field" value={form.semesterId} onChange={(e) => setForm({ ...form, semesterId: e.target.value })}>
            <option value="">Select Semester (Optional)</option>
            {semesters.map((sem) => <option key={sem.SemesterId} value={sem.SemesterId}>{sem.SemesterName}</option>)}
          </select>
          <select className="input-field" value={form.sectionId} onChange={(e) => setForm({ ...form, sectionId: e.target.value })}>
            <option value="">Select Section (Optional)</option>
            {sections.map((sec) => <option key={sec.SectionId} value={sec.SectionId}>{sec.ClassName} - {sec.SectionName}</option>)}
          </select>
          <select className="input-field" value={form.specializationId} onChange={(e) => setForm({ ...form, specializationId: e.target.value })}>
            <option value="">Specialization (Optional)</option>
            {specializations.map((sp) => <option key={sp.SpecializationId} value={sp.SpecializationId}>{sp.SpecializationName}</option>)}
          </select>
          <select className="input-field" value={form.admissionTypeId} onChange={(e) => setForm({ ...form, admissionTypeId: e.target.value })}>
            <option value="">Admission Type (Optional)</option>
            {admissionTypes.map((at) => <option key={at.AdmissionTypeId} value={at.AdmissionTypeId}>{at.TypeName}</option>)}
          </select>
          <select className="input-field" value={form.studentCategoryId} onChange={(e) => setForm({ ...form, studentCategoryId: e.target.value })}>
            <option value="">Student Category (Optional)</option>
            {studentCategories.map((sc) => <option key={sc.StudentCategoryId} value={sc.StudentCategoryId}>{sc.CategoryName}</option>)}
          </select>
          <select className="input-field" value={form.houseId} onChange={(e) => setForm({ ...form, houseId: e.target.value })}>
            <option value="">Student House (Optional)</option>
            {houses.map((h) => <option key={h.HouseId} value={h.HouseId}>{h.HouseName}</option>)}
          </select>
          <select className="input-field" value={form.shiftId} onChange={(e) => setForm({ ...form, shiftId: e.target.value })}>
            <option value="">Shift (Optional)</option>
            {shifts.map((sh) => <option key={sh.ShiftId} value={sh.ShiftId}>{sh.ShiftName}</option>)}
          </select>
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Create Admission</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
