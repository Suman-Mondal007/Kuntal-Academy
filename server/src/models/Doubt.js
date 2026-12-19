import mongoose from 'mongoose';

const doubtMessageSchema = new mongoose.Schema(
  {
    sender: {
      type: String,
      enum: ['student', 'teacher'],
      required: true,
    },
    text: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: '',
    },
    images: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    audioUrl: {
      type: String,
      default: '',
    },
    audio: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
      resourceType: { type: String, default: 'video' },
      bytes: { type: Number, default: 0 },
    },
    link: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const doubtSchema = new mongoose.Schema(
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
    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 160,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 3000,
    },
    images: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    audioUrl: {
      type: String,
      default: '',
    },
    audio: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
      resourceType: { type: String, default: 'video' },
      bytes: { type: Number, default: 0 },
    },
    status: {
      type: String,
      enum: ['pending', 'solved', 'reopened'],
      default: 'pending',
      index: true,
    },
    messages: {
      type: [doubtMessageSchema],
      default: [],
    },
    studentSeen: {
      type: Boolean,
      default: true,
    },
    teacherSeen: {
      type: Boolean,
      default: false,
    },
    repliedAt: {
      type: Date,
      default: null,
    },
    feedback: {
      type: String,
      enum: ['', 'understood', 'confused'],
      default: '',
    },
  },
  { timestamps: true }
);

doubtSchema.index({ student: 1, status: 1, createdAt: -1 });
doubtSchema.index({ class: 1, subject: 1, status: 1, createdAt: -1 });

export const Doubt = mongoose.model('Doubt', doubtSchema);
