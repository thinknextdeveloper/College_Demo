import { createAsyncThunk, createSlice, isAnyOf } from '@reduxjs/toolkit';
import apiClient from '../../services/apiClient';
import { createBlobUrlFromResponse, extractApiError } from '../thunkHelper';

export const fetchAttendanceSummary = createAsyncThunk(
  'operations/fetchAttendanceSummary',
  async (_, { rejectWithValue }) => {
    try {
      const res = await apiClient.get('/college/attendance/summary');
      return res.data.data || [];
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load attendance summary'));
    }
  }
);

export const saveBulkAttendance = createAsyncThunk(
  'operations/saveBulkAttendance',
  async (payload, { rejectWithValue }) => {
    try {
      const res = await apiClient.post('/college/attendance/students', payload);
      return res.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to save attendance'));
    }
  }
);

export const triggerLowAttendanceAlerts = createAsyncThunk(
  'operations/triggerLowAlerts',
  async (threshold = 75, { rejectWithValue }) => {
    try {
      const res = await apiClient.post('/college/attendance/low-alerts', { threshold });
      return res.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to send low attendance alerts'));
    }
  }
);

export const fetchAssignments = createAsyncThunk(
  'operations/fetchAssignments',
  async (_, { rejectWithValue }) => {
    try {
      const res = await apiClient.get('/college/assignments');
      return res.data.data || [];
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load assignments'));
    }
  }
);

