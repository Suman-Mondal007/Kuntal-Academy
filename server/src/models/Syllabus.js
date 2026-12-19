import mongoose from 'mongoose';

const syllabusSchema = new mongoose.Schema(
  {
    class: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
      index: true,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
      index: true,
    },
    chapterName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    topics: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: '',
    },
    plannedDate: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['not_started', 'in_progress', 'completed'],
      default: 'not_started',
      index: true,
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

syllabusSchema.index({ class: 1, subject: 1, order: 1, createdAt: 1 });

export const Syllabus = mongoose.model('Syllabus', syllabusSchema);
