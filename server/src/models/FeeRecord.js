import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    amount: {
      type: Number,
      required: true,
      min: 1,
    },
    method: {
      type: String,
      enum: ['cash', 'upi', 'online', 'bank_transfer'],
      required: true,
    },
    referenceId: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    receiptNumber: {
      type: String,
      required: true,
      trim: true,
    },
    paidAt: {
      type: Date,
      default: Date.now,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 240,
      default: '',
    },
    // Razorpay / gateway extension fields (nullable until gateway integration)
    gatewayProvider: {
      type: String,
      default: null,
    },
    gatewayOrderId: {
      type: String,
      default: null,
    },
    gatewayPaymentId: {
      type: String,
      default: null,
    },
  },
  { _id: true }
);

const feeRecordSchema = new mongoose.Schema(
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
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    feeStructure: [
      {
        label: { type: String, required: true, trim: true },
        amount: { type: Number, required: true, min: 0 },
      },
    ],
    amountDue: {
      type: Number,
      required: true,
      min: 0,
    },
    amountPaid: {
      type: Number,
      default: 0,
      min: 0,
    },
    dueDate: {
      type: Date,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['pending', 'partial', 'paid'],
      default: 'pending',
      index: true,
    },
    reminderSentAt: {
      type: Date,
      default: null,
    },
    gatewayOrderId: {
      type: String,
      default: null,
    },
    payments: {
      type: [paymentSchema],
      default: [],
    },
  },
  { timestamps: true }
);

feeRecordSchema.index({ student: 1, status: 1, dueDate: 1 });

export const FeeRecord = mongoose.model('FeeRecord', feeRecordSchema);
