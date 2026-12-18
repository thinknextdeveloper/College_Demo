import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('erp_access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise = null;

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry && !originalRequest.url?.includes('/auth/login')) {
      originalRequest._retry = true;
      try {
        if (!refreshPromise) {
          const refreshToken = localStorage.getItem('erp_refresh_token');
          refreshPromise = axios.post(`${API_BASE_URL}/auth/refresh`, { refreshToken }, { withCredentials: true });
        }
        const res = await refreshPromise;
        refreshPromise = null;
        const { accessToken, refreshToken: newRefresh } = res.data.data;
        localStorage.setItem('erp_access_token', accessToken);
        if (newRefresh) localStorage.setItem('erp_refresh_token', newRefresh);
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return apiClient(originalRequest);
      } catch (refreshErr) {
        refreshPromise = null;
        localStorage.removeItem('erp_access_token');
        localStorage.removeItem('erp_refresh_token');
        return Promise.reject(refreshErr);
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
