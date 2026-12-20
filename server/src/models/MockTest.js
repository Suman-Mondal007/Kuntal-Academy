import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema(
  {
    questionText: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1500,
    },
    options: {
      type: [String],
      required: true,
      validate: [(arr) => arr.length >= 2 && arr.length <= 6, 'Provide 2 to 6 options.'],
    },
    correctOptionIndex: {
      type: Number,
      required: true,
      min: 0,
    },
    marks: {
      type: Number,
      default: 1,
      min: 1,
      max: 20,
    },
    explanation: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
  },
  { _id: true }
);

const mockTestSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    class: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
      index: true,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    durationMinutes: {
      type: Number,
      required: true,
      min: 5,
      max: 180,
    },
    totalMarks: {
      type: Number,
      default: 0,
    },
    isPublished: {
      type: Boolean,
      default: true,
      index: true,
    },
    questions: {
      type: [questionSchema],
      default: [],
    },
  },
  { timestamps: true }
);

mockTestSchema.index({ class: 1, isPublished: 1, createdAt: -1 });

export const MockTest = mongoose.model('MockTest', mockTestSchema);
