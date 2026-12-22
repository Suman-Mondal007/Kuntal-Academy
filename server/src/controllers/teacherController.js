import bcrypt from 'bcryptjs';
import { Student } from '../models/Student.js';
import { Teacher } from '../models/Teacher.js';
import { FeeRecord } from '../models/FeeRecord.js';
import { CLASSES } from '../constants/classes.js';
import { sendStudentStatusEmail } from '../services/emailService.js';
import { monthKeyFromDate } from '../services/feeCalculationService.js';
import { storageService } from '../services/storageService.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const getTeacherStats = asyncHandler(async (_req, res) => {
  const [total, pending, approved, rejected] = await Promise.all([
    Student.countDocuments(),
    Student.countDocuments({ status: 'pending' }),
    Student.countDocuments({ status: 'approved' }),
    Student.countDocuments({ status: 'rejected' }),
  ]);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Dashboard statistics fetched.',
    data: { total, pending, approved, rejected },
  });
});

export const listStudents = asyncHandler(async (req, res) => {
  const { status, class: classFilter, gender, feeStatus, search, sort, page, limit } = req.query;

  const filter = {};
  if (status && status !== 'all') {
    filter.status = status;
  }
  if (classFilter && classFilter !== 'all') {
    filter.class = Number(classFilter);
  }
  if (gender && gender !== 'all') {
    filter.gender = gender;
  }
  if (search) {
    const safePattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [
      { name: safePattern },
      { mobile: safePattern },
      { email: safePattern },
      { fatherName: safePattern },
    ];
  }

  // Fee status filter based on FeeRecord unpaid balances
  if (feeStatus && feeStatus !== 'all') {
    const dueStudentIds = await FeeRecord.distinct('student', {
      status: { $in: ['pending', 'partial'] },
    });
    if (feeStatus === 'due') {
      filter._id = { $in: dueStudentIds };
    } else if (feeStatus === 'paid') {
      filter._id = { $nin: dueStudentIds };
    }
  }

  let sortOption = { createdAt: -1 };
  if (sort === 'oldest') sortOption = { createdAt: 1 };
  if (sort === 'name') sortOption = { name: 1 };

  const skip = (page - 1) * limit;

  const [studentsRaw, total, classCountsRaw] = await Promise.all([
    Student.find(filter).sort(sortOption).skip(skip).limit(limit).lean(),
    Student.countDocuments(filter),
    Student.aggregate([
      { $match: status && status !== 'all' ? { status } : {} },
      { $group: { _id: '$class', count: { $sum: 1 } } },
    ]),
  ]);

  // Attach total due per returned student
  const studentIds = studentsRaw.map((s) => s._id);
  const feeAgg =
    studentIds.length > 0
      ? await FeeRecord.aggregate([
          { $match: { student: { $in: studentIds } } },
          {
            $group: {
              _id: '$student',
              totalDue: { $sum: { $max: [0, { $subtract: ['$amountDue', '$amountPaid'] }] } },
            },
          },
        ])
      : [];
  const feeDueMap = new Map(feeAgg.map((f) => [f._id.toString(), f.totalDue]));

  const students = studentsRaw.map((s) => ({
    ...s,
    feeDue: feeDueMap.get(s._id.toString()) || 0,
  }));

  const countMap = new Map(classCountsRaw.map((c) => [c._id, c.count]));
  const classSummary = CLASSES.map((cls) => ({
    class: cls,
    count: countMap.get(cls) || 0,
  }));

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Students fetched successfully.',
    data: {
      students,
      classSummary,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    },
  });
});

export const approveStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) {
    throw new AppError('Student record not found.', 404);
  }

  student.status = 'approved';
  student.approvedAt = new Date();
  if (!student.billingStartMonth) {
    student.billingStartMonth = monthKeyFromDate(student.approvedAt);
  }
  await student.save();

  void sendStudentStatusEmail({
    to: student.email,
    studentName: student.name,
    status: 'approved',
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: `${student.name} has been approved.`,
    data: { student },
  });
});

export const rejectStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) {
    throw new AppError('Student record not found.', 404);
  }

  student.status = 'rejected';
  student.approvedAt = null;
  await student.save();

  void sendStudentStatusEmail({
    to: student.email,
    studentName: student.name,
    status: 'rejected',
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: `${student.name}'s request has been rejected.`,
    data: { student },
  });
});

export const bulkUpdateStudents = asyncHandler(async (req, res) => {
  const { action, ids } = req.body;
  const nextStatus = action === 'approve' ? 'approved' : 'rejected';

  const students = await Student.find({ _id: { $in: ids } }).select('name email status');
  if (students.length === 0) {
    throw new AppError('No matching students found for the selected IDs.', 404);
  }

  const updateFields =
    nextStatus === 'approved'
      ? { status: 'approved', approvedAt: new Date() }
      : { status: 'rejected', approvedAt: null };

  const result = await Student.updateMany({ _id: { $in: ids } }, { $set: updateFields });

  for (const s of students) {
    void sendStudentStatusEmail({
      to: s.email,
      studentName: s.name,
      status: nextStatus,
    });
  }

  return sendSuccess(res, {
    statusCode: 200,
    message: `${result.modifiedCount || students.length} student(s) ${
      nextStatus === 'approved' ? 'approved' : 'rejected'
    }.`,
    data: { modifiedCount: result.modifiedCount },
  });
});

export const deleteStudent = asyncHandler(async (req, res) => {
  const student = await Student.findByIdAndDelete(req.params.id);
  if (!student) {
    throw new AppError('Student record not found.', 404);
  }
  if (student.photo?.publicId) {
    void storageService.delete(student.photo.publicId, 'image');
  } else if (student.profilePhotoUrl) {
    void storageService.delete(student.profilePhotoUrl, 'image');
  }

  return sendSuccess(res, {
    statusCode: 200,
    message: `${student.name}'s record has been deleted.`,
    data: { deletedId: student._id },
  });
});

export const bulkDeleteStudents = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = status === 'all' ? {} : { status };

  const result = await Student.deleteMany(filter);

  return sendSuccess(res, {
    statusCode: 200,
    message: `Deleted ${result.deletedCount} ${status === 'all' ? '' : status + ' '}student record(s).`,
    data: { deletedCount: result.deletedCount },
  });
});

export const changeTeacherPassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const teacher = await Teacher.findById(req.user._id).select('+passwordHash');
  if (!teacher) {
    throw new AppError('Teacher account not found.', 404);
  }

  const isMatch = await bcrypt.compare(currentPassword, teacher.passwordHash);
  if (!isMatch) {
    throw new AppError('Current password is incorrect.', 400);
  }

  const isSame = await bcrypt.compare(newPassword, teacher.passwordHash);
  if (isSame) {
    throw new AppError('New password must be different from your current password.', 400);
  }

  teacher.passwordHash = await bcrypt.hash(newPassword, 12);
  teacher.isDefaultPassword = false;
  await teacher.save();

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Password updated successfully.',
    data: { user: teacher.toJSON() },
  });
});
