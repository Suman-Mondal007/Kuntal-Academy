import bcrypt from 'bcryptjs';
import { Attendance } from '../models/Attendance.js';
import { ChangeRequest } from '../models/ChangeRequest.js';
import { Doubt } from '../models/Doubt.js';
import { FeeRecord } from '../models/FeeRecord.js';
import { Homework } from '../models/Homework.js';
import { HomeworkSubmission } from '../models/HomeworkSubmission.js';
import { MockTest } from '../models/MockTest.js';
import { MonthlyFee } from '../models/MonthlyFee.js';
import { Notice } from '../models/Notice.js';
import { Notification } from '../models/Notification.js';
import { Otp } from '../models/Otp.js';
import { SearchHistory } from '../models/SearchHistory.js';
import { Student } from '../models/Student.js';
import { TestAttempt } from '../models/TestAttempt.js';
import { Timetable } from '../models/Timetable.js';
import { AUTH_COOKIE_NAME, getCookieOptions, signAuthToken } from '../middleware/auth.js';
import { storageService } from '../services/storageService.js';
import { getClassFee } from './feesController.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';

function getTodayKolkataDayName() {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    timeZone: 'Asia/Kolkata',
  }).format(new Date());
}

export const getStudentDashboard = asyncHandler(async (req, res) => {
  const student = req.user;
  const studentId = student._id;
  const studentClass = student.class;
  const todayDay = getTodayKolkataDayName();

  const [
    attendanceRecords,
    homeworks,
    submissions,
    publishedTests,
    testAttempts,
    feeRecords,
    monthlyFees,
    latestNoticesRaw,
    timetable,
    recentDoubtReplies,
    unreadNotificationCount,
    configuredMonthlyFee,
  ] = await Promise.all([
    Attendance.find({ student: studentId }).select('status'),
    Homework.find({ class: studentClass }).select('_id dueDate'),
    HomeworkSubmission.find({ student: studentId }).select('homework'),
    MockTest.find({ class: studentClass, isPublished: true })
      .sort({ createdAt: -1 })
      .select('title subject durationMinutes totalMarks questions createdAt'),
    TestAttempt.find({ student: studentId }).select('test'),
    FeeRecord.find({ student: studentId }).select('amountDue amountPaid status dueDate'),
    MonthlyFee.find({ student: studentId }).select('month amount paidAmount status'),
    Notice.find({
      $or: [{ targetClasses: { $size: 0 } }, { targetClasses: studentClass }],
    })
      .sort({ isImportant: -1, createdAt: -1 })
      .limit(3)
      .lean(),
    Timetable.findOne({ class: studentClass }).lean(),
    Doubt.find({
      student: studentId,
      status: 'solved',
    })
      .sort({ repliedAt: -1, updatedAt: -1 })
      .limit(3)
      .select('title subject status repliedAt updatedAt studentSeen messages'),
    Notification.countDocuments({ recipientStudent: studentId, isRead: false }),
    getClassFee(studentClass),
  ]);

  // Attendance %
  const totalAttendance = attendanceRecords.length;
  const presentCount = attendanceRecords.filter((a) => a.status === 'present').length;
  const attendancePct =
    totalAttendance > 0 ? Math.round((presentCount / totalAttendance) * 100) : null;

  // Pending homework count
  const submittedIds = new Set(submissions.map((s) => s.homework.toString()));
  const pendingHomeworkCount = homeworks.filter((hw) => !submittedIds.has(hw._id.toString())).length;

  // Upcoming test (unattempted published test, or latest published test)
  const attemptedTestIds = new Set(testAttempts.map((a) => a.test.toString()));
  const nextTest =
    publishedTests.find((t) => !attemptedTestIds.has(t._id.toString())) || publishedTests[0] || null;

  // Fees due (prefer real MonthlyFee data up to current month, fallback to legacy FeeRecord)
  const currentMonthKey = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    timeZone: 'Asia/Kolkata',
  }).format(new Date());
  const monthlyFeesDue = monthlyFees.reduce((sum, mf) => {
    if (mf.month <= currentMonthKey && mf.status !== 'paid') {
      return sum + Math.max(0, (mf.amount || 0) - (mf.paidAmount || 0));
    }
    return sum;
  }, 0);
  const previousDue = monthlyFees.reduce((sum, mf) => {
    if (mf.month < currentMonthKey && mf.status !== 'paid') {
      return sum + Math.max(0, (mf.amount || 0) - (mf.paidAmount || 0));
    }
    return sum;
  }, 0);
  const currentMonthFee = monthlyFees.reduce((sum, mf) => {
    if (mf.month === currentMonthKey && mf.status !== 'paid') {
      return sum + Math.max(0, (mf.amount || 0) - (mf.paidAmount || 0));
    }
    return sum;
  }, 0);
  const legacyFeesDue = feeRecords.reduce(
    (sum, rec) => sum + Math.max(0, (rec.amountDue || 0) - (rec.amountPaid || 0)),
    0
  );
  const totalFeesDue = monthlyFees.length > 0 ? monthlyFeesDue : legacyFeesDue;

  // Latest notices with unread state
  const latestNotices = latestNoticesRaw.map((n) => ({
    _id: n._id,
    title: n.title,
    category: n.category,
    isImportant: n.isImportant,
    createdAt: n.createdAt,
    isRead: (n.readBy || []).some((id) => id.toString() === studentId.toString()),
  }));

  // Today's classes
  const todaysClasses = (timetable?.slots || []).filter((s) => s.day === todayDay);

  // Recent doubt replies
  const recentReplies = recentDoubtReplies.map((d) => {
    const teacherMessages = (d.messages || []).filter((m) => m.sender === 'teacher');
    const latestReply = teacherMessages[teacherMessages.length - 1] || null;
    return {
      _id: d._id,
      title: d.title,
      subject: d.subject,
      repliedAt: d.repliedAt || d.updatedAt,
      studentSeen: d.studentSeen,
      replyPreview: latestReply?.text || (latestReply?.audioUrl ? 'Voice reply attached' : 'Reply received'),
    };
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Dashboard data loaded.',
    data: {
      stats: {
        attendancePct,
        totalAttendanceDays: totalAttendance,
        pendingHomeworkCount,
        upcomingTest: nextTest
          ? {
              _id: nextTest._id,
              title: nextTest.title,
              subject: nextTest.subject,
              durationMinutes: nextTest.durationMinutes,
              questionCount: nextTest.questions?.length || 0,
            }
          : null,
        totalFeesDue,
        previousDue,
        currentMonthFee,
        totalPayable: totalFeesDue,
        monthlyFee: configuredMonthlyFee,
        feeConfigured: configuredMonthlyFee !== null,
        billingStartMonth: student.billingStartMonth || '',
      },
      latestNotices,
      todaysClasses,
      todayDay,
      upcomingTests: publishedTests.slice(0, 3).map((t) => ({
        _id: t._id,
        title: t.title,
        subject: t.subject,
        durationMinutes: t.durationMinutes,
        totalMarks: t.totalMarks,
        questionCount: t.questions?.length || 0,
        attempted: attemptedTestIds.has(t._id.toString()),
      })),
      recentDoubtReplies: recentReplies,
      unreadNotificationCount,
    },
  });
});

