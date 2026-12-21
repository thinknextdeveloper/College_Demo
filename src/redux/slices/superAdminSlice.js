import { createAsyncThunk, createSlice, isAnyOf } from '@reduxjs/toolkit';
import apiClient from '../../services/apiClient';
import { extractApiError } from '../thunkHelper';

export const fetchSuperAdminDashboard = createAsyncThunk(
  'superAdmin/fetchDashboard',
  async (_, { rejectWithValue }) => {
    try {
      const res = await apiClient.get('/super-admin/dashboard');
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load dashboard'));
    }
  }
);

export const fetchColleges = createAsyncThunk(
  'superAdmin/fetchColleges',
  async (_, { rejectWithValue }) => {
    try {
      const res = await apiClient.get('/super-admin/colleges');
      return res.data.data || [];
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load colleges'));
    }
  }
);

export const createCollege = createAsyncThunk(
  'superAdmin/createCollege',
  async (form, { rejectWithValue }) => {
    try {
      const res = await apiClient.post('/super-admin/colleges', form);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to create college'));
    }
  }
);

export const updateCollege = createAsyncThunk(
  'superAdmin/updateCollege',
  async ({ collegeId, form }, { rejectWithValue }) => {
    try {
      const res = await apiClient.put(`/super-admin/colleges/${collegeId}`, form);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to update college'));
    }
  }
);

export const fetchCollegeAdmins = createAsyncThunk(
  'superAdmin/fetchCollegeAdmins',
  async (collegeId, { rejectWithValue }) => {
    try {
      const res = await apiClient.get(`/super-admin/colleges/${collegeId}/admins`);
      return res.data.data || [];
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to fetch college admins'));
    }
  }
);

