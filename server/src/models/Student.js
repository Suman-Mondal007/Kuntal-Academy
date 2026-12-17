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
      max: 10,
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
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  }
);

studentSchema.index({ name: 'text', mobile: 'text' });
studentSchema.index({ status: 1, class: 1, createdAt: -1 });

export const Student = mongoose.model('Student', studentSchema);
