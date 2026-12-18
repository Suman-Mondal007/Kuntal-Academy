import mongoose from 'mongoose';

const attendanceSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
      index: true,
    },
    class: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
      index: true,
    },
    dateKey: {
      type: String, // YYYY-MM-DD in Asia/Kolkata
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['present', 'absent', 'leave'],
      required: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
    },
  },
  { timestamps: true }
);

attendanceSchema.index({ student: 1, dateKey: 1 }, { unique: true });
attendanceSchema.index({ class: 1, dateKey: 1 });

export const Attendance = mongoose.model('Attendance', attendanceSchema);
