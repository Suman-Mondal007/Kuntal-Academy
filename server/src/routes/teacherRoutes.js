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
import { protectAuth, protectTeacher } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  bulkActionSchema,
  bulkDeleteQuerySchema,
  changeTeacherPasswordSchema,
  listStudentsQuerySchema,
  studentIdParamSchema,
} from '../validators/teacherValidators.js';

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

export default router;
