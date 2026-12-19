import mongoose from 'mongoose';

export const FEEDBACK_CATEGORIES = [
  'Teaching',
  'Study material',
  'Doubts',
  'App experience',
  'Suggestion',
  'Other',
];

const feedbackSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
      index: true,
    },
    studentName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    class: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
      index: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    category: {
      type: String,
      enum: FEEDBACK_CATEGORIES,
      default: 'Teaching',
    },
    message: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 500,
    },
    allowPublic: {
      type: Boolean,
      default: false,
    },
    hiddenFromPublic: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ['new', 'read', 'resolved'],
      default: 'new',
      index: true,
    },
    teacherReply: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    repliedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

feedbackSchema.index({ createdAt: -1 });
feedbackSchema.index({ allowPublic: 1, hiddenFromPublic: 1, rating: 1, createdAt: -1 });

export const Feedback = mongoose.model('Feedback', feedbackSchema);