export const updateStudentProfile = asyncHandler(async (req, res) => {
  const { dob, gender, motherName, mobile, altMobile, address, schoolName } = req.body;
  const student = await Student.findById(req.user._id);
  if (!student) throw new AppError('Student not found.', 404);

  if (dob !== undefined) student.dob = new Date(dob);
  if (gender !== undefined) student.gender = gender;
  if (motherName !== undefined) student.motherName = motherName || '';
  student.mobile = mobile;
  student.altMobile = altMobile || '';
  student.address = address;
  student.schoolName = schoolName;
  await student.save();

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Profile details updated successfully.',
    data: { user: student.toJSON() },
  });
});

export const uploadStudentProfilePhoto = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Please select an image file (JPG, PNG, or WEBP, max 2MB).', 400);
  }
  const student = await Student.findById(req.user._id);
  if (!student) throw new AppError('Student not found.', 404);

  const oldPublicId = student.photo?.publicId || '';
  const oldUrl = student.profilePhotoUrl || '';
  const saved = await storageService.upload(req.file, 'profile');

  student.profilePhotoUrl = saved.url;
  student.photo = { url: saved.url, publicId: saved.publicId };
  await student.save();

  if (oldPublicId) {
    void storageService.delete(oldPublicId, 'image');
  } else if (oldUrl) {
    void storageService.delete(oldUrl, 'image');
  }

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Profile photo updated.',
    data: {
      user: student.toJSON(),
      profilePhotoUrl: saved.url,
      photo: student.photo,
    },
  });
});

