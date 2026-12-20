import { z } from 'zod';
import { Feedback, FEEDBACK_CATEGORIES } from '../models/Feedback.js';
import { Notification } from '../models/Notification.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';

// Strip HTML tags to keep feedback safe
function sanitizeText(str = '') {
  return String(str).replace(/<[^>]*>/g, '').trim();
}

// 5-minute in-memory cache for public testimonials
let testimonialsCache = {
  data: null,
  expiresAt: 0,
};

function invalidateTestimonialsCache() {
  testimonialsCache = { data: null, expiresAt: 0 };
}

export const createFeedbackSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  category: z.enum(FEEDBACK_CATEGORIES).default('Teaching'),
  message: z
    .string()
    .trim()
    .transform(sanitizeText)
    .refine((v) => v.length >= 10, { message: 'Feedback must be at least 10 characters.' })
    .refine((v) => v.length <= 500, { message: 'Feedback cannot exceed 500 characters.' }),
  allowPublic: z.boolean().optional().default(false),
});

export const updateFeedbackSchema = z.object({
  status: z.enum(['new', 'read', 'resolved']).optional(),
  hiddenFromPublic: z.boolean().optional(),
});

export const replyFeedbackSchema = z.object({
  reply: z
    .string()
    .trim()
    .transform(sanitizeText)
    .refine((v) => v.length >= 2, { message: 'Reply must be at least 2 characters.' })
    .refine((v) => v.length <= 1000, { message: 'Reply cannot exceed 1000 characters.' }),
});

// ==========================================
// PUBLIC ENDPOINT (cached 5 min)
// ==========================================
export const getPublicTestimonials = asyncHandler(async (_req, res) => {
  const now = Date.now();
  if (testimonialsCache.data && testimonialsCache.expiresAt > now) {
    res.set('Cache-Control', 'public, max-age=300');
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Testimonials loaded.',
      data: { testimonials: testimonialsCache.data },
    });
  }

  const docs = await Feedback.find({
    allowPublic: true,
    hiddenFromPublic: false,
    rating: { $gte: 4 },
  })
    .sort({ createdAt: -1 })
    .limit(4)
    .select('studentName class rating category message createdAt')
    .lean();

  const testimonials = docs.map((d) => ({
    _id: d._id,
    firstName: (d.studentName || 'Student').trim().split(/\s+/)[0],
    class: d.class,
    rating: d.rating,
    category: d.category,
    message: d.message,
    createdAt: d.createdAt,
  }));

  testimonialsCache = {
    data: testimonials,
    expiresAt: now + 5 * 60 * 1000,
  };

  res.set('Cache-Control', 'public, max-age=300');
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Testimonials loaded.',
    data: { testimonials },
  });
});

// ==========================================
// STUDENT ENDPOINTS
// ==========================================
export const createStudentFeedback = asyncHandler(async (req, res) => {
  const { rating, category, message, allowPublic } = req.body;
  const student = req.user;

  const feedback = await Feedback.create({
    student: student._id,
    studentName: student.name,
    class: student.class,
    rating,
    category,
    message,
    allowPublic: Boolean(allowPublic),
    hiddenFromPublic: false,
    status: 'new',
  });

  invalidateTestimonialsCache();

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Thank you for your feedback!',
    data: { feedback },
  });
});

export const listStudentFeedback = asyncHandler(async (req, res) => {
  const items = await Feedback.find({ student: req.user._id })
    .sort({ createdAt: -1 })
    .lean();

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Feedback history loaded.',
    data: { feedback: items },
  });
});

export const deleteStudentFeedback = asyncHandler(async (req, res) => {
  const doc = await Feedback.findOneAndDelete({
    _id: req.params.id,
    student: req.user._id,
  });
  if (!doc) {
    throw new AppError('Feedback not found.', 404);
  }
  invalidateTestimonialsCache();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Feedback deleted.',
    data: null,
  });
});

// ==========================================
// TEACHER ENDPOINTS
// ==========================================
export const listTeacherFeedback = asyncHandler(async (req, res) => {
  const {
    status = 'all',
    rating = 'all',
    category = 'all',
    class: classFilter = 'all',
    search = '',
    page = '1',
    limit = '20',
  } = req.query;

  const filter = {};
  if (status !== 'all' && ['new', 'read', 'resolved'].includes(status)) {
    filter.status = status;
  }
  if (rating !== 'all' && /^[1-5]$/.test(String(rating))) {
    filter.rating = Number(rating);
  }
  if (category !== 'all' && FEEDBACK_CATEGORIES.includes(category)) {
    filter.category = category;
  }
  if (classFilter !== 'all' && /^\d+$/.test(String(classFilter))) {
    filter.class = Number(classFilter);
  }
  const trimmedSearch = String(search).trim();
  if (trimmedSearch) {
    const rx = new RegExp(trimmedSearch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ studentName: rx }, { message: rx }];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [items, total, unreadCount] = await Promise.all([
    Feedback.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .populate('student', 'name class email photo profilePhotoUrl')
      .lean(),
    Feedback.countDocuments(filter),
    Feedback.countDocuments({ status: 'new' }),
  ]);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Feedback inbox loaded.',
    data: {
      feedback: items,
      unreadCount,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    },
  });
});

