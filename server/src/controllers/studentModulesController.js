import { Attendance } from '../models/Attendance.js';
import { Doubt } from '../models/Doubt.js';
import { FeeRecord } from '../models/FeeRecord.js';
import { Homework } from '../models/Homework.js';
import { HomeworkSubmission } from '../models/HomeworkSubmission.js';
import { MockTest } from '../models/MockTest.js';
import { Note } from '../models/Note.js';
import { Notice } from '../models/Notice.js';
import { Result } from '../models/Result.js';
import { Syllabus } from '../models/Syllabus.js';
import { TestAttempt } from '../models/TestAttempt.js';
import { Timetable } from '../models/Timetable.js';
import { storageService } from '../services/storageService.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';

function escapeRegex(value = '') {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ==========================================
// DOUBTS
// ==========================================
export const createDoubt = asyncHandler(async (req, res) => {
  const { subject, title, description } = req.body;
  const imageFiles = req.files?.images || [];
  const audioFile = req.files?.audio?.[0] || null;

  for (const img of imageFiles) {
    if (img.size > 5 * 1024 * 1024) {
      throw new AppError('Each image must be 5MB or smaller.', 400);
    }
  }

  const savedImages = await storageService.saveFiles(imageFiles, 'doubts/images');
  const savedAudio = audioFile ? await storageService.saveFile(audioFile, 'doubts/audio') : null;

  const imageMeta = savedImages.map((f) => ({
    url: f.url,
    publicId: f.publicId,
    resourceType: f.resourceType || 'image',
    bytes: f.bytes || f.size || 0,
    name: f.name || '',
  }));
  const audioUrl = savedAudio?.url || '';
  const audioMeta = savedAudio
    ? {
        url: savedAudio.url,
        publicId: savedAudio.publicId,
        resourceType: savedAudio.resourceType || 'video',
        bytes: savedAudio.bytes || savedAudio.size || 0,
      }
    : { url: '', publicId: '', resourceType: 'video', bytes: 0 };

  const doubt = await Doubt.create({
    student: req.user._id,
    class: req.user.class,
    subject,
    title,
    description,
    images: imageMeta,
    audioUrl,
    audio: audioMeta,
    status: 'pending',
    studentSeen: true,
    teacherSeen: false,
    messages: [
      {
        sender: 'student',
        text: description,
        images: imageMeta,
        audioUrl,
        audio: audioMeta,
        createdAt: new Date(),
      },
    ],
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Your doubt has been sent to the teacher.',
    data: { doubt },
  });
});

export const listStudentDoubts = asyncHandler(async (req, res) => {
  const { status = 'all', search = '', page = 1, limit = 10 } = req.query;
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(30, Math.max(1, Number(limit) || 10));

  const filter = { student: req.user._id };
  if (status === 'pending') {
    filter.status = { $in: ['pending', 'reopened'] };
  } else if (status === 'solved') {
    filter.status = 'solved';
  }

  if (search.trim()) {
    const pattern = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ title: pattern }, { subject: pattern }, { description: pattern }];
  }

  const [doubts, total] = await Promise.all([
    Doubt.find(filter)
      .sort({ updatedAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Doubt.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Doubt history loaded.',
    data: {
      doubts,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    },
  });
});

export const getStudentDoubtDetail = asyncHandler(async (req, res) => {
  const doubt = await Doubt.findOne({ _id: req.params.id, student: req.user._id });
  if (!doubt) throw new AppError('Doubt not found.', 404);

  if (!doubt.studentSeen) {
    doubt.studentSeen = true;
    await doubt.save();
  }

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Doubt details fetched.',
    data: { doubt },
  });
});

export const addDoubtFollowup = asyncHandler(async (req, res) => {
  const doubt = await Doubt.findOne({ _id: req.params.id, student: req.user._id });
  if (!doubt) throw new AppError('Doubt not found.', 404);

  doubt.messages.push({
    sender: 'student',
    text: req.body.text,
    createdAt: new Date(),
  });
  doubt.status = 'reopened';
  doubt.teacherSeen = false;
  doubt.studentSeen = true;
  doubt.feedback = '';
  await doubt.save();

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Follow-up message sent to teacher.',
    data: { doubt },
  });
});

