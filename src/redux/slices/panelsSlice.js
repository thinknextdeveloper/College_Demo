import { createAsyncThunk, createSlice, isAnyOf } from '@reduxjs/toolkit';
import apiClient from '../../services/apiClient';
import { createBlobUrlFromResponse, extractApiError } from '../thunkHelper';

export const downloadSharedFile = createAsyncThunk(
  'panels/downloadFile',
  async (fileId, { rejectWithValue }) => {
    try {
      const res = await apiClient.get(`/files/${fileId}`, { responseType: 'blob' });
      return { objectUrl: createBlobUrlFromResponse(res) };
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to download file'));
    }
  }
);

export const fetchStaffDashboard = createAsyncThunk(
  'panels/fetchStaffDashboard',
  async (_, { rejectWithValue }) => {
    try {
      const res = await apiClient.get('/staff-panel/dashboard');
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load staff dashboard'));
    }
  }
);

export const fetchStaffStudents = createAsyncThunk(
  'panels/fetchStaffStudents',
  async (_, { rejectWithValue }) => {
    try {
      const res = await apiClient.get('/staff-panel/students');
      return res.data.data || [];
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load assigned students'));
    }
  }
);

export const applyStaffLeave = createAsyncThunk(
  'panels/applyStaffLeave',
  async (payload, { rejectWithValue }) => {
    try {
      const res = await apiClient.post('/staff-panel/leaves', payload);
      return res.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to submit leave application'));
    }
  }
);

export const fetchStudentDashboard = createAsyncThunk(
  'panels/fetchStudentDashboard',
  async (_, { rejectWithValue }) => {
    try {
      const res = await apiClient.get('/student-panel/dashboard');
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load student dashboard'));
    }
  }
);

export const fetchStudentAssignments = createAsyncThunk(
  'panels/fetchStudentAssignments',
  async (_, { rejectWithValue }) => {
    try {
      const res = await apiClient.get('/student-panel/assignments');
      return res.data.data || [];
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load assignments'));
    }
  }
);

export const submitStudentAssignment = createAsyncThunk(
  'panels/submitStudentAssignment',
  async ({ assignmentId, answerFile, existingAttachmentFileId, submissionText }, { rejectWithValue }) => {
    try {
      let attachmentFileId = existingAttachmentFileId || null;
      if (answerFile) {
        const fd = new FormData();
        fd.append('file', answerFile);
        fd.append('entityType', 'assignment_submission');
        fd.append('entityId', String(assignmentId));
        const upRes = await apiClient.post('/files/upload', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        attachmentFileId = upRes.data.data.FileId;
      }
      const res = await apiClient.post(`/student-panel/assignments/${assignmentId}/submit`, {
        submissionText,
        attachmentFileId,
      });
      return res.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Submission failed'));
    }
  }
);

export const downloadStudentMarksheetPdf = createAsyncThunk(
  'panels/downloadStudentMarksheetPdf',
  async (_, { rejectWithValue }) => {
    try {
      const res = await apiClient.get('/student-panel/marksheet/pdf', { responseType: 'blob' });
      return { objectUrl: createBlobUrlFromResponse(res) };
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to download marksheet PDF'));
    }
  }
);

export const applyStudentLeave = createAsyncThunk(
  'panels/applyStudentLeave',
  async (payload, { rejectWithValue }) => {
    try {
      const res = await apiClient.post('/student-panel/leaves', payload);
      return res.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to apply leave'));
    }
  }
);

const initialState = {
  staffDashboard: null,
  staffStudents: [],
  studentDashboard: null,
  studentAssignments: [],
  status: 'idle',
  actionStatus: 'idle',
  error: null,
};

const fetchThunks = [
  fetchStaffDashboard,
  fetchStaffStudents,
  fetchStudentDashboard,
  fetchStudentAssignments,
];

const actionThunks = [
  downloadSharedFile,
  applyStaffLeave,
  submitStudentAssignment,
  downloadStudentMarksheetPdf,
  applyStudentLeave,
];

const panelsSlice = createSlice({
  name: 'panels',
  initialState,
  reducers: {
    clearPanelsError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // 1. Data reducers (all addCase calls must come before addMatcher)
    builder
      .addCase(fetchStaffDashboard.fulfilled, (state, action) => {
        state.staffDashboard = action.payload;
      })
      .addCase(fetchStaffStudents.fulfilled, (state, action) => {
        state.staffStudents = action.payload;
      })
      .addCase(fetchStudentDashboard.fulfilled, (state, action) => {
        state.studentDashboard = action.payload;
      })
      .addCase(fetchStudentAssignments.fulfilled, (state, action) => {
        state.studentAssignments = action.payload;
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

export const { clearPanelsError } = panelsSlice.actions;
export default panelsSlice.reducer;