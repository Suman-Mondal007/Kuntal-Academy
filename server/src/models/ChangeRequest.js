import mongoose from 'mongoose';

const changeRequestSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
      index: true,
    },
    field: {
      type: String,
      enum: ['name', 'class', 'fatherName', 'email'],
      required: true,
    },
    currentValue: {
      type: String,
      required: true,
    },
    requestedValue: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    reason: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    teacherNote: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

changeRequestSchema.index({ student: 1, status: 1, createdAt: -1 });

export const ChangeRequest = mongoose.model('ChangeRequest', changeRequestSchema);
