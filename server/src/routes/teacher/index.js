import { Router } from 'express';
import {
  approveStudent,
  bulkDeleteStudents,
  bulkUpdateStudents,
  changeTeacherPassword,
  createTeacherFeeRecord,
  createTeacherHomework,
  createTeacherMockTest,
  createTeacherNote,
  createTeacherNotice,
  createTeacherResult,
  createTeacherSyllabus,
  deleteStudent,
  deleteTeacherFeeRecord,
  deleteTeacherHomework,
  deleteTeacherMockTest,
  deleteTeacherNote,
  deleteTeacherNotice,
  deleteTeacherResult,
  deleteTeacherSyllabus,
  getTeacherAggregatedDashboard,
  getTeacherAttendanceReport,
  getTeacherAttendanceSheet,
  getTeacherDoubtDetail,
  getTeacherStats,
  getTeacherStudentOverview,
  getTeacherTimetable,
  listHomeworkSubmissions,
  listStudents,
  listTeacherChangeRequests,
  listTeacherDoubts,
  listTeacherFees,
  listTeacherHomework,
  listTeacherMockTests,
  listTeacherNotes,
  listTeacherNotices,
  listTeacherResults,
  listTeacherSyllabus,
  listTestAttemptsForTeacher,
  markTeacherAttendanceBatch,
  recordTeacherFeePayment,
  rejectStudent,
  replyTeacherDoubt,
  reviewHomeworkSubmission,
  reviewTeacherChangeRequest,
  sendFeeReminder,
  sendStudentQuickMessage,
  updateStudentByTeacher,
  updateTeacherDoubtStatus,
  updateTeacherNote,
  updateTeacherNotice,
  updateTeacherSyllabus,
  upsertTeacherTimetable,
} from '../../controllers/teacher/index.js';
import {
  approveProofSchema,
  approveTeacherPaymentProof,
  bulkApproveProofsSchema,
  bulkApproveTeacherPaymentProofs,
  exportTeacherMonthlyFeesCsv,
  generateMonthlyFeesSchema,
  getTeacherMonthlyFees,
  getTeacherPaymentSettings,
  listTeacherPaymentProofs,
  markMonthlyFeeSchema,
  rejectProofSchema,
  rejectTeacherPaymentProof,
  remindMonthlyFeesSchema,
  sendMonthlyFeeReminders,
  triggerGenerateMonthlyFees,
  updateBillingStartSchema,
  updatePaymentSettingsSchema,
  updateStudentBillingStartMonth,
  updateTeacherMonthlyFeeStatus,
  updateTeacherPaymentSettings,
} from '../../controllers/feesController.js';
import {
  deleteTeacherFeedback,
  getTeacherFeedbackStats,
  listTeacherFeedback,
  replyFeedbackSchema,
  replyTeacherFeedback,
  updateFeedbackSchema,
  updateTeacherFeedback,
} from '../../controllers/feedbackController.js';
import { protectAuth, protectTeacher } from '../../middleware/auth.js';
import { uploadLimiter } from '../../middleware/rateLimiters.js';
import { uploadDoubtMedia, uploadQrImage, uploadStudyMaterial } from '../../middleware/upload.js';
import { validate } from '../../middleware/validate.js';
import {
  bulkActionSchema,
  bulkDeleteQuerySchema,
  changeTeacherPasswordSchema,
  listStudentsQuerySchema,
  quickMessageSchema,
  studentIdParamSchema,
  updateStudentByTeacherSchema,
} from '../../validators/teacherValidators.js';
import {
  createFeeRecordSchema,
  createHomeworkSchema,
  createMockTestSchema,
  createNoteSchema,
  createNoticeSchema,
  createResultSchema,
  markAttendanceBatchSchema,
  recordFeePaymentSchema,
  reviewChangeRequestSchema,
  reviewSubmissionSchema,
  teacherDoubtReplySchema,
  teacherDoubtStatusSchema,
  upsertTimetableSchema,
} from '../../validators/teacherPortalValidators.js';
import {
  syllabusSchema,
  updateNoteSchema,
  updateSyllabusSchema,
} from '../../controllers/teacher/phase4Controller.js';

