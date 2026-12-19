import mongoose from 'mongoose';

const homeworkSchema = new mongoose.Schema(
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
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 3000,
    },
    dueDate: {
      type: Date,
      required: true,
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
    maxMarks: {
      type: Number,
      default: 10,
      min: 1,
      max: 200,
    },
  },
  { timestamps: true }
);

homeworkSchema.index({ class: 1, dueDate: 1 });

export const Homework = mongoose.model('Homework', homeworkSchema);
