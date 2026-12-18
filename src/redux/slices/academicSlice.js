import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import apiClient from '../../services/apiClient';
import { extractApiError } from '../thunkHelper';

const safeGetList = (url) => apiClient.get(url).then((r) => r.data.data || []).catch(() => []);

export const fetchAcademicUrls = createAsyncThunk(
  'academics/fetchUrls',
  async (urls, { rejectWithValue }) => {
    try {
      const entries = await Promise.all(
        urls.map(async (url) => [url, await safeGetList(url)])
      );
      return Object.fromEntries(entries);
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load academic records'));
    }
  }
);

export const saveAcademicItem = createAsyncThunk(
  'academics/saveItem',
  async ({ tab, editingId, payload }, { rejectWithValue }) => {
    try {
      const res = editingId
        ? await apiClient.put(`/college/academic/${tab}/${editingId}`, payload)
        : await apiClient.post(`/college/academic/${tab}`, payload);
      return res.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, `Failed to save ${tab}`));
    }
  }
);

export const toggleAcademicItemStatus = createAsyncThunk(
  'academics/toggleStatus',
  async ({ endpoint, id, isActive }, { rejectWithValue }) => {
    try {
      const res = await apiClient.patch(`/college/academic/${endpoint}/${id}/status`, { isActive });
      return res.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to update status'));
    }
  }
);

export const setCurrentAcademicSession = createAsyncThunk(
  'academics/setCurrentSession',
  async (sessionId, { rejectWithValue }) => {
    try {
      const res = await apiClient.patch(`/college/academic/sessions/${sessionId}/current`);
      return res.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to set current session'));
    }
  }
);

export const deleteAcademicItem = createAsyncThunk(
  'academics/deleteItem',
  async ({ endpoint, id }, { rejectWithValue }) => {
    try {
      const res = await apiClient.delete(`/college/academic/${endpoint}/${id}`);
      return res.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Cannot delete referenced record'));
    }
  }
);

export const fetchBatchStudents = createAsyncThunk(
  'academics/fetchBatchStudents',
  async (batchId, { rejectWithValue }) => {
    try {
      const res = await apiClient.get(`/college/academic/batches/${batchId}/students`);
      return res.data.data || [];
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load batch students'));
    }
  }
);

export const fetchMasterList = createAsyncThunk(
  'academics/fetchMasterList',
  async (endpoint, { rejectWithValue }) => {
    try {
      const res = await apiClient.get(endpoint, { params: { limit: 200 } });
      return { endpoint, rows: res.data.data || [] };
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load records.'));
    }
  }
);

export const saveMasterRecord = createAsyncThunk(
  'academics/saveMasterRecord',
  async ({ endpoint, pkValue, payload }, { rejectWithValue }) => {
    try {
      const res = pkValue
        ? await apiClient.put(`${endpoint}/${pkValue}`, payload)
        : await apiClient.post(endpoint, payload);
      return res.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to save record.'));
    }
  }
);

export const toggleMasterRecordStatus = createAsyncThunk(
  'academics/toggleMasterStatus',
  async ({ endpoint, pkValue, isActive }, { rejectWithValue }) => {
    try {
      const res = await apiClient.patch(`${endpoint}/${pkValue}/status`, { isActive });
      return res.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Status update failed.'));
    }
  }
);

export const deleteMasterRecord = createAsyncThunk(
  'academics/deleteMasterRecord',
  async ({ endpoint, pkValue }, { rejectWithValue }) => {
    try {
      const res = await apiClient.delete(`${endpoint}/${pkValue}`);
      return res.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Cannot delete referenced record.'));
    }
  }
);

const initialState = {
  byUrl: {},
  batchStudents: [],
  mastersByEndpoint: {},
  masterStatusByEndpoint: {},
  status: 'idle',
  actionStatus: 'idle',
  error: null,
};

const academicSlice = createSlice({
  name: 'academics',
  initialState,
  reducers: {
    clearAcademicError(state) {
      state.error = null;
    },
    clearBatchStudents(state) {
      state.batchStudents = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAcademicUrls.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchAcademicUrls.fulfilled, (state, action) => {
        state.status = 'succeeded';
        Object.assign(state.byUrl, action.payload);
      })
      .addCase(fetchAcademicUrls.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
      })
      .addCase(fetchBatchStudents.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchBatchStudents.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.batchStudents = action.payload;
      })
      .addCase(fetchBatchStudents.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
      })
      .addCase(fetchMasterList.pending, (state, action) => {
        state.status = 'loading';
        state.masterStatusByEndpoint[action.meta.arg] = 'loading';
      })
      .addCase(fetchMasterList.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.mastersByEndpoint[action.payload.endpoint] = action.payload.rows;
        state.masterStatusByEndpoint[action.payload.endpoint] = 'succeeded';
      })
      .addCase(fetchMasterList.rejected, (state, action) => {
        state.status = 'failed';
        state.masterStatusByEndpoint[action.meta.arg] = 'failed';
        state.error = action.payload;
      });

    [
      saveAcademicItem,
      toggleAcademicItemStatus,
      setCurrentAcademicSession,
      deleteAcademicItem,
      saveMasterRecord,
      toggleMasterRecordStatus,
      deleteMasterRecord,
    ].forEach((thunk) => {
      builder
        .addCase(thunk.pending, (state) => {
          state.actionStatus = 'loading';
          state.error = null;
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

export const { clearAcademicError, clearBatchStudents } = academicSlice.actions;
export default academicSlice.reducer;
