import { z } from 'zod';
import { MAX_CLASS, MIN_CLASS } from '../constants/classes.js';

const objectIdRegex = /^[a-fA-F0-9]{24}$/;

export const teacherDoubtReplySchema = z.object({
  text: z.string().trim().max(3000).optional().default(''),
  link: z
    .string()
    .trim()
    .max(500)
    .optional()
    .default('')
    .refine((val) => val === '' || /^https?:\/\//i.test(val), 'Link must start with http:// or https://'),
  markSolved: z.union([z.boolean(), z.string()]).optional().default(true),
});

export const teacherDoubtStatusSchema = z.object({
  status: z.enum(['pending', 'solved', 'reopened']),
});

export const createNoticeSchema = z.object({
  title: z.string().trim().min(3, 'Notice title is required.').max(160),
  content: z.string().trim().min(5, 'Notice content is required.').max(4000),
  category: z.enum(['General', 'Exam', 'Holiday', 'Fees', 'Event']).default('General'),
  targetClasses: z.union([z.array(z.coerce.number().int().min(MIN_CLASS).max(MAX_CLASS)), z.string()]).optional(),
  isImportant: z.union([z.boolean(), z.string()]).optional().default(false),
  sendEmail: z.union([z.boolean(), z.string()]).optional().default(false),
});

export const createNoteSchema = z.object({
  title: z.string().trim().min(2, 'Title is required.').max(160),
  class: z.coerce.number().int().min(MIN_CLASS).max(MAX_CLASS),
  subject: z.string().trim().min(2, 'Subject is required.').max(80),
  chapter: z.string().trim().max(120).optional().default(''),
  description: z.string().trim().max(1000).optional().default(''),
  fileType: z.enum(['pdf', 'image', 'link']),
  externalLink: z
    .string()
    .trim()
    .max(500)
    .optional()
    .default('')
    .refine((val) => val === '' || /^https?:\/\//i.test(val), 'Link must start with http:// or https://'),
});

export const createHomeworkSchema = z.object({
  title: z.string().trim().min(2, 'Homework title is required.').max(160),
  class: z.coerce.number().int().min(MIN_CLASS).max(MAX_CLASS),
  subject: z.string().trim().min(2, 'Subject is required.').max(80),
  description: z.string().trim().min(5, 'Instructions are required.').max(3000),
  dueDate: z.string().refine((v) => !Number.isNaN(new Date(v).getTime()), 'Valid due date required.'),
  maxMarks: z.coerce.number().int().min(1).max(200).optional().default(10),
});

export const reviewSubmissionSchema = z.object({
  marks: z.coerce.number().min(0).max(200).nullable().optional(),
  remarks: z.string().trim().max(1000).optional().default(''),
});

export const upsertTimetableSchema = z.object({
  class: z.coerce.number().int().min(MIN_CLASS).max(MAX_CLASS),
  slots: z.array(
    z.object({
      day: z.enum(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']),
      startTime: z.string().trim().min(1).max(20),
      endTime: z.string().trim().min(1).max(20),
      subject: z.string().trim().min(1).max(80),
      topic: z.string().trim().max(140).optional().default(''),
      roomOrMode: z.string().trim().max(80).optional().default('Offline Batch'),
      joinLink: z
        .string()
        .trim()
        .max(500)
        .optional()
        .default('')
        .refine((v) => v === '' || /^https?:\/\//i.test(v), 'Join link must start with http:// or https://'),
    })
  ),
});

export const markAttendanceBatchSchema = z.object({
  class: z.coerce.number().int().min(MIN_CLASS).max(MAX_CLASS),
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD.'),
  records: z
    .array(
      z.object({
        studentId: z.string().regex(objectIdRegex),
        status: z.enum(['present', 'absent', 'leave']),
        note: z.string().trim().max(200).optional().default(''),
      })
    )
    .min(1, 'Provide at least one student attendance status.'),
});

export const createMockTestSchema = z.object({
  title: z.string().trim().min(3).max(160),
  class: z.coerce.number().int().min(MIN_CLASS).max(MAX_CLASS),
  subject: z.string().trim().min(2).max(80),
  description: z.string().trim().max(1000).optional().default(''),
  durationMinutes: z.coerce.number().int().min(5).max(180),
  isPublished: z.boolean().optional().default(true),
  questions: z
    .array(
      z.object({
        questionText: z.string().trim().min(3).max(1500),
        options: z.array(z.string().trim().min(1)).min(2).max(6),
        correctOptionIndex: z.coerce.number().int().min(0).max(5),
        marks: z.coerce.number().int().min(1).max(20).optional().default(1),
        explanation: z.string().trim().max(1000).optional().default(''),
      })
    )
    .min(1, 'Add at least 1 question.'),
});

export const createResultSchema = z.object({
  studentId: z.string().regex(objectIdRegex, 'Select a student.'),
  examName: z.string().trim().min(2).max(120),
  examDate: z.string().refine((v) => !Number.isNaN(new Date(v).getTime()), 'Valid exam date required.'),
  subjects: z
    .array(
      z.object({
        subject: z.string().trim().min(1),
        marksObtained: z.coerce.number().min(0),
        maxMarks: z.coerce.number().min(1),
      })
    )
    .min(1, 'Add at least one subject score.'),
  remarks: z.string().trim().max(500).optional().default(''),
});

export const createFeeRecordSchema = z.object({
  studentId: z.string().regex(objectIdRegex, 'Select a student.'),
  title: z.string().trim().min(2).max(160),
  dueDate: z.string().refine((v) => !Number.isNaN(new Date(v).getTime()), 'Valid due date required.'),
  feeStructure: z
    .array(
      z.object({
        label: z.string().trim().min(1),
        amount: z.coerce.number().min(0),
      })
    )
    .min(1, 'Add at least one fee item.'),
});

export const recordFeePaymentSchema = z.object({
  amount: z.coerce.number().min(1, 'Payment amount must be at least 1.'),
  method: z.enum(['cash', 'upi', 'online', 'bank_transfer']),
  referenceId: z.string().trim().max(120).optional().default(''),
  note: z.string().trim().max(240).optional().default(''),
});

export const reviewChangeRequestSchema = z.object({
  action: z.enum(['approve', 'reject']),
  teacherNote: z.string().trim().max(300).optional().default(''),
});
