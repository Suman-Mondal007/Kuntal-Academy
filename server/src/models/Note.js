import mongoose from 'mongoose';

const noteSchema = new mongoose.Schema(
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
    chapter: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    fileType: {
      type: String,
      enum: ['pdf', 'image', 'link'],
      required: true,
    },
    fileUrl: {
      type: String,
      default: '',
    },
    fileName: {
      type: String,
      default: '',
    },
    file: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
      resourceType: { type: String, default: 'raw' },
      bytes: { type: Number, default: 0 },
      name: { type: String, default: '' },
    },
    externalLink: {
      type: String,
      trim: true,
      default: '',
    },
    isVisible: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

noteSchema.index({ class: 1, subject: 1, createdAt: -1 });

export const Note = mongoose.model('Note', noteSchema);
