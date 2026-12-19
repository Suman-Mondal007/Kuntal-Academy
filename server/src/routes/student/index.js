import { Router } from 'express';
import {
  addDoubtFollowup,
  addSearchHistory,
  changeStudentPassword,
  createChangeRequest,
  createDoubt,
  getAttemptReview,
  getMockTestForTaking,
  getSearchHistory,
  getStudentAttendance,
  getStudentDashboard,
  getStudentDoubtDetail,
  getStudentTimetable,
  listMyChangeRequests,
  listNotifications,
  listStudentDoubts,
  listStudentFees,
  listStudentHomework,
  listStudentMockTests,
  listStudentNotes,
  listStudentNotices,
  listStudentResults,
  listStudentSyllabus,
  markAllNotificationsRead,
  markNoticeRead,
  markNotificationRead,
  submitDoubtFeedback,
  submitHomework,
  submitMockTest,
  updatePreferences,
  updateStudentProfile,
  uploadStudentProfilePhoto,
} from '../../controllers/student/index.js';
import {
  getStudentFeeReceipt,
  getStudentMonthlyFees,
  getStudentPaymentInfo,
  listStudentPaymentProofs,
  submitProofSchema,
  submitStudentPaymentProof,
} from '../../controllers/feesController.js';
import {
  createFeedbackSchema,
  createStudentFeedback,
  deleteStudentFeedback,
  listStudentFeedback,
} from '../../controllers/feedbackController.js';
import { protectAuth, protectStudent } from '../../middleware/auth.js';
import {
  doubtSubmitLimiter,
  feeProofLimiter,
  feedbackSubmitLimiter,
  uploadLimiter,
} from '../../middleware/rateLimiters.js';
import {
  uploadDoubtMedia,
  uploadHomeworkFiles,
  uploadPaymentScreenshot,
  uploadProfilePhoto,
} from '../../middleware/upload.js';
import { validate } from '../../middleware/validate.js';
import {
  addSearchHistorySchema,
  changeStudentPasswordSchema,
  createChangeRequestSchema,
  createDoubtSchema,
  doubtFeedbackSchema,
  doubtFollowupSchema,
  idParamSchema,
  submitHomeworkSchema,
  submitMockTestSchema,
  updatePreferencesSchema,
  updateProfileSchema,
} from '../../validators/studentValidators.js';

const router = Router();

// All /api/student/* endpoints require an approved student session
router.use(protectAuth, protectStudent);

// Dashboard
router.get('/dashboard', getStudentDashboard);

// Settings & Profile
router.patch('/profile', validate({ body: updateProfileSchema }), updateStudentProfile);
router.post('/profile-photo', uploadLimiter, uploadProfilePhoto, uploadStudentProfilePhoto);
router.patch(
  '/change-password',
  validate({ body: changeStudentPasswordSchema }),
  changeStudentPassword
);
router.post('/change-request', validate({ body: createChangeRequestSchema }), createChangeRequest);
router.get('/change-requests', listMyChangeRequests);
router.patch('/preferences', validate({ body: updatePreferencesSchema }), updatePreferences);

// Search History (YouTube Live Doubt Solve)
router.get('/search-history', getSearchHistory);
router.post('/search-history', validate({ body: addSearchHistorySchema }), addSearchHistory);

// Notifications
router.get('/notifications', listNotifications);
router.patch('/notifications/read-all', markAllNotificationsRead);
router.patch('/notifications/:id/read', validate({ params: idParamSchema }), markNotificationRead);

// Doubts
router.post(
  '/doubts',
  doubtSubmitLimiter,
  uploadDoubtMedia,
  validate({ body: createDoubtSchema }),
  createDoubt
);
router.get('/doubts', listStudentDoubts);
router.get('/doubts/:id', validate({ params: idParamSchema }), getStudentDoubtDetail);
router.post(
  '/doubts/:id/followup',
  validate({ params: idParamSchema, body: doubtFollowupSchema }),
  addDoubtFollowup
);
router.patch(
  '/doubts/:id/feedback',
  validate({ params: idParamSchema, body: doubtFeedbackSchema }),
  submitDoubtFeedback
);

// Notices
router.get('/notices', listStudentNotices);
router.patch('/notices/:id/read', validate({ params: idParamSchema }), markNoticeRead);

// Notes & Study Material
router.get('/notes', listStudentNotes);

// Syllabus (read-only)
router.get('/syllabus', listStudentSyllabus);

// Homework
router.get('/homework', listStudentHomework);
router.post(
  '/homework/:id/submit',
  uploadLimiter,
  uploadHomeworkFiles,
  validate({ params: idParamSchema, body: submitHomeworkSchema }),
  submitHomework
);

// Class Schedule
router.get('/timetable', getStudentTimetable);

// Mock Tests
router.get('/tests', listStudentMockTests);
router.get('/tests/attempts/:id', validate({ params: idParamSchema }), getAttemptReview);
router.get('/tests/:id', validate({ params: idParamSchema }), getMockTestForTaking);
router.post(
  '/tests/:id/submit',
  validate({ params: idParamSchema, body: submitMockTestSchema }),
  submitMockTest
);

// Results
router.get('/results', listStudentResults);

// Attendance
router.get('/attendance', getStudentAttendance);

// Fees & Receipts (Legacy + Monthly UPI/QR Upgrade)
router.get('/fees', listStudentFees);
router.get('/fees/monthly', getStudentMonthlyFees);
router.get('/fees/payment-info', getStudentPaymentInfo);
router.post(
  '/fees/proof',
  feeProofLimiter,
  uploadPaymentScreenshot,
  validate({ body: submitProofSchema }),
  submitStudentPaymentProof
);
router.get('/fees/proofs', listStudentPaymentProofs);
router.get('/fees/receipt/:id', validate({ params: idParamSchema }), getStudentFeeReceipt);

// Feedback
router.post(
  '/feedback',
  feedbackSubmitLimiter,
  validate({ body: createFeedbackSchema }),
  createStudentFeedback
);
router.get('/feedback', listStudentFeedback);
router.delete('/feedback/:id', validate({ params: idParamSchema }), deleteStudentFeedback);

export default router;
