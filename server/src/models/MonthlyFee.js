import mongoose from 'mongoose';

const monthlyFeeSchema = new mongoose.Schema(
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
      max: 12,
      index: true,
    },
    month: {
      type: String, // YYYY-MM
      required: true,
      match: /^\d{4}-\d{2}$/,
      index: true,
    },
    academicYear: {
      type: String, // e.g., "2026-27"
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ['unpaid', 'pending_verification', 'partial', 'paid', 'rejected'],
      default: 'unpaid',
      index: true,
    },
    paidAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    paidOn: {
      type: Date,
      default: null,
    },
    paymentMode: {
      type: String,
      enum: ['', 'upi', 'cash', 'other'],
      default: '',
    },
    receiptNo: {
      type: String,
      trim: true,
      default: '',
    },
    markedBy: {
      type: String,
      enum: ['', 'teacher', 'proof_approval'],
      default: '',
    },
    remark: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
    rejectReason: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
    dueDate: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

monthlyFeeSchema.index({ student: 1, month: 1 }, { unique: true });
monthlyFeeSchema.index({ class: 1, month: 1, status: 1 });

export const MonthlyFee = mongoose.model('MonthlyFee', monthlyFeeSchema);
