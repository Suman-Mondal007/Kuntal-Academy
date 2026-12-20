import mongoose from 'mongoose';

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    class: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },
    dob: {
      type: Date,
      required: true,
    },
    gender: {
      type: String,
      required: true,
      enum: ['Male', 'Female', 'Other'],
    },
    schoolName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },
    fatherName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    motherName: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    address: {
      type: String,
      required: true,
      trim: true,
      maxlength: 400,
    },
    mobile: {
      type: String,
      required: true,
      trim: true,
    },
    altMobile: {
      type: String,
      trim: true,
      default: '',
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    approvedAt: {
      type: Date,
      default: null,
    },
    billingStartMonth: {
      type: String,
      trim: true,
      default: '',
      match: [/^$|^\d{4}-\d{2}$/, 'billingStartMonth must be YYYY-MM'],
    },
    profilePhotoUrl: {
      type: String,
      default: '',
    },
    photo: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    preferences: {
      emailOnDoubtReply: {
        type: Boolean,
        default: true,
      },
      noticeAlerts: {
        type: Boolean,
        default: true,
      },
    },
    tokenVersion: {
      type: Number,
      default: 0,
      select: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.tokenVersion;
        delete ret.__v;
        return ret;
      },
    },
  }
);

studentSchema.index({ name: 'text', mobile: 'text' });
studentSchema.index({ status: 1, class: 1, createdAt: -1 });

export const Student = mongoose.model('Student', studentSchema);
