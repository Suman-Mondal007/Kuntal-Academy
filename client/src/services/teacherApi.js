import { api } from './api';

export const teacherApi = {
  getDashboard: () => api.get('/teacher/dashboard'),
  getStats: () => api.get('/teacher/stats'),
  listStudents: (params) => api.get('/teacher/students', { params }),
  getStudentOverview: (id) => api.get(`/teacher/students/${id}/overview`),
  updateStudent: (id, payload) => api.patch(`/teacher/students/${id}`, payload),
  sendQuickMessage: (id, payload) => api.post(`/teacher/students/${id}/message`, payload),
  approveStudent: (id) => api.patch(`/teacher/students/${id}/approve`),
  rejectStudent: (id) => api.patch(`/teacher/students/${id}/reject`),
  bulkUpdateStudents: (payload) => api.patch('/teacher/students/bulk', payload),
  deleteStudent: (id) => api.delete(`/teacher/students/${id}`),
  bulkDeleteStudents: (status) => api.delete('/teacher/students', { params: { status } }),
  changePassword: (payload) => api.patch('/teacher/change-password', payload),

  listNotices: () => api.get('/teacher/notices'),
  createNotice: (formData) =>
    api.post('/teacher/notices', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  updateNotice: (id, formData) =>
    api.patch(`/teacher/notices/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  deleteNotice: (id) => api.delete(`/teacher/notices/${id}`),

  listDoubts: (params) => api.get('/teacher/doubts', { params }),
  getDoubtDetail: (id) => api.get(`/teacher/doubts/${id}`),
  replyDoubt: (id, formData) =>
    api.post(`/teacher/doubts/${id}/reply`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  updateDoubtStatus: (id, status) => api.patch(`/teacher/doubts/${id}/status`, { status }),

  // Attendance
  getAttendanceSheet: (params) => api.get('/teacher/attendance', { params }),
  markAttendance: (payload) => api.post('/teacher/attendance', payload),
  getAttendanceReport: (params) => api.get('/teacher/attendance/report', { params }),

  // Notes
  listNotes: (params) => api.get('/teacher/notes', { params }),
  createNote: (formData) =>
    api.post('/teacher/notes', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  updateNote: (id, formData) =>
    api.patch(`/teacher/notes/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  deleteNote: (id) => api.delete(`/teacher/notes/${id}`),

  // Syllabus
  listSyllabus: (params) => api.get('/teacher/syllabus', { params }),
  createSyllabus: (payload) => api.post('/teacher/syllabus', payload),
  updateSyllabus: (id, payload) => api.patch(`/teacher/syllabus/${id}`, payload),
  deleteSyllabus: (id) => api.delete(`/teacher/syllabus/${id}`),

  // Exams & Mock Tests
  listTests: () => api.get('/teacher/tests'),
  createTest: (payload) => api.post('/teacher/tests', payload),
  listTestAttempts: (id) => api.get(`/teacher/tests/${id}/attempts`),
  deleteTest: (id) => api.delete(`/teacher/tests/${id}`),

  // Results & Marks
  listResults: () => api.get('/teacher/results'),
  createResult: (payload) => api.post('/teacher/results', payload),
  deleteResult: (id) => api.delete(`/teacher/results/${id}`),

  // Homework
  listHomework: (params) => api.get('/teacher/homework', { params }),
  createHomework: (formData) =>
    api.post('/teacher/homework', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  listHomeworkSubmissions: (id) => api.get(`/teacher/homework/${id}/submissions`),
  reviewHomeworkSubmission: (id, payload) =>
    api.patch(`/teacher/homework/submissions/${id}/review`, payload),
  deleteHomework: (id) => api.delete(`/teacher/homework/${id}`),

  // Class Schedule / Timetable
  getTimetable: (cls) => api.get('/teacher/timetable', { params: { class: cls } }),
  saveTimetable: (payload) => api.put('/teacher/timetable', payload),

  // Fees & Payments (Legacy + Monthly UPI/QR Upgrade)
  listFees: () => api.get('/teacher/fees'),
  createFeeRecord: (payload) => api.post('/teacher/fees', payload),
  recordFeePayment: (id, payload) => api.post(`/teacher/fees/${id}/payments`, payload),
  sendFeeReminder: (id) => api.post(`/teacher/fees/${id}/remind`),
  deleteFeeRecord: (id) => api.delete(`/teacher/fees/${id}`),
  getPaymentSettings: () => api.get('/teacher/fees/payment-settings'),
  updatePaymentSettings: (formData) =>
    api.put('/teacher/fees/payment-settings', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  listPaymentProofs: (params) => api.get('/teacher/fees/proofs', { params }),
  approvePaymentProof: (id, payload) => api.patch(`/teacher/fees/proofs/${id}/approve`, payload),
  bulkApprovePaymentProofs: (ids) => api.patch('/teacher/fees/proofs/bulk-approve', { ids }),
  rejectPaymentProof: (id, payload) => api.patch(`/teacher/fees/proofs/${id}/reject`, payload),
  getTeacherMonthlyFees: (params) => api.get('/teacher/fees/monthly', { params }),
  updateMonthlyFeeStatus: (id, payload) => api.patch(`/teacher/fees/monthly/${id}`, payload),
  generateMonthlyFees: (payload) => api.post('/teacher/fees/generate', payload),
  sendMonthlyFeeReminders: (payload) => api.post('/teacher/fees/remind', payload),
  exportMonthlyFeesCsvUrl: (params) => {
    const base = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    const qs = new URLSearchParams(params || {}).toString();
    return `${base}/teacher/fees/export${qs ? `?${qs}` : ''}`;
  },
  updateStudentBillingStart: (id, billingStartMonth) =>
    api.patch(`/teacher/students/${id}/billing-start`, { billingStartMonth }),

  // Profile Change Requests
  listChangeRequests: () => api.get('/teacher/change-requests'),
  reviewChangeRequest: (id, payload) => api.patch(`/teacher/change-requests/${id}`, payload),

  // Feedback Inbox
  listFeedback: (params) => api.get('/teacher/feedback', { params }),
  getFeedbackStats: () => api.get('/teacher/feedback/stats'),
  updateFeedback: (id, payload) => api.patch(`/teacher/feedback/${id}`, payload),
  replyFeedback: (id, payload) => api.post(`/teacher/feedback/${id}/reply`, payload),
  deleteFeedback: (id) => api.delete(`/teacher/feedback/${id}`),
};
