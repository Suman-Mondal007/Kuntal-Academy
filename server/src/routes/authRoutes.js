import { Router } from 'express';
import {
  getMe,
  loginStudent,
  loginTeacher,
  logout,
  registerStudent,
  resetStudentPassword,
  sendOtp,
  uploadSignupPhoto,
  verifyOtp,
} from '../controllers/authController.js';
import { protectAuth } from '../middleware/auth.js';
import {
  loginLimiter,
  otpSendLimiter,
  otpVerifyLimiter,
  signupPhotoLimiter,
} from '../middleware/rateLimiters.js';
import { uploadProfilePhoto } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  sendOtpSchema,
  studentLoginSchema,
  studentRegisterSchema,
  studentResetPasswordSchema,
  teacherLoginSchema,
  verifyOtpSchema,
} from '../validators/authValidators.js';

const router = Router();

router.post('/send-otp', otpSendLimiter, validate({ body: sendOtpSchema }), sendOtp);
router.post('/verify-otp', otpVerifyLimiter, validate({ body: verifyOtpSchema }), verifyOtp);
router.post('/signup-photo', signupPhotoLimiter, uploadProfilePhoto, uploadSignupPhoto);

router.post('/student/register', validate({ body: studentRegisterSchema }), registerStudent);
router.post('/student/login', loginLimiter, validate({ body: studentLoginSchema }), loginStudent);
router.post(
  '/student/reset-password',
  loginLimiter,
  validate({ body: studentResetPasswordSchema }),
  resetStudentPassword
);

router.post('/teacher/login', loginLimiter, validate({ body: teacherLoginSchema }), loginTeacher);

router.post('/logout', logout);
router.get('/me', protectAuth, getMe);

export default router;