export const getTeacherFeedbackStats = asyncHandler(async (_req, res) => {
  const [total, unreadCount, avgAgg, distAgg] = await Promise.all([
    Feedback.countDocuments(),
    Feedback.countDocuments({ status: 'new' }),
    Feedback.aggregate([
      { $group: { _id: null, average: { $avg: '$rating' } } },
    ]),
    Feedback.aggregate([
      { $group: { _id: '$rating', count: { $sum: 1 } } },
    ]),
  ]);

  const distribution = [5, 4, 3, 2, 1].map((star) => ({
    rating: `${star}★`,
    star,
    count: distAgg.find((d) => d._id === star)?.count || 0,
  }));

  const averageRating = avgAgg[0]?.average ? Number(avgAgg[0].average.toFixed(1)) : 0;

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Feedback stats loaded.',
    data: { total, unreadCount, averageRating, distribution },
  });
});

export const updateTeacherFeedback = asyncHandler(async (req, res) => {
  const updates = {};
  if (req.body.status) updates.status = req.body.status;
  if (typeof req.body.hiddenFromPublic === 'boolean') {
    updates.hiddenFromPublic = req.body.hiddenFromPublic;
  }

  const doc = await Feedback.findByIdAndUpdate(
    req.params.id,
    { $set: updates },
    { new: true }
  ).populate('student', 'name class email photo profilePhotoUrl');

  if (!doc) throw new AppError('Feedback not found.', 404);

  invalidateTestimonialsCache();

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Feedback updated.',
    data: { feedback: doc },
  });
});

// export const replyTeacherFeedback = asyncHandler(async (req, res) => {
//   const { reply } = req.body;
//   const doc = await Feedback.findByIdAndUpdate(
//     req.params.id,
//     {
//       $set: {
//         teacherReply: reply,
//         repliedAt: new Date(),
//         status: 'resolved',
//       },
//     },
//     { new: true }
//   ).populate('student', 'name class email photo profilePhotoUrl');

//   if (!doc) throw new AppError('Feedback not found.', 404);

//   if (doc.student?._id) {
//     await Notification.create({
//       recipientStudent: doc.student._id,
//       type: 'general',
//       title: 'Teacher replied to your feedback',
//       message: reply.length > 100 ? `${reply.slice(0, 97)}...` : reply,
//       link: '/student/feedback',
//     });
//   }

//   invalidateTestimonialsCache();

//   return sendSuccess(res, {
//     statusCode: 200,
//     message: 'Reply sent and student notified.',
//     data: { feedback: doc },
//   });
// });

export const replyTeacherFeedback = asyncHandler(async (req, res) => {
  const { reply } = req.body;
  const doc = await Feedback.findByIdAndUpdate(
    req.params.id,
    {
      $set: {
        teacherReply: reply,
        repliedAt: new Date(),
        status: 'resolved',
      },
    },
    { new: true }
  ).populate('student', 'name class email photo profilePhotoUrl');

  if (!doc) throw new AppError('Feedback not found.', 404);

  if (doc.student?._id) {
    try {
      await Notification.create({
        recipientStudent: doc.student._id,
        type: 'feedback', // <-- change to match Notification schema enum (e.g. 'feedback' or 'system')
        title: 'Teacher replied to your feedback',
        message: reply.length > 100 ? `${reply.slice(0, 97)}...` : reply,
        link: '/student/feedback',
      });
    } catch (notifyErr) {
      console.error('Feedback reply notification failed:', notifyErr);
    }
  }

  invalidateTestimonialsCache();

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Reply sent and student notified.',
    data: { feedback: doc },
  });
});

export const deleteTeacherFeedback = asyncHandler(async (req, res) => {
  const doc = await Feedback.findByIdAndDelete(req.params.id);
  if (!doc) throw new AppError('Feedback not found.', 404);
  invalidateTestimonialsCache();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Feedback deleted.',
    data: null,
  });
});
