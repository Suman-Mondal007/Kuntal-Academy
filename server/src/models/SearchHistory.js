import mongoose from 'mongoose';

const searchHistorySchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
      unique: true,
    },
    queries: [
      {
        topic: { type: String, required: true, trim: true, maxlength: 200 },
        subject: { type: String, trim: true, maxlength: 80, default: 'General' },
        includeClass: { type: Boolean, default: true },
        searchedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

export const SearchHistory = mongoose.model('SearchHistory', searchHistorySchema);
