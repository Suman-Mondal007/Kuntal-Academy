import { z } from 'zod';
import { MAX_CLASS, MIN_CLASS } from '../constants/classes.js';

const indianMobileRegex = /^[6-9]\d{9}$/;

export const sendOtpSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').toLowerCase(),
  purpose: z.enum(['signup', 'reset_password', 'change_email']).optional().default('signup'),
});

export const verifyOtpSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').toLowerCase(),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'OTP must be a 6-digit number.'),
  purpose: z.enum(['signup', 'reset_password', 'change_email']).optional().default('signup'),
});

export const studentRegisterSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters.')
      .max(100, 'Full name is too long.'),
    class: z.coerce
      .number({ invalid_type_error: `Please select a class between ${MIN_CLASS} and ${MAX_CLASS}.` })
      .int('Class must be a whole number.')
      .min(MIN_CLASS, `Class must be between ${MIN_CLASS} and ${MAX_CLASS}.`)
      .max(MAX_CLASS, `Class must be between ${MIN_CLASS} and ${MAX_CLASS}.`),
    dob: z
      .string()
      .trim()
      .refine((val) => {
        const date = new Date(val);
        if (Number.isNaN(date.getTime())) return false;
        const now = new Date();
        return date < now && date.getFullYear() >= 1995;
      }, 'Please enter a valid date of birth.'),
    gender: z.enum(['Male', 'Female', 'Other'], {
      errorMap: () => ({ message: 'Please select a valid gender.' }),
    }),
    schoolName: z
      .string()
      .trim()
      .min(2, 'School name is required.')
      .max(150, 'School name is too long.'),
    fatherName: z
      .string()
      .trim()
      .min(2, "Father's name is required.")
      .max(100, "Father's name is too long."),
    motherName: z
      .string()
      .trim()
      .max(100, "Mother's name is too long.")
      .optional()
      .default(''),
    address: z
      .string()
      .trim()
      .min(5, 'Please enter your complete residential address.')
      .max(400, 'Address is too long.'),
    mobile: z
      .string()
      .trim()
      .regex(indianMobileRegex, 'Enter a valid 10-digit Indian mobile number.'),
    altMobile: z
      .string()
      .trim()
      .optional()
      .default('')
      .refine(
        (val) => val === '' || indianMobileRegex.test(val),
        'Alternate mobile must be a valid 10-digit Indian mobile number.'
      ),
    email: z.string().trim().email('Please enter a valid email address.').toLowerCase(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters long.')
      .max(72, 'Password is too long.')
      .regex(/[A-Za-z]/, 'Password must include at least one letter.')
      .regex(/\d/, 'Password must include at least one number.'),
    confirmPassword: z.string(),
    photo: z
      .object({
        url: z.string().trim().min(1, 'Profile photo URL is required.'),
        publicId: z.string().trim().min(1, 'Profile photo ID is required.'),
      })
      .optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

export const studentLoginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').toLowerCase(),
  password: z.string().min(1, 'Password is required.'),
});

export const studentResetPasswordSchema = z
  .object({
    email: z.string().trim().email('Please enter a valid email address.').toLowerCase(),
    newPassword: z
      .string()
      .min(8, 'Password must be at least 8 characters long.')
      .max(72, 'Password is too long.')
      .regex(/[A-Za-z]/, 'Password must include at least one letter.')
      .regex(/\d/, 'Password must include at least one number.'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

export const teacherLoginSchema = z.object({
  username: z.string().trim().min(1, 'Username is required.').toLowerCase(),
  password: z.string().min(1, 'Password is required.'),
});
