import { z } from 'zod';

const indianMobileRegex = /^[6-9]\d{9}$/;
const objectIdRegex = /^[a-fA-F0-9]{24}$/;

export const idParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid identifier.'),
});

export const updateProfileSchema = z
  .object({
    dob: z
      .string()
      .trim()
      .refine((val) => {
        const d = new Date(val);
        return !Number.isNaN(d.getTime()) && d < new Date() && d.getFullYear() >= 1995;
      }, 'Please enter a valid date of birth.')
      .optional(),
    gender: z.enum(['Male', 'Female', 'Other']).optional(),
    motherName: z
      .string()
      .trim()
      .max(100, "Mother's name is too long.")
      .optional()
      .default(''),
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
    address: z
      .string()
      .trim()
      .min(5, 'Please enter your complete residential address.')
      .max(400, 'Address is too long.'),
    schoolName: z
      .string()
      .trim()
      .min(2, 'School name is required.')
      .max(150, 'School name is too long.'),
  })
  .strict({
    message: 'Locked profile fields cannot be modified directly. Contact your teacher.',
  });

export const changeStudentPasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required.'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters long.')
      .max(72, 'Password is too long.')
      .regex(/[A-Za-z]/, 'Password must include at least one letter.')
      .regex(/\d/, 'Password must include at least one number.'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'New passwords do not match.',
  });

export const createChangeRequestSchema = z.object({
  field: z.enum(['name', 'class', 'fatherName', 'email']),
  requestedValue: z.string().trim().min(1, 'Requested value is required.').max(160),
  reason: z.string().trim().max(400).optional().default(''),
});

export const updatePreferencesSchema = z.object({
  emailOnDoubtReply: z.boolean().optional(),
  noticeAlerts: z.boolean().optional(),
});

export const addSearchHistorySchema = z.object({
  topic: z.string().trim().min(1, 'Search topic is required.').max(200),
  subject: z.string().trim().max(80).optional().default('General'),
  includeClass: z.boolean().optional().default(true),
});

export const createDoubtSchema = z.object({
  subject: z.string().trim().min(2, 'Subject is required.').max(80),
  title: z.string().trim().min(3, 'Topic/title must be at least 3 characters.').max(160),
  description: z
    .string()
    .trim()
    .min(10, 'Please describe your doubt in at least 10 characters.')
    .max(3000),
});

export const doubtFollowupSchema = z.object({
  text: z.string().trim().min(2, 'Please write a follow-up message.').max(3000),
});

export const doubtFeedbackSchema = z.object({
  feedback: z.enum(['understood', 'confused']),
  followupText: z.string().trim().max(3000).optional().default(''),
});

export const submitHomeworkSchema = z.object({
  text: z.string().trim().max(3000).optional().default(''),
});

export const submitMockTestSchema = z.object({
  answers: z
    .array(
      z.object({
        questionIndex: z.coerce.number().int().min(0),
        selectedOptionIndex: z.coerce.number().int().min(-1).max(10),
        markedForReview: z.boolean().optional().default(false),
      })
    )
    .default([]),
  timeTakenSeconds: z.coerce.number().int().min(0).max(86400).optional().default(0),
});
