import { Router } from 'express';
import {
  approveStudent,
  bulkDeleteStudents,
  bulkUpdateStudents,
  changeTeacherPassword,
  deleteStudent,
  getTeacherStats,
  listStudents,
  rejectStudent,
} from '../controllers/teacherController.js';
import {
  createTeacherNotice,
  deleteTeacherNotice,
  getTeacherDoubtDetail,
  listTeacherDoubts,
  listTeacherNotices,
  replyTeacherDoubt,
  updateTeacherDoubtStatus,
  updateTeacherNotice,
} from '../controllers/teacherPortalController.js';
import { protectAuth, protectTeacher } from '../middleware/auth.js';
import { uploadLimiter } from '../middleware/rateLimiters.js';
import { uploadDoubtMedia, uploadStudyMaterial } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  bulkActionSchema,
  bulkDeleteQuerySchema,
  changeTeacherPasswordSchema,
  listStudentsQuerySchema,
  studentIdParamSchema,
} from '../validators/teacherValidators.js';
import {
  createNoticeSchema,
  teacherDoubtReplySchema,
  teacherDoubtStatusSchema,
} from '../validators/teacherPortalValidators.js';

const router = Router();

// Every teacher route requires an authenticated teacher session
router.use(protectAuth, protectTeacher);

router.get('/stats', getTeacherStats);
router.get('/students', validate({ query: listStudentsQuerySchema }), listStudents);

router.patch('/students/bulk', validate({ body: bulkActionSchema }), bulkUpdateStudents);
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

export default router;
