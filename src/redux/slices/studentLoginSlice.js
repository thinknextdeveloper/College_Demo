import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import apiClient from '../../services/apiClient';
import { createBlobUrlFromResponse, extractApiError } from '../thunkHelper';

export const fetchStudentLogins = createAsyncThunk(
  'studentLogins/fetchList',
  async (params, { rejectWithValue }) => {
    try {
      const res = await apiClient.get('/college/student-logins', { params });
      return {
        rows: res.data.data || [],
        total: res.data.meta?.pagination?.total || 0,
      };
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load students'));
    }
  }
);

export const fetchStudentLoginBatches = createAsyncThunk(
  'studentLogins/fetchBatches',
  async (_, { rejectWithValue }) => {
    try {
      const res = await apiClient.get('/college/student-logins/batches');
      return res.data.data || [];
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load admission batches'));
    }
  }
);

export const previewStudentBulkOp = createAsyncThunk(
  'studentLogins/previewBulk',
  async ({ mode, operationType, filters, studentIds }, { rejectWithValue }) => {
    try {
      const res = await apiClient.post('/college/student-logins/preview', {
        mode,
        operationType,
        filters,
        studentIds,
      });
      return {
        ...res.data.data,
        studentIds,
        filtersSnapshot: { ...filters },
      };
    } catch (err) {
      return rejectWithValue(
        extractApiError(err, 'Cannot preview this action with current selection/filters.')
      );
    }
  }
);

export const executeStudentBulkOp = createAsyncThunk(
  'studentLogins/executeBulk',
  async ({ operationType, mode, filters, studentIds, sendEmails }, { rejectWithValue }) => {
    try {
      const endpoint =
        operationType === 'RESET_PASSWORD'
          ? '/college/student-logins/bulk-reset'
          : '/college/student-logins/bulk-generate';
      const res = await apiClient.post(endpoint, {
        mode,
        filters,
        studentIds,
        sendEmails,
      });
      return {
        report: res.data.data,
        message: res.data.message,
      };
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Bulk operation failed'));
    }
  }
);

export const auditStudentExport = createAsyncThunk(
  'studentLogins/auditExport',
  async (payload, { rejectWithValue }) => {
    try {
      await apiClient.post('/college/student-logins/export-audit', payload);
      return true;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to log credential export audit'));
    }
  }
);

export const exportStudentCredentialsExcel = createAsyncThunk(
  'studentLogins/exportExcel',
  async ({ rows, operationType }, { rejectWithValue }) => {
    try {
      const res = await apiClient.post(
        '/college/student-logins/export-excel',
        { rows, operationType },
        { responseType: 'blob' }
      );
      return { objectUrl: createBlobUrlFromResponse(res) };
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to export Excel report'));
    }
  }
);

const initialState = {
  rows: [],
  total: 0,
  batches: [],
  previewResult: null,
  resultReport: null,
  status: 'idle',
  actionStatus: 'idle',
  error: null,
};

const studentLoginSlice = createSlice({
  name: 'studentLogins',
  initialState,
  reducers: {
    clearPreviewResult(state) {
      state.previewResult = null;
    },
    clearResultReport(state) {
      state.resultReport = null;
    },
    clearStudentLoginError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchStudentLogins.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchStudentLogins.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.rows = action.payload.rows;
        state.total = action.payload.total;
      })
      .addCase(fetchStudentLogins.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
      })
      .addCase(fetchStudentLoginBatches.fulfilled, (state, action) => {
        state.batches = action.payload;
      })
      .addCase(previewStudentBulkOp.pending, (state) => {
        state.actionStatus = 'loading';
        state.error = null;
      })
      .addCase(previewStudentBulkOp.fulfilled, (state, action) => {
        state.actionStatus = 'succeeded';
        state.previewResult = action.payload;
      })
      .addCase(previewStudentBulkOp.rejected, (state, action) => {
        state.actionStatus = 'failed';
        state.error = action.payload;
      })
      .addCase(executeStudentBulkOp.pending, (state) => {
        state.actionStatus = 'loading';
        state.error = null;
      })
      .addCase(executeStudentBulkOp.fulfilled, (state, action) => {
        state.actionStatus = 'succeeded';
        state.previewResult = null;
        state.resultReport = action.payload.report;
      })
      .addCase(executeStudentBulkOp.rejected, (state, action) => {
        state.actionStatus = 'failed';
        state.error = action.payload;
      });

    [auditStudentExport, exportStudentCredentialsExcel].forEach((thunk) => {
      builder
        .addCase(thunk.pending, (state) => {
          state.actionStatus = 'loading';
        })
        .addCase(thunk.fulfilled, (state) => {
          state.actionStatus = 'succeeded';
        })
        .addCase(thunk.rejected, (state, action) => {
          state.actionStatus = 'failed';
          state.error = action.payload;
        });
    });
  },
});

export const { clearPreviewResult, clearResultReport, clearStudentLoginError } = studentLoginSlice.actions;
export default studentLoginSlice.reducer;