const router = Router();

// Every teacher route requires an authenticated teacher session
router.use(protectAuth, protectTeacher);

// Existing Admissions / Students / Account
router.get('/dashboard', getTeacherAggregatedDashboard);
router.get('/stats', getTeacherStats);
router.get('/students', validate({ query: listStudentsQuerySchema }), listStudents);
router.get('/students/:id/overview', validate({ params: studentIdParamSchema }), getTeacherStudentOverview);
router.patch(
  '/students/:id',
  validate({ params: studentIdParamSchema, body: updateStudentByTeacherSchema }),
  updateStudentByTeacher
);
router.post(
  '/students/:id/message',
  validate({ params: studentIdParamSchema, body: quickMessageSchema }),
  sendStudentQuickMessage
);

router.patch('/students/bulk', validate({ body: bulkActionSchema }), bulkUpdateStudents);
router.patch(
  '/students/:id/billing-start',
  validate({ params: studentIdParamSchema, body: updateBillingStartSchema }),
  updateStudentBillingStartMonth
);
router.patch('/students/:id/approve', validate({ params: studentIdParamSchema }), approveStudent);
router.patch('/students/:id/reject', validate({ params: studentIdParamSchema }), rejectStudent);

router.delete('/students/:id', validate({ params: studentIdParamSchema }), deleteStudent);
router.delete('/students', validate({ query: bulkDeleteQuerySchema }), bulkDeleteStudents);

router.patch('/change-password', validate({ body: changeTeacherPasswordSchema }), changeTeacherPassword);

// Notices
router.get('/notices', listTeacherNotices);
router.post(
  '/notices',
  uploadLimiter,
  uploadStudyMaterial,
  validate({ body: createNoticeSchema }),
  createTeacherNotice
);
router.patch(
  '/notices/:id',
  uploadLimiter,
  uploadStudyMaterial,
  validate({ params: studentIdParamSchema, body: createNoticeSchema }),
  updateTeacherNotice
);
router.delete('/notices/:id', validate({ params: studentIdParamSchema }), deleteTeacherNotice);

// Doubts Inbox
router.get('/doubts', listTeacherDoubts);
router.get('/doubts/:id', validate({ params: studentIdParamSchema }), getTeacherDoubtDetail);
router.post(
  '/doubts/:id/reply',
  uploadLimiter,
  uploadDoubtMedia,
  validate({ params: studentIdParamSchema, body: teacherDoubtReplySchema }),
  replyTeacherDoubt
);
router.patch(
  '/doubts/:id/status',
  validate({ params: studentIdParamSchema, body: teacherDoubtStatusSchema }),
  updateTeacherDoubtStatus
);

// Attendance
router.get('/attendance', getTeacherAttendanceSheet);
router.post(
  '/attendance',
  validate({ body: markAttendanceBatchSchema }),
  markTeacherAttendanceBatch
);
router.get('/attendance/report', getTeacherAttendanceReport);

// Notes & Study Material
router.get('/notes', listTeacherNotes);
router.post(
  '/notes',
  uploadLimiter,
  uploadStudyMaterial,
  validate({ body: createNoteSchema }),
  createTeacherNote
);
router.patch(
  '/notes/:id',
  uploadLimiter,
  uploadStudyMaterial,
  validate({ params: studentIdParamSchema, body: updateNoteSchema }),
  updateTeacherNote
);
router.delete('/notes/:id', validate({ params: studentIdParamSchema }), deleteTeacherNote);

// Syllabus
router.get('/syllabus', listTeacherSyllabus);
router.post('/syllabus', validate({ body: syllabusSchema }), createTeacherSyllabus);
router.patch(
  '/syllabus/:id',
  validate({ params: studentIdParamSchema, body: updateSyllabusSchema }),
  updateTeacherSyllabus
);
router.delete('/syllabus/:id', validate({ params: studentIdParamSchema }), deleteTeacherSyllabus);

