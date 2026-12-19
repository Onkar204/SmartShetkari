import axios from "axios";

const API_URL = "http://10.109.34.105:5000/api";

const api = axios.create({
  baseURL: API_URL,
});

// Auto-attach token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("officer_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto-logout on 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("officer_token");
      localStorage.removeItem("officer_data");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

// Auth
export const officerLogin = (data) => api.post("/officer-auth/login", data);

// Applications
export const getPendingApplications = () => api.get("/officers/applications/pending");
export const getApplicationDetail = (id) => api.get(`/officers/applications/${id}`);
export const runAIScrutiny = (id) => api.post(`/officers/applications/${id}/ai-scrutiny`);
export const approveApplication = (id, data) => api.post(`/officers/applications/${id}/approve`, data);
export const rejectApplication = (id, data) => api.post(`/officers/applications/${id}/reject`, data);
export const sendBackApplication = (id, data) => api.post(`/officers/applications/${id}/send-back`, data);
export const getNotifications = () => api.get("/notifications");
export const markNotificationRead = (id) => api.put(`/notifications/${id}/read`);
export const markAllNotificationsRead = () => api.put("/notifications/mark-all-read");
export const addSchemeAndNotify = (data) =>
  api.post("/notifications/scheme/add", data);
export default api;