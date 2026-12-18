import mongoose from 'mongoose';

const resultSchema = new mongoose.Schema(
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
    examName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    examDate: {
      type: Date,
      required: true,
      index: true,
    },
    subjects: [
      {
        subject: { type: String, required: true, trim: true },
        marksObtained: { type: Number, required: true, min: 0 },
        maxMarks: { type: Number, required: true, min: 1 },
      },
    ],
    totalObtained: {
      type: Number,
      required: true,
    },
    totalMax: {
      type: Number,
      required: true,
    },
    percentage: {
      type: Number,
      required: true,
    },
    grade: {
      type: String,
      required: true,
      trim: true,
    },
    remarks: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  { timestamps: true }
);

resultSchema.index({ student: 1, examDate: -1 });

export const Result = mongoose.model('Result', resultSchema);