export const createAssignmentWithOptionalFile = createAsyncThunk(
  'operations/createAssignment',
  async ({ attachFile, payload }, { rejectWithValue }) => {
    try {
      let attachmentFileId = null;
      if (attachFile) {
        const fd = new FormData();
        fd.append('file', attachFile);
        fd.append('entityType', 'assignment');
        const up = await apiClient.post('/files/upload', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        attachmentFileId = up.data.data.FileId;
      }
      const res = await apiClient.post('/college/assignments', {
        ...payload,
        attachmentFileId,
      });
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to create assignment'));
    }
  }
);

export const fetchAssignmentSubmissions = createAsyncThunk(
  'operations/fetchAssignmentSubmissions',
  async (assignmentId, { rejectWithValue }) => {
    try {
      const res = await apiClient.get(`/college/assignments/${assignmentId}/submissions`);
      return res.data.data || [];
    } catch (err) {
      return rejectWithValue(
        extractApiError(err, 'Not authorized to view submissions for this assignment')
      );
    }
  }
);

export const gradeAssignmentSubmission = createAsyncThunk(
  'operations/gradeSubmission',
  async ({ submissionId, payload }, { rejectWithValue }) => {
    try {
      const res = await apiClient.patch(`/college/assignments/submissions/${submissionId}/grade`, payload);
      return res.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to grade submission'));
    }
  }
);

export const fetchExaminations = createAsyncThunk(
  'operations/fetchExaminations',
  async (_, { rejectWithValue }) => {
    try {
      const res = await apiClient.get('/college/examinations');
      return res.data.data || [];
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load examinations'));
    }
  }
);

export const createExamination = createAsyncThunk(
  'operations/createExamination',
  async (payload, { rejectWithValue }) => {
    try {
      const res = await apiClient.post('/college/examinations', payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to create examination'));
    }
  }
);

export const openExamMarksData = createAsyncThunk(
  'operations/openExamMarksData',
  async ({ classId, examinationId }, { rejectWithValue }) => {
    try {
      const [stuRes, mRes] = await Promise.all([
        apiClient.get('/college/students', { params: { classId } }),
        apiClient.get('/college/examinations/marks/list', { params: { examinationId } }),
      ]);
      return {
        students: stuRes.data.data || [],
        marks: mRes.data.data || [],
      };
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load exam marks data'));
    }
  }
);

export const saveExamMarks = createAsyncThunk(
  'operations/saveExamMarks',
  async ({ examinationId, entries }, { rejectWithValue }) => {
    try {
      const res = await apiClient.post(`/college/examinations/${examinationId}/marks`, { entries });
      return res.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to save marks'));
    }
  }
);

export const publishExamination = createAsyncThunk(
  'operations/publishExamination',
  async (examinationId, { rejectWithValue }) => {
    try {
      const res = await apiClient.patch(`/college/examinations/${examinationId}/publish`);
      return res.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to publish result'));
    }
  }
);

export const fetchCommunicationData = createAsyncThunk(
  'operations/fetchCommunicationData',
  async (_, { rejectWithValue }) => {
    try {
      const [nRes, lRes, eRes] = await Promise.all([
        apiClient.get('/college/communication/notices'),
        apiClient.get('/college/communication/leaves'),
        apiClient.get('/college/communication/email-logs').catch(() => ({ data: { data: [] } })),
      ]);
      return {
        notices: nRes.data.data || [],
        leaves: lRes.data.data || [],
        emailLogs: eRes.data.data || [],
      };
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load communication data'));
    }
  }
);

export const publishNotice = createAsyncThunk(
  'operations/publishNotice',
  async (payload, { rejectWithValue }) => {
    try {
      const res = await apiClient.post('/college/communication/notices', payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to publish notice'));
    }
  }
);

export const decideLeave = createAsyncThunk(
  'operations/decideLeave',
  async ({ leaveId, approvalStatus }, { rejectWithValue }) => {
    try {
      await apiClient.patch(`/college/communication/leaves/${leaveId}/decision`, { approvalStatus });
      return { leaveId, approvalStatus };
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to update leave status'));
    }
  }
);

export const fetchReport = createAsyncThunk(
  'operations/fetchReport',
  async ({ type, batchId }, { rejectWithValue }) => {
    try {
      const res = await apiClient.get(`/college/reports/${type}`, {
        params: batchId ? { batchId } : {},
      });
      return res.data.data || { rows: [], columns: [] };
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load report'));
    }
  }
);

export const downloadReport = createAsyncThunk(
  'operations/downloadReport',
  async ({ type, format, batchId }, { rejectWithValue }) => {
    try {
      const res = await apiClient.get(`/college/reports/${type}`, {
        params: { format, ...(batchId ? { batchId } : {}) },
        responseType: 'blob',
      });
      return { objectUrl: createBlobUrlFromResponse(res) };
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to export report'));
    }
  }
);

export const fetchRbacData = createAsyncThunk(
  'operations/fetchRbacData',
  async (_, { rejectWithValue }) => {
    try {
      const [rRes, pRes, hRes] = await Promise.all([
        apiClient.get('/college/rbac/roles'),
        apiClient.get('/college/rbac/permissions'),
        apiClient.get('/college/rbac/history'),
      ]);
      return {
        roles: rRes.data.data || [],
        catalog: pRes.data.data || [],
        history: hRes.data.data || [],
      };
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load RBAC settings'));
    }
  }
);

export const createRbacRole = createAsyncThunk(
  'operations/createRbacRole',
  async (payload, { rejectWithValue }) => {
    try {
      const res = await apiClient.post('/college/rbac/roles', payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to create role'));
    }
  }
);

export const fetchRolePermissions = createAsyncThunk(
  'operations/fetchRolePermissions',
  async (roleId, { rejectWithValue }) => {
    try {
      const res = await apiClient.get(`/college/rbac/roles/${roleId}/permissions`);
      return (res.data.data || []).map((p) => p.PermissionId);
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load role permissions'));
    }
  }
);

export const saveRolePermissions = createAsyncThunk(
  'operations/saveRolePermissions',
  async ({ roleId, permissionIds }, { rejectWithValue }) => {
    try {
      const res = await apiClient.put(`/college/rbac/roles/${roleId}/permissions`, {
        permissions: permissionIds.map((id) => ({ permissionId: id, isAllowed: true })),
      });
      return res.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to save permissions'));
    }
  }
);

export const fetchCollegeSettingsData = createAsyncThunk(
  'operations/fetchCollegeSettingsData',
  async (_, { rejectWithValue }) => {
    try {
      const [fieldsRes, settingsRes] = await Promise.all([
        apiClient.get('/college/settings/custom-fields'),
        apiClient.get('/college/settings').catch(() => ({ data: { data: null } })),
      ]);
      return {
        customFields: fieldsRes.data.data || [],
        collegeSettings: settingsRes.data.data?.college || null,
      };
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load college settings'));
    }
  }
);

export const addCustomField = createAsyncThunk(
  'operations/addCustomField',
  async (payload, { rejectWithValue }) => {
    try {
      const res = await apiClient.post('/college/settings/custom-fields', payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to add custom field'));
    }
  }
);

export const saveEmailBranding = createAsyncThunk(
  'operations/saveEmailBranding',
  async (payload, { rejectWithValue }) => {
    try {
      const res = await apiClient.put('/college/settings', payload);
      return res.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to save email branding'));
    }
  }
);

export const triggerCollegeBackup = createAsyncThunk(
  'operations/triggerCollegeBackup',
  async (_, { rejectWithValue }) => {
    try {
      const res = await apiClient.post('/college/settings/backups');
      return res.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to export backup'));
    }
  }
);

const initialState = {
  attendanceSummary: [],
  assignments: [],
  submissions: [],
  examinations: [],
  examMarksStudents: [],
  examMarksList: [],
  notices: [],
  leaves: [],
  emailLogs: [],
  report: { rows: [], columns: [] },
  roles: [],
  permissionsCatalog: [],
  rbacHistory: [],
  selectedRolePermissionIds: [],
  customFields: [],
  collegeSettings: null,
  status: 'idle',
  actionStatus: 'idle',
  error: null,
};

const fetchThunks = [
  fetchAttendanceSummary,
  fetchAssignments,
  fetchAssignmentSubmissions,
  fetchExaminations,
  openExamMarksData,
  fetchCommunicationData,
  fetchReport,
  fetchRbacData,
  fetchRolePermissions,
  fetchCollegeSettingsData,
];

const actionThunks = [
  saveBulkAttendance,
  triggerLowAttendanceAlerts,
  createAssignmentWithOptionalFile,
  gradeAssignmentSubmission,
  createExamination,
  saveExamMarks,
  publishExamination,
  publishNotice,
  decideLeave,
  downloadReport,
  createRbacRole,
  saveRolePermissions,
  addCustomField,
  saveEmailBranding,
  triggerCollegeBackup,
];

const operationsSlice = createSlice({
  name: 'operations',
  initialState,
  reducers: {
    clearOperationsError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // 1. Data reducers (all addCase calls must come before addMatcher)
    builder
      .addCase(fetchAttendanceSummary.fulfilled, (state, action) => {
        state.attendanceSummary = action.payload;
      })
      .addCase(fetchAssignments.fulfilled, (state, action) => {
        state.assignments = action.payload;
      })
      .addCase(fetchAssignmentSubmissions.fulfilled, (state, action) => {
        state.submissions = action.payload;
      })
      .addCase(fetchExaminations.fulfilled, (state, action) => {
        state.examinations = action.payload;
      })
      .addCase(openExamMarksData.fulfilled, (state, action) => {
        state.examMarksStudents = action.payload.students;
        state.examMarksList = action.payload.marks;
      })
      .addCase(fetchCommunicationData.fulfilled, (state, action) => {
        state.notices = action.payload.notices;
        state.leaves = action.payload.leaves;
        state.emailLogs = action.payload.emailLogs;
      })
      .addCase(fetchReport.fulfilled, (state, action) => {
        state.report = action.payload;
      })
      .addCase(fetchRbacData.fulfilled, (state, action) => {
        state.roles = action.payload.roles;
        state.permissionsCatalog = action.payload.catalog;
        state.rbacHistory = action.payload.history;
      })
      .addCase(fetchRolePermissions.fulfilled, (state, action) => {
        state.selectedRolePermissionIds = action.payload;
      })
      .addCase(fetchCollegeSettingsData.fulfilled, (state, action) => {
        state.customFields = action.payload.customFields;
        state.collegeSettings = action.payload.collegeSettings;
      });

    // 2. Shared loading / error status
    builder
      .addMatcher(isAnyOf(...fetchThunks.map((t) => t.pending)), (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addMatcher(isAnyOf(...fetchThunks.map((t) => t.fulfilled)), (state) => {
        state.status = 'succeeded';
      })
      .addMatcher(isAnyOf(...fetchThunks.map((t) => t.rejected)), (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
      })
      .addMatcher(isAnyOf(...actionThunks.map((t) => t.pending)), (state) => {
        state.actionStatus = 'loading';
        state.error = null;
      })
      .addMatcher(isAnyOf(...actionThunks.map((t) => t.fulfilled)), (state) => {
        state.actionStatus = 'succeeded';
      })
      .addMatcher(isAnyOf(...actionThunks.map((t) => t.rejected)), (state, action) => {
        state.actionStatus = 'failed';
        state.error = action.payload;
      });
  },
});

export const { clearOperationsError } = operationsSlice.actions;
export default operationsSlice.reducer;