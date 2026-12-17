import { z } from 'zod';

const objectIdRegex = /^[a-fA-F0-9]{24}$/;

export const listStudentsQuerySchema = z.object({
  status: z.enum(['all', 'pending', 'approved', 'rejected']).optional().default('all'),
  class: z
    .string()
    .optional()
    .default('all')
    .refine((val) => val === 'all' || (/^\d+$/.test(val) && Number(val) >= 1 && Number(val) <= 10), {
      message: 'Class filter must be "all" or 1 to 10.',
    }),
  search: z.string().trim().max(100).optional().default(''),
  sort: z.enum(['newest', 'oldest', 'name']).optional().default('newest'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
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
