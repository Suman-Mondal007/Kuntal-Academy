import { z } from 'zod';
import { MAX_CLASS, MIN_CLASS } from '../constants/classes.js';

const objectIdRegex = /^[a-fA-F0-9]{24}$/;

const indianMobileRegex = /^[6-9]\d{9}$/;

export const listStudentsQuerySchema = z.object({
  status: z.enum(['all', 'pending', 'approved', 'rejected']).optional().default('all'),
  class: z
    .string()
    .optional()
    .default('all')
    .refine((val) => val === 'all' || (/^\d+$/.test(val) && Number(val) >= 1 && Number(val) <= 12), {
      message: 'Class filter must be "all" or 1 to 10.',
    }),
  gender: z.enum(['all', 'Male', 'Female', 'Other']).optional().default('all'),
  feeStatus: z.enum(['all', 'paid', 'due']).optional().default('all'),
  search: z.string().trim().max(100).optional().default(''),
  sort: z.enum(['newest', 'oldest', 'name']).optional().default('newest'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(10),
});

export const updateStudentByTeacherSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  class: z.coerce.number().int().min(MIN_CLASS).max(MAX_CLASS).optional(),
  dob: z.string().optional(),
  gender: z.enum(['Male', 'Female', 'Other']).optional(),
  schoolName: z.string().trim().min(2).max(150).optional(),
  fatherName: z.string().trim().min(2).max(100).optional(),
  motherName: z.string().trim().max(100).optional(),
  mobile: z.string().trim().regex(indianMobileRegex, 'Enter a valid 10-digit mobile number.').optional(),
  altMobile: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || indianMobileRegex.test(v), 'Enter a valid 10-digit mobile number.'),
  address: z.string().trim().min(5).max(400).optional(),
  status: z.enum(['pending', 'approved', 'rejected']).optional(),
});

export const quickMessageSchema = z.object({
  title: z.string().trim().min(2, 'Title is required.').max(140),
  message: z.string().trim().min(4, 'Message is required.').max(400),
});

export const studentIdParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid student ID.'),
});

export const bulkActionSchema = z.object({
  action: z.enum(['approve', 'reject']),
  ids: z
    .array(z.string().regex(objectIdRegex, 'Invalid student ID in selection.'))
    .min(1, 'Select at least one student.'),
});

export const bulkDeleteQuerySchema = z.object({
  status: z.enum(['rejected', 'pending', 'approved', 'all']).optional().default('rejected'),
});

export const changeTeacherPasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required.'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters long.')
      .max(72, 'New password is too long.'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'New passwords do not match.',
  });
