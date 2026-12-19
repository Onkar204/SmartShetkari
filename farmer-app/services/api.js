import axios from 'axios';

const BASE_URL = 'http://10.109.34.105:5000/api'; // Replace with your PC's IP

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
});

// Auth
export const sendOTP = (identifier) =>
  api.post('/farmer-auth/send-otp', { identifier });

export const verifyOTP = (identifier, otp) =>
  api.post('/farmer-auth/verify-otp', { identifier, otp });

// Farmer
export const getFarmerProfile = (token) =>
  api.get('/farmers/profile', {
    headers: { Authorization: `Bearer ${token}` }
  });

// Schemes
export const getEligibleSchemes = (token) =>
  api.get('/schemes/eligible', {
    headers: { Authorization: `Bearer ${token}` }
  });

// Applications
export const applyForScheme = (token, scheme_id) =>
  api.post('/applications/apply', { scheme_id }, {
    headers: { Authorization: `Bearer ${token}` }
  });

export const getMyApplications = (token) =>
  api.get('/applications/my', {
    headers: { Authorization: `Bearer ${token}` }
  });

// Documents
export const getRequiredDocuments = (token, scheme_id) =>
  api.get(`/documents/required/${scheme_id}`, {
    headers: { Authorization: `Bearer ${token}` }
  });

export const uploadDocument = (token, formData, document_code) =>
  api.post(`/documents/upload?document_code=${document_code}`, formData, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'multipart/form-data'
    }
  });

// Notifications
export const getNotifications = (token) =>
  api.get('/notifications', {
    headers: { Authorization: `Bearer ${token}` }
  });

export const markNotificationRead = (token, id) =>
  api.put(`/notifications/${id}/read`, {}, {
    headers: { Authorization: `Bearer ${token}` }
  });

export default api;