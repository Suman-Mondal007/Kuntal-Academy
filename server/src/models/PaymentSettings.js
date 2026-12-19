import mongoose from 'mongoose';

const paymentSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
    },
    upiId: {
      type: String,
      trim: true,
      default: '',
    },
    payeeName: {
      type: String,
      trim: true,
      default: 'Sahitya Bhavan',
    },
    qrImage: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    instructions: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: 'Pay via UPI/QR and upload the payment screenshot with UTR number for verification.',
    },
    // Monthly fee amount per class (1–10) used when generating MonthlyFee rows
    monthlyFeeByClass: {
      type: Map,
      of: Number,
      default: () =>
        new Map([
          ['1', 800],
          ['2', 800],
          ['3', 900],
          ['4', 900],
          ['5', 1000],
          ['6', 1000],
          ['7', 1100],
          ['8', 1100],
          ['9', 1200],
          ['10', 1200],
        ]),
    },
  },
  { timestamps: true }
);

export const PaymentSettings = mongoose.model('PaymentSettings', paymentSettingsSchema);
