import mongoose from 'mongoose';

const paymentProofSchema = new mongoose.Schema(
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
    },
    monthlyFeeIds: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'MonthlyFee' }],
      required: true,
    },
    months: {
      type: [String], // YYYY-MM labels covered by this proof
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 1,
    },
    approvedAmount: {
      type: Number,
      default: null,
    },
    transactionId: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    screenshot: {
      url: { type: String, required: true },
      publicId: { type: String, default: '' },
      resourceType: { type: String, default: 'image' },
      bytes: { type: Number, default: 0 },
    },
    note: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    rejectReason: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
    receiptNo: {
      type: String,
      trim: true,
      default: '',
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

paymentProofSchema.index({ status: 1, createdAt: -1 });
paymentProofSchema.index({ student: 1, createdAt: -1 });

export const PaymentProof = mongoose.model('PaymentProof', paymentProofSchema);