// Mock Tests & Exams
router.get('/tests', listTeacherMockTests);
router.post('/tests', validate({ body: createMockTestSchema }), createTeacherMockTest);
router.get('/tests/:id/attempts', validate({ params: studentIdParamSchema }), listTestAttemptsForTeacher);
router.delete('/tests/:id', validate({ params: studentIdParamSchema }), deleteTeacherMockTest);

// Results & Marks
router.get('/results', listTeacherResults);
router.post('/results', validate({ body: createResultSchema }), createTeacherResult);
router.delete('/results/:id', validate({ params: studentIdParamSchema }), deleteTeacherResult);

// Homework
router.get('/homework', listTeacherHomework);
router.post(
  '/homework',
  uploadLimiter,
  uploadStudyMaterial,
  validate({ body: createHomeworkSchema }),
  createTeacherHomework
);
router.get('/homework/:id/submissions', validate({ params: studentIdParamSchema }), listHomeworkSubmissions);
router.patch(
  '/homework/submissions/:id/review',
  validate({ params: studentIdParamSchema, body: reviewSubmissionSchema }),
  reviewHomeworkSubmission
);
router.delete('/homework/:id', validate({ params: studentIdParamSchema }), deleteTeacherHomework);

// Class Schedule / Timetable
router.get('/timetable', getTeacherTimetable);
router.put('/timetable', validate({ body: upsertTimetableSchema }), upsertTeacherTimetable);

// Fees & Payments (place static sub-routes before /fees/:id)
router.get('/fees', listTeacherFees);
router.post('/fees', validate({ body: createFeeRecordSchema }), createTeacherFeeRecord);
router.get('/fees/payment-settings', getTeacherPaymentSettings);
router.put(
  '/fees/payment-settings',
  uploadLimiter,
  uploadQrImage,
  validate({ body: updatePaymentSettingsSchema }),
  updateTeacherPaymentSettings
);
router.get('/fees/proofs', listTeacherPaymentProofs);
router.patch(
  '/fees/proofs/bulk-approve',
  validate({ body: bulkApproveProofsSchema }),
  bulkApproveTeacherPaymentProofs
);
router.patch(
  '/fees/proofs/:id/approve',
  validate({ params: studentIdParamSchema, body: approveProofSchema }),
  approveTeacherPaymentProof
);
router.patch(
  '/fees/proofs/:id/reject',
  validate({ params: studentIdParamSchema, body: rejectProofSchema }),
  rejectTeacherPaymentProof
);
router.get('/fees/monthly', getTeacherMonthlyFees);
router.patch(
  '/fees/monthly/:id',
  validate({ params: studentIdParamSchema, body: markMonthlyFeeSchema }),
  updateTeacherMonthlyFeeStatus
);
router.post(
  '/fees/generate',
  validate({ body: generateMonthlyFeesSchema }),
  triggerGenerateMonthlyFees
);
router.post(
  '/fees/remind',
  validate({ body: remindMonthlyFeesSchema }),
  sendMonthlyFeeReminders
);
router.get('/fees/export', exportTeacherMonthlyFeesCsv);
router.post(
  '/fees/:id/payments',
  validate({ params: studentIdParamSchema, body: recordFeePaymentSchema }),
  recordTeacherFeePayment
);
router.post('/fees/:id/remind', validate({ params: studentIdParamSchema }), sendFeeReminder);
router.delete('/fees/:id', validate({ params: studentIdParamSchema }), deleteTeacherFeeRecord);

// Profile Change Requests
router.get('/change-requests', listTeacherChangeRequests);
router.patch(
  '/change-requests/:id',
  validate({ params: studentIdParamSchema, body: reviewChangeRequestSchema }),
  reviewTeacherChangeRequest
);

// Feedback Inbox
router.get('/feedback/stats', getTeacherFeedbackStats);
router.get('/feedback', listTeacherFeedback);
router.patch(
  '/feedback/:id',
  validate({ params: studentIdParamSchema, body: updateFeedbackSchema }),
  updateTeacherFeedback
);
router.post(
  '/feedback/:id/reply',
  validate({ params: studentIdParamSchema, body: replyFeedbackSchema }),
  replyTeacherFeedback
);
router.delete('/feedback/:id', validate({ params: studentIdParamSchema }), deleteTeacherFeedback);

export default router;
