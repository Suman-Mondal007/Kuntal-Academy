import mongoose from 'mongoose';

const homeworkSubmissionSchema = new mongoose.Schema(
  {
    homework: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Homework',
      required: true,
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
      index: true,
    },
    text: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: '',
    },
    files: {
      type: [
        {
          url: String,
          name: String,
          mimeType: String,
        },
      ],
      default: [],
    },
    status: {
      type: String,
      enum: ['submitted', 'reviewed'],
      default: 'submitted',
    },
    marks: {
      type: Number,
      default: null,
    },
    remarks: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

homeworkSubmissionSchema.index({ homework: 1, student: 1 }, { unique: true });

export const HomeworkSubmission = mongoose.model('HomeworkSubmission', homeworkSubmissionSchema);
