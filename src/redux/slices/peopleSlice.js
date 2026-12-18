import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import apiClient from '../../services/apiClient';
import { extractApiError } from '../thunkHelper';

export const fetchStudents = createAsyncThunk(
  'people/fetchStudents',
  async (params = {}, { rejectWithValue }) => {
    try {
      const res = await apiClient.get('/college/students', { params });
      return res.data.data || [];
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load students'));
    }
  }
);

export const createStudent = createAsyncThunk(
  'people/createStudent',
  async (payload, { rejectWithValue }) => {
    try {
      const res = await apiClient.post('/college/students', payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to create student'));
    }
  }
);

export const promoteStudent = createAsyncThunk(
  'people/promoteStudent',
  async ({ studentId, actionType }, { rejectWithValue }) => {
    try {
      const res = await apiClient.post(`/college/students/${studentId}/promote`, { actionType });
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to promote student'));
    }
  }
);

export const restoreStudent = createAsyncThunk(
  'people/restoreStudent',
  async (studentId, { rejectWithValue }) => {
    try {
      const res = await apiClient.post(`/college/students/${studentId}/restore`);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to restore student'));
    }
  }
);

export const deleteStudent = createAsyncThunk(
  'people/deleteStudent',
  async (studentId, { rejectWithValue }) => {
    try {
      await apiClient.delete(`/college/students/${studentId}`);
      return studentId;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to delete student'));
    }
  }
);

export const fetchStaff = createAsyncThunk(
  'people/fetchStaff',
  async (params = {}, { rejectWithValue }) => {
    try {
      const res = await apiClient.get('/college/staff', { params });
      return res.data.data || [];
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load staff'));
    }
  }
);

export const createStaff = createAsyncThunk(
  'people/createStaff',
  async (payload, { rejectWithValue }) => {
    try {
      const res = await apiClient.post('/college/staff', payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to create staff account.'));
    }
  }
);

export const resetStaffPassword = createAsyncThunk(
  'people/resetStaffPassword',
  async (staffId, { rejectWithValue }) => {
    try {
      const res = await apiClient.post(`/college/staff/${staffId}/reset-password`, {});
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to reset staff password.'));
    }
  }
);

export const deleteStaff = createAsyncThunk(
  'people/deleteStaff',
  async (staffId, { rejectWithValue }) => {
    try {
      await apiClient.delete(`/college/staff/${staffId}`);
      return staffId;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to delete staff member.'));
    }
  }
);

const initialState = {
  students: [],
  staff: [],
  status: 'idle',
  actionStatus: 'idle',
  error: null,
};

const peopleSlice = createSlice({
  name: 'people',
  initialState,
  reducers: {
    clearPeopleError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchStudents.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchStudents.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.students = action.payload;
      })
      .addCase(fetchStudents.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
      })
      .addCase(fetchStaff.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchStaff.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.staff = action.payload;
      })
      .addCase(fetchStaff.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
      });

    [createStudent, promoteStudent, restoreStudent, deleteStudent, createStaff, resetStaffPassword, deleteStaff].forEach((thunk) => {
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

export const { clearPeopleError } = peopleSlice.actions;
export default peopleSlice.reducer;
