import mongoose from 'mongoose';

const noticeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 160,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 4000,
    },
    category: {
      type: String,
      enum: ['General', 'Exam', 'Holiday', 'Fees', 'Event'],
      default: 'General',
      index: true,
    },
    targetClasses: {
      type: [Number],
      default: [], // empty = all classes 1..10
    },
    isImportant: {
      type: Boolean,
      default: false,
      index: true,
    },
    attachmentUrl: {
      type: String,
      default: '',
    },
    attachmentName: {
      type: String,
      default: '',
    },
    attachment: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
      resourceType: { type: String, default: 'raw' },
      bytes: { type: Number, default: 0 },
      name: { type: String, default: '' },
    },
    readBy: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }],
      default: [],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Teacher',
      required: true,
    },
  },
  { timestamps: true }
);

noticeSchema.index({ createdAt: -1 });
noticeSchema.index({ targetClasses: 1, isImportant: -1, createdAt: -1 });

export const Notice = mongoose.model('Notice', noticeSchema);
