import { api } from './api';

export const studentApi = {
  getDashboard: () => api.get('/student/dashboard'),
  updateProfile: (payload) => api.patch('/student/profile', payload),
  uploadProfilePhoto: (formData) =>
    api.post('/student/profile-photo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  changePassword: (payload) => api.patch('/student/change-password', payload),
  createChangeRequest: (payload) => api.post('/student/change-request', payload),
  listChangeRequests: () => api.get('/student/change-requests'),
  updatePreferences: (payload) => api.patch('/student/preferences', payload),

  getSearchHistory: () => api.get('/student/search-history'),
  addSearchHistory: (payload) => api.post('/student/search-history', payload),

  listNotifications: () => api.get('/student/notifications'),
  markNotificationRead: (id) => api.patch(`/student/notifications/${id}/read`),
  markAllNotificationsRead: () => api.patch('/student/notifications/read-all'),

  listNotices: (params) => api.get('/student/notices', { params }),
  markNoticeRead: (id) => api.patch(`/student/notices/${id}/read`),

  createDoubt: (formData, config) =>
    api.post('/student/doubts', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      ...config,
    }),
  listDoubts: (params) => api.get('/student/doubts', { params }),
  getDoubtDetail: (id) => api.get(`/student/doubts/${id}`),
  sendDoubtFollowup: (id, text) => api.post(`/student/doubts/${id}/followup`, { text }),
  submitDoubtFeedback: (id, payload) => api.patch(`/student/doubts/${id}/feedback`, payload),

  listNotes: (params) => api.get('/student/notes', { params }),
  listSyllabus: (params) => api.get('/student/syllabus', { params }),
  listHomework: () => api.get('/student/homework'),
  submitHomework: (id, formData) =>
    api.post(`/student/homework/${id}/submit`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  getTimetable: () => api.get('/student/timetable'),
  listTests: () => api.get('/student/tests'),
  getTestForTaking: (id) => api.get(`/student/tests/${id}`),
  submitTest: (id, payload) => api.post(`/student/tests/${id}/submit`, payload),
  getAttemptReview: (id) => api.get(`/student/tests/attempts/${id}`),
  listResults: () => api.get('/student/results'),
  getAttendance: (params) => api.get('/student/attendance', { params }),
  listFees: () => api.get('/student/fees'),
  getMonthlyFees: (params) => api.get('/student/fees/monthly', { params }),
  getPaymentInfo: () => api.get('/student/fees/payment-info'),
  submitPaymentProof: (formData, config) =>
    api.post('/student/fees/proof', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      ...config,
    }),
  listPaymentProofs: () => api.get('/student/fees/proofs'),
  getFeeReceipt: (id) => api.get(`/student/fees/receipt/${id}`),

  // Feedback
  createFeedback: (payload) => api.post('/student/feedback', payload),
  listFeedback: () => api.get('/student/feedback'),
  deleteFeedback: (id) => api.delete(`/student/feedback/${id}`),
};