export const createCollegeAdmin = createAsyncThunk(
  'superAdmin/createCollegeAdmin',
  async ({ collegeId, payload }, { rejectWithValue }) => {
    try {
      const res = await apiClient.post(`/super-admin/colleges/${collegeId}/admins`, payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to create college admin'));
    }
  }
);

export const updateCollegeAdmin = createAsyncThunk(
  'superAdmin/updateCollegeAdmin',
  async ({ collegeId, userId, payload }, { rejectWithValue }) => {
    try {
      const res = await apiClient.put(`/super-admin/colleges/${collegeId}/admins/${userId}`, payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to update college admin'));
    }
  }
);

export const toggleCollegeAdminStatus = createAsyncThunk(
  'superAdmin/toggleCollegeAdminStatus',
  async ({ collegeId, userId, isActive }, { rejectWithValue }) => {
    try {
      const res = await apiClient.patch(`/super-admin/colleges/${collegeId}/admins/${userId}/status`, { isActive });
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to update college admin status'));
    }
  }
);

export const resetCollegeAdminPassword = createAsyncThunk(
  'superAdmin/resetCollegeAdminPassword',
  async ({ collegeId, userId }, { rejectWithValue }) => {
    try {
      const res = await apiClient.post(`/super-admin/colleges/${collegeId}/admins/${userId}/reset-password`, {});
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to reset college admin password'));
    }
  }
);

export const toggleCollegeStatus = createAsyncThunk(
  'superAdmin/toggleCollegeStatus',
  async ({ collegeId, status }, { rejectWithValue }) => {
    try {
      await apiClient.patch(`/super-admin/colleges/${collegeId}/status`, { status });
      return { collegeId, status };
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to update college status'));
    }
  }
);

export const fetchCollegeModules = createAsyncThunk(
  'superAdmin/fetchCollegeModules',
  async (collegeId, { rejectWithValue }) => {
    try {
      const res = await apiClient.get(`/super-admin/colleges/${collegeId}/modules`);
      return res.data.data || [];
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to fetch modules'));
    }
  }
);

export const saveCollegeModules = createAsyncThunk(
  'superAdmin/saveCollegeModules',
  async ({ collegeId, modules }, { rejectWithValue }) => {
    try {
      await apiClient.put(`/super-admin/colleges/${collegeId}/modules`, { modules });
      return { collegeId, modules };
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to save module settings'));
    }
  }
);

export const fetchGlobalUsers = createAsyncThunk(
  'superAdmin/fetchGlobalUsers',
  async (params = {}, { rejectWithValue }) => {
    try {
      const cleanParams = {};
      Object.entries(params || {}).forEach(([k, v]) => {
        if (v !== '' && v !== null && v !== undefined) cleanParams[k] = v;
      });
      const res = await apiClient.get('/super-admin/users', { params: cleanParams });
      return { rows: res.data.data || [], meta: res.data.meta || null };
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load global users'));
    }
  }
);

export const fetchGlobalUserFilterOptions = createAsyncThunk(
  'superAdmin/fetchGlobalUserFilterOptions',
  async (collegeId = null, { rejectWithValue }) => {
    try {
      const params = collegeId ? { collegeId } : {};
      const res = await apiClient.get('/super-admin/users/filter-options', { params });
      return res.data.data || {};
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load user filter options'));
    }
  }
);

export const createGlobalUser = createAsyncThunk(
  'superAdmin/createGlobalUser',
  async (payload, { rejectWithValue }) => {
    try {
      const res = await apiClient.post('/super-admin/users', payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to create user'));
    }
  }
);

export const updateGlobalUser = createAsyncThunk(
  'superAdmin/updateGlobalUser',
  async ({ userId, payload }, { rejectWithValue }) => {
    try {
      const res = await apiClient.put(`/super-admin/users/${userId}`, payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to update user'));
    }
  }
);

export const updateGlobalUserStatus = createAsyncThunk(
  'superAdmin/updateGlobalUserStatus',
  async ({ userId, payload }, { rejectWithValue }) => {
    try {
      const res = await apiClient.patch(`/super-admin/users/${userId}/status`, payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to update user status'));
    }
  }
);

export const resetGlobalUserPassword = createAsyncThunk(
  'superAdmin/resetGlobalUserPassword',
  async (userId, { rejectWithValue }) => {
    try {
      const res = await apiClient.post(`/super-admin/users/${userId}/reset-password`, {});
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to reset user password'));
    }
  }
);

export const fetchSuperAdminOps = createAsyncThunk(
  'superAdmin/fetchOps',
  async (mode, { rejectWithValue }) => {
    try {
      const url =
        mode === 'loginHistory'
          ? '/super-admin/login-history'
          : mode === 'backups'
            ? '/super-admin/backups'
            : '/super-admin/activity-logs';
      const res = await apiClient.get(url);
      return res.data.data || [];
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load operations logs'));
    }
  }
);

export const triggerPlatformBackup = createAsyncThunk(
  'superAdmin/triggerBackup',
  async (_, { rejectWithValue }) => {
    try {
      const res = await apiClient.post('/super-admin/backups', {});
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to trigger backup'));
    }
  }
);

export const fetchSmtpAll = createAsyncThunk(
  'superAdmin/fetchSmtpAll',
  async (_, { rejectWithValue }) => {
    try {
      const [cfgRes, logsRes] = await Promise.all([
        apiClient.get('/super-admin/smtp-configs'),
        apiClient.get('/super-admin/email-logs'),
      ]);
      return {
        configs: cfgRes.data.data || [],
        emailLogs: logsRes.data.data || [],
      };
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load SMTP configuration'));
    }
  }
);

export const saveSmtpConfig = createAsyncThunk(
  'superAdmin/saveSmtpConfig',
  async ({ editingId, payload }, { rejectWithValue }) => {
    try {
      const res = editingId
        ? await apiClient.put(`/super-admin/smtp-configs/${editingId}`, payload)
        : await apiClient.post('/super-admin/smtp-configs', payload);
      return res.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to save SMTP configuration.'));
    }
  }
);

export const setDefaultSmtpConfig = createAsyncThunk(
  'superAdmin/setDefaultSmtpConfig',
  async (smtpConfigId, { rejectWithValue }) => {
    try {
      const res = await apiClient.patch(`/super-admin/smtp-configs/${smtpConfigId}/default`);
      return res.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to set default SMTP configuration.'));
    }
  }
);

export const toggleSmtpConfigStatus = createAsyncThunk(
  'superAdmin/toggleSmtpConfigStatus',
  async ({ smtpConfigId, isEnabled }, { rejectWithValue }) => {
    try {
      const res = await apiClient.patch(`/super-admin/smtp-configs/${smtpConfigId}/status`, { isEnabled });
      return res.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Could not update SMTP status.'));
    }
  }
);

export const testSmtpConnection = createAsyncThunk(
  'superAdmin/testSmtpConnection',
  async (smtpConfigId, { rejectWithValue }) => {
    try {
      const res = await apiClient.post(`/super-admin/smtp-configs/${smtpConfigId}/test-connection`);
      return res.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'SMTP connection verification failed.'));
    }
  }
);

export const sendSmtpTestEmail = createAsyncThunk(
  'superAdmin/sendSmtpTestEmail',
  async ({ smtpConfigId, payload }, { rejectWithValue }) => {
    try {
      const res = await apiClient.post(`/super-admin/smtp-configs/${smtpConfigId}/send-test`, payload);
      return res.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to send test email.'));
    }
  }
);

const initialState = {
  dashboard: null,
  colleges: [],
  collegeAdmins: [],
  collegeModules: [],
  globalUsers: [],
  globalUsersMeta: null,
  userFilterOptions: {
    colleges: [],
    roles: [],
    departments: [],
    courses: [],
    sessions: [],
    batches: [],
    admissionBatches: [],
    unlinkedStaff: [],
    unlinkedStudents: [],
  },
  opsRows: [],
  smtpConfigs: [],
  emailLogs: [],
  status: 'idle',
  actionStatus: 'idle',
  error: null,
};

const fetchThunks = [
  fetchSuperAdminDashboard,
  fetchColleges,
  fetchCollegeAdmins,
  fetchCollegeModules,
  fetchGlobalUsers,
  fetchGlobalUserFilterOptions,
  fetchSuperAdminOps,
  fetchSmtpAll,
];

const actionThunks = [
  createCollege,
  updateCollege,
  createCollegeAdmin,
  updateCollegeAdmin,
  toggleCollegeAdminStatus,
  resetCollegeAdminPassword,
  toggleCollegeStatus,
  saveCollegeModules,
  createGlobalUser,
  updateGlobalUser,
  updateGlobalUserStatus,
  resetGlobalUserPassword,
  triggerPlatformBackup,
  saveSmtpConfig,
  setDefaultSmtpConfig,
  toggleSmtpConfigStatus,
  testSmtpConnection,
  sendSmtpTestEmail,
];

const superAdminSlice = createSlice({
  name: 'superAdmin',
  initialState,
  reducers: {
    setCollegeModulesLocal(state, action) {
      state.collegeModules = action.payload;
    },
    clearSuperAdminError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // 1. Data reducers (all addCase calls must come before addMatcher)
    builder
      .addCase(fetchSuperAdminDashboard.fulfilled, (state, action) => {
        state.dashboard = action.payload;
      })
      .addCase(fetchColleges.fulfilled, (state, action) => {
        state.colleges = action.payload;
      })
      .addCase(fetchCollegeAdmins.fulfilled, (state, action) => {
        state.collegeAdmins = action.payload;
      })
      .addCase(fetchCollegeModules.fulfilled, (state, action) => {
        state.collegeModules = action.payload;
      })
      .addCase(fetchGlobalUsers.fulfilled, (state, action) => {
        state.globalUsers = action.payload.rows;
        state.globalUsersMeta = action.payload.meta;
      })
      .addCase(fetchGlobalUserFilterOptions.fulfilled, (state, action) => {
        state.userFilterOptions = { ...state.userFilterOptions, ...action.payload };
      })
      .addCase(fetchSuperAdminOps.fulfilled, (state, action) => {
        state.opsRows = action.payload;
      })
      .addCase(fetchSmtpAll.fulfilled, (state, action) => {
        state.smtpConfigs = action.payload.configs;
        state.emailLogs = action.payload.emailLogs;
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

export const { setCollegeModulesLocal, clearSuperAdminError } = superAdminSlice.actions;
export default superAdminSlice.reducer;