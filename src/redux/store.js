import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import superAdminReducer from './slices/superAdminSlice';
import collegeDashboardReducer from './slices/collegeDashboardSlice';
import admissionReducer from './slices/admissionSlice';
import peopleReducer from './slices/peopleSlice';
import studentLoginReducer from './slices/studentLoginSlice';
import academicReducer from './slices/academicSlice';
import operationsReducer from './slices/operationsSlice';
import panelsReducer from './slices/panelsSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    superAdmin: superAdminReducer,
    collegeDashboard: collegeDashboardReducer,
    admissions: admissionReducer,
    people: peopleReducer,
    studentLogins: studentLoginReducer,
    academics: academicReducer,
    operations: operationsReducer,
    panels: panelsReducer,
  },
});

export default store;