export const submitDoubtFeedback = asyncHandler(async (req, res) => {
  const { feedback, followupText } = req.body;
  const doubt = await Doubt.findOne({ _id: req.params.id, student: req.user._id });
  if (!doubt) throw new AppError('Doubt not found.', 404);

  doubt.feedback = feedback;
  if (feedback === 'confused') {
    doubt.status = 'reopened';
    doubt.teacherSeen = false;
    doubt.messages.push({
      sender: 'student',
      text:
        followupText?.trim() ||
        'I am still a bit confused about this explanation. Could you please clarify once more?',
      createdAt: new Date(),
    });
  } else {
    doubt.status = 'solved';
  }

  doubt.studentSeen = true;
  await doubt.save();

  return sendSuccess(res, {
    statusCode: 200,
    message:
      feedback === 'understood'
        ? 'Marked as understood! Glad it helped.'
        : 'Doubt reopened for teacher clarification.',
    data: { doubt },
  });
});

// ==========================================
// NOTICES
// ==========================================
export const listStudentNotices = asyncHandler(async (req, res) => {
  const { category = 'all', search = '', page = 1, limit = 15 } = req.query;
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(30, Math.max(1, Number(limit) || 15));

  const filter = {
    $or: [{ targetClasses: { $size: 0 } }, { targetClasses: req.user.class }],
  };

  if (category && category !== 'all') {
    filter.category = category;
  }

  if (search.trim()) {
    const pattern = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$and = [{ $or: [{ title: pattern }, { content: pattern }] }];
  }

  const [noticesRaw, total] = await Promise.all([
    Notice.find(filter)
      .sort({ isImportant: -1, createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Notice.countDocuments(filter),
  ]);

  const studentIdStr = req.user._id.toString();
  const notices = noticesRaw.map((n) => ({
    ...n,
    isRead: (n.readBy || []).some((id) => id.toString() === studentIdStr),
  }));

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Notices loaded.',
    data: {
      notices,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    },
  });
});

export const markNoticeRead = asyncHandler(async (req, res) => {
  const notice = await Notice.findOneAndUpdate(
    {
      _id: req.params.id,
      $or: [{ targetClasses: { $size: 0 } }, { targetClasses: req.user.class }],
    },
    { $addToSet: { readBy: req.user._id } },
    { new: true }
  );
  if (!notice) throw new AppError('Notice not found.', 404);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Notice marked as read.',
    data: { noticeId: notice._id },
  });
});

// ==========================================
// NOTES & STUDY MATERIAL
// ==========================================
export const listStudentNotes = asyncHandler(async (req, res) => {
  const { subject = 'all', search = '' } = req.query;
  const filter = { class: req.user.class, isVisible: { $ne: false } };
  if (subject && subject !== 'all') {
    filter.subject = subject;
  }
  if (search.trim()) {
    const pattern = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ title: pattern }, { chapter: pattern }, { subject: pattern }];
  }

  const notes = await Note.find(filter).sort({ createdAt: -1 });
  const subjects = await Note.distinct('subject', {
    class: req.user.class,
    isVisible: { $ne: false },
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Study notes loaded.',
    data: { notes, subjects },
  });
});

// ==========================================
// SYLLABUS (Read-only for students)
// ==========================================
export const listStudentSyllabus = asyncHandler(async (req, res) => {
  const { subject = 'all' } = req.query;
  const filter = { class: req.user.class };
  if (subject && subject !== 'all') filter.subject = subject;

  const [chapters, subjects, allForClass] = await Promise.all([
    Syllabus.find(filter).sort({ subject: 1, order: 1, createdAt: 1 }),
    Syllabus.distinct('subject', { class: req.user.class }),
    Syllabus.find({ class: req.user.class }).select('subject status'),
  ]);

  const total = allForClass.length;
  const completed = allForClass.filter((c) => c.status === 'completed').length;
  const overallPct = total > 0 ? Math.round((completed / total) * 100) : 0;

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Syllabus loaded.',
    data: {
      chapters,
      subjects,
      summary: { total, completed, overallPct },
    },
  });
});