export const changeStudentPassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const student = await Student.findById(req.user._id).select('+passwordHash +tokenVersion');
  if (!student) throw new AppError('Student not found.', 404);

  const isMatch = await bcrypt.compare(currentPassword, student.passwordHash);
  if (!isMatch) {
    throw new AppError('Current password is incorrect.', 400);
  }

  const isSame = await bcrypt.compare(newPassword, student.passwordHash);
  if (isSame) {
    throw new AppError('New password must be different from current password.', 400);
  }

  student.passwordHash = await bcrypt.hash(newPassword, 12);
  // Increment tokenVersion to invalidate all other sessions, then issue a fresh cookie for this session
  student.tokenVersion = (student.tokenVersion || 0) + 1;
  await student.save();

  const newToken = signAuthToken({
    id: student._id.toString(),
    role: 'student',
    tokenVersion: student.tokenVersion,
  });
  res.cookie(AUTH_COOKIE_NAME, newToken, getCookieOptions());

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Password updated and other active sessions signed out.',
    data: { user: student.toJSON() },
  });
});

export const createChangeRequest = asyncHandler(async (req, res) => {
  const { field, requestedValue, reason } = req.body;
  const student = await Student.findById(req.user._id);
  if (!student) throw new AppError('Student not found.', 404);

  const currentValue = String(student[field] ?? '');

  if (field === 'class') {
    const clsNum = Number(requestedValue);
    if (!Number.isInteger(clsNum) || clsNum < 1 || clsNum > 10) {
      throw new AppError('Requested class must be between 1 and 10.', 400);
    }
  }

  if (field === 'email') {
    const normalized = requestedValue.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      throw new AppError('Please enter a valid email address.', 400);
    }
    const existing = await Student.findOne({ email: normalized });
    if (existing) {
      throw new AppError('An account with this email already exists.', 409);
    }
    const verifiedOtp = await Otp.findOne({
      email: normalized,
      purpose: 'change_email',
      verified: true,
      expiresAt: { $gt: new Date() },
    });
    if (!verifiedOtp) {
      throw new AppError('Please verify your new email address with OTP before submitting.', 400);
    }
  }

  const existingPending = await ChangeRequest.findOne({
    student: student._id,
    field,
    status: 'pending',
  });
  if (existingPending) {
    throw new AppError(`You already have a pending change request for ${field}.`, 409);
  }

  const changeRequest = await ChangeRequest.create({
    student: student._id,
    field,
    currentValue,
    requestedValue: field === 'email' ? requestedValue.trim().toLowerCase() : requestedValue.trim(),
    reason,
  });

  if (field === 'email') {
    await Otp.deleteMany({ email: requestedValue.trim().toLowerCase(), purpose: 'change_email' });
  }

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Change request sent to your teacher for review.',
    data: { changeRequest },
  });
});

export const listMyChangeRequests = asyncHandler(async (req, res) => {
  const requests = await ChangeRequest.find({ student: req.user._id }).sort({ createdAt: -1 }).limit(20);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Change requests loaded.',
    data: { requests },
  });
});

export const updatePreferences = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.user._id);
  if (!student) throw new AppError('Student not found.', 404);

  student.preferences = {
    emailOnDoubtReply:
      req.body.emailOnDoubtReply ?? student.preferences?.emailOnDoubtReply ?? true,
    noticeAlerts: req.body.noticeAlerts ?? student.preferences?.noticeAlerts ?? true,
  };
  await student.save();

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Notification preferences saved.',
    data: { user: student.toJSON() },
  });
});

export const getSearchHistory = asyncHandler(async (req, res) => {
  const doc = await SearchHistory.findOne({ student: req.user._id });
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Search history loaded.',
    data: { queries: doc?.queries || [] },
  });
});

export const addSearchHistory = asyncHandler(async (req, res) => {
  const { topic, subject, includeClass } = req.body;
  let doc = await SearchHistory.findOne({ student: req.user._id });

  if (!doc) {
    doc = await SearchHistory.create({
      student: req.user._id,
      queries: [{ topic, subject, includeClass, searchedAt: new Date() }],
    });
  } else {
    doc.queries = doc.queries.filter(
      (q) => q.topic.toLowerCase() !== topic.trim().toLowerCase()
    );
    doc.queries.unshift({ topic, subject, includeClass, searchedAt: new Date() });
    doc.queries = doc.queries.slice(0, 20);
    await doc.save();
  }

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Search saved.',
    data: { queries: doc.queries },
  });
});

export const listNotifications = asyncHandler(async (req, res) => {
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ recipientStudent: req.user._id })
      .sort({ createdAt: -1 })
      .limit(30),
    Notification.countDocuments({ recipientStudent: req.user._id, isRead: false }),
  ]);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Notifications fetched.',
    data: { notifications, unreadCount },
  });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notif = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipientStudent: req.user._id },
    { $set: { isRead: true } },
    { new: true }
  );
  if (!notif) throw new AppError('Notification not found.', 404);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Notification marked as read.',
    data: { notification: notif },
  });
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { recipientStudent: req.user._id, isRead: false },
    { $set: { isRead: true } }
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: 'All notifications marked as read.',
    data: null,
  });
});
