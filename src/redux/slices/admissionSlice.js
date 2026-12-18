import { createAsyncThunk, createSlice, isAnyOf } from '@reduxjs/toolkit';
import apiClient from '../../services/apiClient';
import { createBlobUrlFromResponse, extractApiError } from '../thunkHelper';

export const fetchEnquiries = createAsyncThunk(
  'admissions/fetchEnquiries',
  async (_, { rejectWithValue }) => {
    try {
      const res = await apiClient.get('/college/enquiries');
      return res.data.data || [];
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load enquiries'));
    }
  }
);

export const fetchEnquiryCustomFields = createAsyncThunk(
  'admissions/fetchEnquiryCustomFields',
  async (_, { rejectWithValue }) => {
    try {
      const res = await apiClient.get('/college/settings/custom-fields', { params: { moduleCode: 'ENQUIRY' } });
      return res.data.data || [];
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load custom fields'));
    }
  }
);

export const createEnquiry = createAsyncThunk(
  'admissions/createEnquiry',
  async (payload, { rejectWithValue }) => {
    try {
      const res = await apiClient.post('/college/enquiries', payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to create enquiry'));
    }
  }
);

export const fetchEnquiryFollowups = createAsyncThunk(
  'admissions/fetchEnquiryFollowups',
  async (enquiryId, { rejectWithValue }) => {
    try {
      const res = await apiClient.get(`/college/enquiries/${enquiryId}`);
      return res.data.data?.followups || [];
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load followups'));
    }
  }
);

export const addEnquiryFollowup = createAsyncThunk(
  'admissions/addEnquiryFollowup',
  async ({ enquiryId, payload }, { rejectWithValue }) => {
    try {
      const res = await apiClient.post(`/college/enquiries/${enquiryId}/followups`, payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to add followup'));
    }
  }
);

export const fetchRegistrations = createAsyncThunk(
  'admissions/fetchRegistrations',
  async (_, { rejectWithValue }) => {
    try {
      const res = await apiClient.get('/college/registrations');
      return res.data.data || [];
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load registrations'));
    }
  }
);

export const createRegistration = createAsyncThunk(
  'admissions/createRegistration',
  async (payload, { rejectWithValue }) => {
    try {
      const res = await apiClient.post('/college/registrations', payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to create registration'));
    }
  }
);

export const decideRegistration = createAsyncThunk(
  'admissions/decideRegistration',
  async ({ registrationId, approvalStatus }, { rejectWithValue }) => {
    try {
      await apiClient.patch(`/college/registrations/${registrationId}/decision`, { approvalStatus });
      return { registrationId, approvalStatus };
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to update registration'));
    }
  }
);

export const fetchAdmissions = createAsyncThunk(
  'admissions/fetchAdmissions',
  async (_, { rejectWithValue }) => {
    try {
      const res = await apiClient.get('/college/admissions');
      return res.data.data || [];
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load admissions'));
    }
  }
);

export const createAdmission = createAsyncThunk(
  'admissions/createAdmission',
  async (payload, { rejectWithValue }) => {
    try {
      const res = await apiClient.post('/college/admissions', payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to create admission'));
    }
  }
);

export const verifyAdmissionDocs = createAsyncThunk(
  'admissions/verifyAdmissionDocs',
  async ({ admissionId, status = 'VERIFIED' }, { rejectWithValue }) => {
    try {
      await apiClient.patch(`/college/admissions/${admissionId}/verify`, { status });
      return { admissionId, status };
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to verify documents'));
    }
  }
);

export const decideAdmission = createAsyncThunk(
  'admissions/decideAdmission',
  async ({ admissionId, approvalStatus = 'APPROVED' }, { rejectWithValue }) => {
    try {
      const res = await apiClient.patch(`/college/admissions/${admissionId}/decision`, { approvalStatus });
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to decide admission'));
    }
  }
);

export const downloadAdmissionPdf = createAsyncThunk(
  'admissions/downloadAdmissionPdf',
  async ({ admissionId, type }, { rejectWithValue }) => {
    try {
      const res = await apiClient.get(`/college/admissions/${admissionId}/${type}`, { responseType: 'blob' });
      return { objectUrl: createBlobUrlFromResponse(res) };
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to download admission PDF'));
    }
  }
);

const initialState = {
  enquiries: [],
  followups: [],
  enquiryCustomFields: [],
  registrations: [],
  admissions: [],
  status: 'idle',
  actionStatus: 'idle',
  error: null,
};

const fetchThunks = [
  fetchEnquiries,
  fetchEnquiryFollowups,
  fetchRegistrations,
  fetchAdmissions,
];

const actionThunks = [
  createEnquiry,
  addEnquiryFollowup,
  createRegistration,
  decideRegistration,
  createAdmission,
  verifyAdmissionDocs,
  decideAdmission,
  downloadAdmissionPdf,
];

const admissionSlice = createSlice({
  name: 'admissions',
  initialState,
  reducers: {
    clearAdmissionError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // 1. Data reducers (all addCase calls must come before addMatcher)
    builder
      .addCase(fetchEnquiries.fulfilled, (state, action) => {
        state.enquiries = action.payload;
      })
      .addCase(fetchEnquiryCustomFields.fulfilled, (state, action) => {
        state.enquiryCustomFields = action.payload;
      })
      .addCase(fetchEnquiryFollowups.fulfilled, (state, action) => {
        state.followups = action.payload;
      })
      .addCase(fetchRegistrations.fulfilled, (state, action) => {
        state.registrations = action.payload;
      })
      .addCase(fetchAdmissions.fulfilled, (state, action) => {
        state.admissions = action.payload;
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

export const { clearAdmissionError } = admissionSlice.actions;
export default admissionSlice.reducer;