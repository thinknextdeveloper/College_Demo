import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import apiClient from '../../services/apiClient';
import { extractApiError } from '../thunkHelper';

export const loadSession = createAsyncThunk('auth/loadSession', async (_, { rejectWithValue }) => {
  const token = localStorage.getItem('erp_access_token');
  if (!token) return null;
  try {
    const res = await apiClient.get('/auth/me');
    return res.data.data;
  } catch (err) {
    localStorage.removeItem('erp_access_token');
    localStorage.removeItem('erp_refresh_token');
    return rejectWithValue(extractApiError(err, 'Session expired'));
  }
});

export const loginUser = createAsyncThunk(
  'auth/login',
  async ({ collegeCode, username, password, loginType }, { rejectWithValue }) => {
    try {
      const res = await apiClient.post('/auth/login', { collegeCode, username, password, loginType });

      const { accessToken, refreshToken, user } = res.data.data;
      localStorage.setItem('erp_access_token', accessToken);
      if (refreshToken) localStorage.setItem('erp_refresh_token', refreshToken);
      return user;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Login failed. Please check your credentials.'));
    }
  });

export const logoutUser = createAsyncThunk('auth/logoutUser', async (_, { rejectWithValue }) => {
  try {
    await apiClient.post('/auth/logout');
  } catch (err) {
    // Clear tokens even if logout request fails
    localStorage.removeItem('erp_access_token');
    localStorage.removeItem('erp_refresh_token');
    return rejectWithValue(extractApiError(err, 'Logout failed'));
  }
  localStorage.removeItem('erp_access_token');
  localStorage.removeItem('erp_refresh_token');
  return null;
});

export const changePassword = createAsyncThunk('auth/changePassword', async (payload, { rejectWithValue }) => {
  try {
    const res = await apiClient.post('/auth/change-password', payload);
    return res.data;
  } catch (err) {
    return rejectWithValue(extractApiError(err, 'Failed to update password.'));
  }
});

export const searchGlobal = createAsyncThunk('auth/searchGlobal', async (q, { rejectWithValue }) => {
  try {
    const res = await apiClient.get('/shared/search', { params: { q } });
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractApiError(err, 'Search failed'));
  }
});

export const fetchNotifications = createAsyncThunk('auth/fetchNotifications', async (_, { rejectWithValue }) => {
  try {
    const res = await apiClient.get('/shared/notifications');
    return res.data.data || [];
  } catch (err) {
    return rejectWithValue(extractApiError(err, 'Failed to load notifications'));
  }
});

const initialState = {
  user: null,
  status: 'idle',
  loginStatus: 'idle',
  passwordStatus: 'idle',
  searchStatus: 'idle',
  notificationsStatus: 'idle',
  searchResults: null,
  notifications: [],
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearAuthError(state) {
      state.error = null;
    },
    clearSearchResults(state) {
      state.searchResults = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadSession.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(loadSession.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.user = action.payload;
        state.error = null;
      })
      .addCase(loadSession.rejected, (state, action) => {
        state.status = 'failed';
        state.user = null;
        state.error = action.payload || null;
      })
      .addCase(loginUser.pending, (state) => {
        state.loginStatus = 'loading';
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loginStatus = 'succeeded';
        state.status = 'succeeded';
        state.user = action.payload;
        state.error = null;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loginStatus = 'failed';
        state.error = action.payload;
      })
      .addCase(logoutUser.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.status = 'idle';
        state.loginStatus = 'idle';
        state.user = null;
        state.searchResults = null;
        state.notifications = [];
        state.error = null;
      })
      .addCase(logoutUser.rejected, (state) => {
        state.status = 'idle';
        state.loginStatus = 'idle';
        state.user = null;
      })
      .addCase(changePassword.pending, (state) => {
        state.passwordStatus = 'loading';
        state.error = null;
      })
      .addCase(changePassword.fulfilled, (state) => {
        state.passwordStatus = 'succeeded';
      })
      .addCase(changePassword.rejected, (state, action) => {
        state.passwordStatus = 'failed';
        state.error = action.payload;
      })
      .addCase(searchGlobal.pending, (state) => {
        state.searchStatus = 'loading';
      })
      .addCase(searchGlobal.fulfilled, (state, action) => {
        state.searchStatus = 'succeeded';
        state.searchResults = action.payload;
      })
      .addCase(searchGlobal.rejected, (state, action) => {
        state.searchStatus = 'failed';
        state.error = action.payload;
      })
      .addCase(fetchNotifications.pending, (state) => {
        state.notificationsStatus = 'loading';
      })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.notificationsStatus = 'succeeded';
        state.notifications = action.payload;
      })
      .addCase(fetchNotifications.rejected, (state, action) => {
        state.notificationsStatus = 'failed';
        state.error = action.payload;
      });
  },
});

export const { clearAuthError, clearSearchResults } = authSlice.actions;
export default authSlice.reducer;