// ==========================================
// HOMEWORK
// ==========================================
export const listStudentHomework = asyncHandler(async (req, res) => {
  const homeworks = await Homework.find({ class: req.user.class }).sort({ dueDate: 1 }).lean();
  const submissions = await HomeworkSubmission.find({ student: req.user._id }).lean();

  const subMap = new Map(submissions.map((s) => [s.homework.toString(), s]));
  const items = homeworks.map((hw) => ({
    ...hw,
    submission: subMap.get(hw._id.toString()) || null,
  }));

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Homework list loaded.',
    data: { homeworks: items },
  });
});

export const submitHomework = asyncHandler(async (req, res) => {
  const homework = await Homework.findOne({ _id: req.params.id, class: req.user.class });
  if (!homework) throw new AppError('Homework assignment not found.', 404);

  const text = (req.body.text || '').trim();
  const uploadedFiles = req.files || [];

  if (!text && uploadedFiles.length === 0) {
    throw new AppError('Please write a response or attach at least one file.', 400);
  }

  const savedFiles = await storageService.saveFiles(uploadedFiles, 'homework');

  const submission = await HomeworkSubmission.findOneAndUpdate(
    { homework: homework._id, student: req.user._id },
    {
      $set: {
        text,
        files: savedFiles.map((f) => ({ url: f.url, name: f.name, mimeType: f.mimeType })),
        status: 'submitted',
        submittedAt: new Date(),
      },
    },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Homework submitted successfully.',
    data: { submission },
  });
});

// ==========================================
// CLASS SCHEDULE
// ==========================================
export const getStudentTimetable = asyncHandler(async (req, res) => {
  const timetable = await Timetable.findOne({ class: req.user.class }).lean();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Class schedule loaded.',
    data: {
      class: req.user.class,
      slots: timetable?.slots || [],
    },
  });
});

// ==========================================
// MOCK TESTS
// ==========================================
export const listStudentMockTests = asyncHandler(async (req, res) => {
  const [tests, attempts] = await Promise.all([
    MockTest.find({ class: req.user.class, isPublished: true })
      .sort({ createdAt: -1 })
      .select('title subject description durationMinutes totalMarks questions createdAt')
      .lean(),
    TestAttempt.find({ student: req.user._id })
      .sort({ submittedAt: -1 })
      .populate('test', 'title subject totalMarks')
      .lean(),
  ]);

  const formattedTests = tests.map((t) => ({
    _id: t._id,
    title: t.title,
    subject: t.subject,
    description: t.description,
    durationMinutes: t.durationMinutes,
    totalMarks: t.totalMarks,
    questionCount: t.questions?.length || 0,
    createdAt: t.createdAt,
  }));

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Mock tests loaded.',
    data: { tests: formattedTests, attempts },
  });
});

export const getMockTestForTaking = asyncHandler(async (req, res) => {
  const test = await MockTest.findOne({
    _id: req.params.id,
    class: req.user.class,
    isPublished: true,
  }).lean();

  if (!test) throw new AppError('Mock test not found.', 404);

  // Strip correctOptionIndex & explanation so student cannot inspect answers before submitting
  const safeQuestions = test.questions.map((q, index) => ({
    index,
    _id: q._id,
    questionText: q.questionText,
    options: q.options,
    marks: q.marks,
  }));

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Test loaded.',
    data: {
      test: {
        _id: test._id,
        title: test.title,
        subject: test.subject,
        description: test.description,
        durationMinutes: test.durationMinutes,
        totalMarks: test.totalMarks,
        questions: safeQuestions,
      },
    },
  });
});

