import { Attendance } from '../../models/Attendance.js';
import { Doubt } from '../../models/Doubt.js';
import { FeeRecord } from '../../models/FeeRecord.js';
import { MockTest } from '../../models/MockTest.js';
import { Notification } from '../../models/Notification.js';
import { Result } from '../../models/Result.js';
import { Student } from '../../models/Student.js';
import { Timetable } from '../../models/Timetable.js';
import { CLASSES } from '../../constants/classes.js';
import { AppError } from '../../utils/AppError.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';

function getTodayKolkataInfo() {
  const now = new Date();
  const dateKey = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Kolkata',
  }).format(now);
  const dayName = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    timeZone: 'Asia/Kolkata',
  }).format(now);
  return { dateKey, dayName };
}

export const getTeacherAggregatedDashboard = asyncHandler(async (_req, res) => {
  const { dateKey, dayName } = getTodayKolkataInfo();

  const [
    totalStudents,
    pendingAdmissions,
    todayAttendance,
    pendingDoubts,
    feeRecords,
    upcomingExamsCount,
    classStrengthRaw,
    timetables,
    recentDoubts,
    recentAdmissions,
  ] = await Promise.all([
    Student.countDocuments({ status: 'approved' }),
    Student.countDocuments({ status: 'pending' }),
    Attendance.find({ dateKey }).select('status'),
    Doubt.countDocuments({ status: { $in: ['pending', 'reopened'] } }),
    FeeRecord.find({ status: { $in: ['pending', 'partial'] } }).select('amountDue amountPaid'),
    MockTest.countDocuments({ isPublished: true }),
    Student.aggregate([
      { $match: { status: 'approved' } },
      { $group: { _id: '$class', count: { $sum: 1 } } },
    ]),
    Timetable.find().lean(),
    Doubt.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('student', 'name class')
      .select('title subject class status teacherSeen createdAt student'),
    Student.find({ status: 'pending' })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('name class schoolName mobile createdAt'),
  ]);

  // Today's attendance %
  const totalToday = todayAttendance.length;
  const presentToday = todayAttendance.filter((a) => a.status === 'present').length;
  const todayAttendancePct = totalToday > 0 ? Math.round((presentToday / totalToday) * 100) : null;

  // Total Fees Due
  const totalFeesDue = feeRecords.reduce(
    (sum, r) => sum + Math.max(0, (r.amountDue || 0) - (r.amountPaid || 0)),
    0
  );

  // Class strength array (Class 3 to 10)
  const countMap = new Map(classStrengthRaw.map((item) => [item._id, item.count]));
  const classStrength = CLASSES.map((cls) => ({
    class: cls,
    label: `C${cls}`,
    count: countMap.get(cls) || 0,
  }));

  // Today's schedule across classes
  const todaysSchedule = [];
  for (const tt of timetables) {
    for (const slot of tt.slots || []) {
      if (slot.day === dayName) {
        todaysSchedule.push({
          class: tt.class,
          day: slot.day,
          startTime: slot.startTime,
          endTime: slot.endTime,
          subject: slot.subject,
          topic: slot.topic,
          roomOrMode: slot.roomOrMode,
          joinLink: slot.joinLink,
        });
      }
    }
  }
  todaysSchedule.sort((a, b) => a.startTime.localeCompare(b.startTime));

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Teacher dashboard loaded.',
    data: {
      todayDay: dayName,
      todayDateKey: dateKey,
      stats: {
        totalStudents,
        pendingAdmissions,
        todayAttendancePct,
        todayAttendanceCount: totalToday,
        pendingDoubts,
        totalFeesDue,
        upcomingExams: upcomingExamsCount,
      },
      classStrength,
      todaysSchedule: todaysSchedule.slice(0, 8),
      recentDoubts,
      recentAdmissions,
    },
  });
});

export const getTeacherStudentOverview = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) throw new AppError('Student not found.', 404);

  const [attendance, fees, results, doubtsCount] = await Promise.all([
    Attendance.find({ student: student._id }).select('status'),
    FeeRecord.find({ student: student._id }).select('amountDue amountPaid status title dueDate'),
    Result.find({ student: student._id }).sort({ examDate: -1 }).limit(5).select('examName percentage grade totalObtained totalMax'),
    Doubt.countDocuments({ student: student._id }),
  ]);

  const totalDays = attendance.length;
  const presentDays = attendance.filter((a) => a.status === 'present').length;
  const attendancePct = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : null;

  const totalDue = fees.reduce(
    (sum, r) => sum + Math.max(0, (r.amountDue || 0) - (r.amountPaid || 0)),
    0
  );
  const totalPaid = fees.reduce((sum, r) => sum + (r.amountPaid || 0), 0);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Student overview loaded.',
    data: {
      student,
      attendance: { totalDays, presentDays, percentage: attendancePct },
      fees: { totalDue, totalPaid, recordCount: fees.length },
      results,
      doubtsCount,
    },
  });
});

export const updateStudentByTeacher = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) throw new AppError('Student not found.', 404);

  const allowed = [
    'name',
    'class',
    'gender',
    'schoolName',
    'fatherName',
    'motherName',
    'mobile',
    'altMobile',
    'address',
    'status',
  ];

  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      student[key] = req.body[key];
    }
  }
  if (req.body.dob) {
    const parsed = new Date(req.body.dob);
    if (!Number.isNaN(parsed.getTime())) student.dob = parsed;
  }
  if (req.body.status === 'approved' && !student.approvedAt) {
    student.approvedAt = new Date();
  }

  await student.save();

  return sendSuccess(res, {
    statusCode: 200,
    message: `${student.name}'s profile updated.`,
    data: { student },
  });
});

export const sendStudentQuickMessage = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) throw new AppError('Student not found.', 404);

  const notification = await Notification.create({
    recipientStudent: student._id,
    type: 'notice',
    title: req.body.title,
    message: req.body.message,
    link: '/student',
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: `Message sent to ${student.name}.`,
    data: { notification },
  });
});
