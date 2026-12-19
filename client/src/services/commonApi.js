import { api, getErrorMessage, resolveAssetUrl } from './api';

export { api, getErrorMessage, resolveAssetUrl };

export const commonApi = {
  getMe: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
  sendOtp: (payload) => api.post('/auth/send-otp', payload),
  verifyOtp: (payload) => api.post('/auth/verify-otp', payload),
};