export const submitMockTest = asyncHandler(async (req, res) => {
  const test = await MockTest.findOne({
    _id: req.params.id,
    class: req.user.class,
    isPublished: true,
  }).lean();

  if (!test) throw new AppError('Mock test not found.', 404);

  const answerMap = new Map(
    (req.body.answers || []).map((a) => [a.questionIndex, a])
  );

  let score = 0;
  let totalMarks = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;

  const normalizedAnswers = [];
  const review = test.questions.map((q, idx) => {
    const marks = q.marks || 1;
    totalMarks += marks;
    const ans = answerMap.get(idx);
    const selected = typeof ans?.selectedOptionIndex === 'number' ? ans.selectedOptionIndex : -1;
    const isCorrect = selected === q.correctOptionIndex;

    if (selected < 0) {
      unansweredCount += 1;
    } else if (isCorrect) {
      score += marks;
      correctCount += 1;
    } else {
      wrongCount += 1;
    }

    normalizedAnswers.push({
      questionIndex: idx,
      selectedOptionIndex: selected,
      markedForReview: Boolean(ans?.markedForReview),
    });

    return {
      questionIndex: idx,
      questionText: q.questionText,
      options: q.options,
      selectedOptionIndex: selected,
      correctOptionIndex: q.correctOptionIndex,
      isCorrect,
      marks,
      explanation: q.explanation || '',
    };
  });

  const percentage = totalMarks > 0 ? Math.round((score / totalMarks) * 100) : 0;

  const attempt = await TestAttempt.create({
    test: test._id,
    student: req.user._id,
    answers: normalizedAnswers,
    score,
    totalMarks,
    percentage,
    correctCount,
    wrongCount,
    unansweredCount,
    timeTakenSeconds: req.body.timeTakenSeconds || 0,
    submittedAt: new Date(),
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Test submitted and graded!',
    data: {
      attempt,
      review,
      testTitle: test.title,
      subject: test.subject,
    },
  });
});

export const getAttemptReview = asyncHandler(async (req, res) => {
  const attempt = await TestAttempt.findOne({
    _id: req.params.id,
    student: req.user._id,
  }).populate('test');

  if (!attempt || !attempt.test) {
    throw new AppError('Test attempt not found.', 404);
  }

  const ansMap = new Map(attempt.answers.map((a) => [a.questionIndex, a]));
  const review = attempt.test.questions.map((q, idx) => {
    const ans = ansMap.get(idx);
    const selected = typeof ans?.selectedOptionIndex === 'number' ? ans.selectedOptionIndex : -1;
    return {
      questionIndex: idx,
      questionText: q.questionText,
      options: q.options,
      selectedOptionIndex: selected,
      correctOptionIndex: q.correctOptionIndex,
      isCorrect: selected === q.correctOptionIndex,
      marks: q.marks || 1,
      explanation: q.explanation || '',
    };
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Attempt review loaded.',
    data: {
      attempt,
      testTitle: attempt.test.title,
      subject: attempt.test.subject,
      review,
    },
  });
});

// ==========================================
// RESULTS
// ==========================================
export const listStudentResults = asyncHandler(async (req, res) => {
  const results = await Result.find({ student: req.user._id }).sort({ examDate: -1 });
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Results loaded.',
    data: { results },
  });
});

// ==========================================
// ATTENDANCE
// ==========================================
export const getStudentAttendance = asyncHandler(async (req, res) => {
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const month = /^\d{4}-\d{2}$/.test(req.query.month || '') ? req.query.month : defaultMonth;

  const [allRecords, monthRecords] = await Promise.all([
    Attendance.find({ student: req.user._id }).select('status'),
    Attendance.find({
      student: req.user._id,
      dateKey: { $regex: `^${month}-` },
    }).sort({ dateKey: 1 }),
  ]);

  const summarize = (list) => {
    const present = list.filter((r) => r.status === 'present').length;
    const absent = list.filter((r) => r.status === 'absent').length;
    const leave = list.filter((r) => r.status === 'leave').length;
    const total = list.length;
    const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
    return { present, absent, leave, total, percentage };
  };

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Attendance loaded.',
    data: {
      month,
      records: monthRecords,
      monthlySummary: summarize(monthRecords),
      overallSummary: summarize(allRecords),
    },
  });
});

// ==========================================
// FEES & RECEIPTS
// ==========================================
export const listStudentFees = asyncHandler(async (req, res) => {
  const records = await FeeRecord.find({ student: req.user._id }).sort({ dueDate: -1 });
  const totalDue = records.reduce(
    (sum, r) => sum + Math.max(0, (r.amountDue || 0) - (r.amountPaid || 0)),
    0
  );
  const totalPaid = records.reduce((sum, r) => sum + (r.amountPaid || 0), 0);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Fee records loaded.',
    data: { records, summary: { totalDue, totalPaid } },
  });
});
