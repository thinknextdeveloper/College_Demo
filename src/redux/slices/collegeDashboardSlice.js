import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import apiClient from '../../services/apiClient';
import { extractApiError } from '../thunkHelper';

export const fetchCollegeDashboard = createAsyncThunk(
  'collegeDashboard/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const res = await apiClient.get('/college/dashboard');
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load college dashboard'));
    }
  }
);

const collegeDashboardSlice = createSlice({
  name: 'collegeDashboard',
  initialState: {
    data: null,
    status: 'idle',
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCollegeDashboard.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchCollegeDashboard.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.data = action.payload;
      })
      .addCase(fetchCollegeDashboard.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
      });
  },
});

export default collegeDashboardSlice.reducer;
