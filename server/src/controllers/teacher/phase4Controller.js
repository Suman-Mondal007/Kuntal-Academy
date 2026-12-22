import { z } from 'zod';
import { MAX_CLASS, MIN_CLASS } from '../../constants/classes.js';
import { Attendance } from '../../models/Attendance.js';
import { Note } from '../../models/Note.js';
import { Student } from '../../models/Student.js';
import { Syllabus } from '../../models/Syllabus.js';
import { storageService } from '../../services/storageService.js';
import { AppError } from '../../utils/AppError.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';

export const updateNoteSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  class: z.coerce.number().int().min(MIN_CLASS).max(MAX_CLASS).optional(),
  subject: z.string().trim().min(2).max(80).optional(),
  chapter: z.string().trim().max(120).optional(),
  description: z.string().trim().max(1000).optional(),
  fileType: z.enum(['pdf', 'image', 'link']).optional(),
  externalLink: z
    .string()
    .trim()
    .max(500)
    .optional()
    .refine((v) => !v || /^https?:\/\//i.test(v), 'Link must start with http:// or https://'),
  isVisible: z.union([z.boolean(), z.string()]).optional(),
});

export const syllabusSchema = z.object({
  class: z.coerce.number().int().min(MIN_CLASS).max(MAX_CLASS),
  subject: z.string().trim().min(2).max(80),
  chapterName: z.string().trim().min(2).max(160),
  topics: z.string().trim().max(1500).optional().default(''),
  plannedDate: z.string().optional().default(''),
  status: z.enum(['not_started', 'in_progress', 'completed']).optional().default('not_started'),
  order: z.coerce.number().int().min(0).optional().default(0),
});

export const updateSyllabusSchema = syllabusSchema.partial();

function parseBool(val) {
  return val === true || val === 'true' || val === '1';
}

// ==========================================
// MONTHLY ATTENDANCE REPORT
// ==========================================
export const getTeacherAttendanceReport = asyncHandler(async (req, res) => {
  const targetClass = Number(req.query.class) || 1;
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const month = /^\d{4}-\d{2}$/.test(req.query.month || '') ? req.query.month : defaultMonth;

  const [students, records] = await Promise.all([
    Student.find({ status: 'approved', class: targetClass })
      .sort({ name: 1 })
      .select('name mobile email'),
    Attendance.find({
      class: targetClass,
      dateKey: { $regex: `^${month}-` },
    }).lean(),
  ]);

  const byStudent = new Map();
  for (const r of records) {
    const key = r.student.toString();
    if (!byStudent.has(key)) byStudent.set(key, []);
    byStudent.get(key).push(r);
  }

  const report = students.map((s) => {
    const list = byStudent.get(s._id.toString()) || [];
    const present = list.filter((x) => x.status === 'present').length;
    const absent = list.filter((x) => x.status === 'absent').length;
    const leave = list.filter((x) => x.status === 'leave').length;
    const total = list.length;
    const percentage = total > 0 ? Math.round((present / total) * 100) : null;
    return {
      student: s,
      present,
      absent,
      leave,
      total,
      percentage,
      lowAttendance: percentage !== null && percentage < 75,
    };
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Monthly attendance report loaded.',
    data: { class: targetClass, month, report },
  });
});

// ==========================================
// UPDATE NOTE (edit + visibility toggle)
// ==========================================
export const updateTeacherNote = asyncHandler(async (req, res) => {
  const note = await Note.findById(req.params.id);
  if (!note) throw new AppError('Study material not found.', 404);

  const { title, class: targetClass, subject, chapter, description, fileType, externalLink, isVisible } =
    req.body;

  if (title !== undefined) note.title = title;
  if (targetClass !== undefined) note.class = Number(targetClass);
  if (subject !== undefined) note.subject = subject;
  if (chapter !== undefined) note.chapter = chapter;
  if (description !== undefined) note.description = description;
  if (fileType !== undefined) note.fileType = fileType;
  if (externalLink !== undefined && note.fileType === 'link') {
    note.externalLink = externalLink;
  }
  if (isVisible !== undefined) {
    note.isVisible = parseBool(isVisible);
  }

  if (req.file) {
    const oldUrl = note.fileUrl;
    const saved = await storageService.saveFile(req.file, 'notes');
    note.fileUrl = saved?.url || '';
    note.fileName = saved?.name || '';
    if (oldUrl) await storageService.deleteFile(oldUrl);
  }

  await note.save();

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Study material updated.',
    data: { note },
  });
});

// ==========================================
// SYLLABUS CRUD
// ==========================================
export const listTeacherSyllabus = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.class && req.query.class !== 'all') {
    filter.class = Number(req.query.class);
  }
  if (req.query.subject && req.query.subject !== 'all') {
    filter.subject = req.query.subject;
  }

  const chapters = await Syllabus.find(filter).sort({ class: 1, subject: 1, order: 1, createdAt: 1 });
  const total = chapters.length;
  const completed = chapters.filter((c) => c.status === 'completed').length;
  const inProgress = chapters.filter((c) => c.status === 'in_progress').length;
  const overallPct = total > 0 ? Math.round((completed / total) * 100) : 0;

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Syllabus loaded.',
    data: {
      chapters,
      summary: { total, completed, inProgress, overallPct },
    },
  });
});

export const createTeacherSyllabus = asyncHandler(async (req, res) => {
  const { class: targetClass, subject, chapterName, topics, plannedDate, status, order } = req.body;
  const chapter = await Syllabus.create({
    class: Number(targetClass),
    subject,
    chapterName,
    topics,
    plannedDate: plannedDate ? new Date(plannedDate) : null,
    status,
    order,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Syllabus chapter added.',
    data: { chapter },
  });
});

export const updateTeacherSyllabus = asyncHandler(async (req, res) => {
  const chapter = await Syllabus.findById(req.params.id);
  if (!chapter) throw new AppError('Syllabus chapter not found.', 404);

  const fields = ['class', 'subject', 'chapterName', 'topics', 'status', 'order'];
  for (const key of fields) {
    if (req.body[key] !== undefined) {
      chapter[key] = req.body[key];
    }
  }
  if (req.body.plannedDate !== undefined) {
    chapter.plannedDate = req.body.plannedDate ? new Date(req.body.plannedDate) : null;
  }

  await chapter.save();

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Syllabus chapter updated.',
    data: { chapter },
  });
});

export const deleteTeacherSyllabus = asyncHandler(async (req, res) => {
  const chapter = await Syllabus.findByIdAndDelete(req.params.id);
  if (!chapter) throw new AppError('Syllabus chapter not found.', 404);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Syllabus chapter deleted.',
    data: { deletedId: chapter._id },
  });
});
