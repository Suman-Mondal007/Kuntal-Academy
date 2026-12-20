import mongoose from 'mongoose';

const timetableSlotSchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      required: true,
    },
    startTime: {
      type: String,
      required: true,
      trim: true,
    },
    endTime: {
      type: String,
      required: true,
      trim: true,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    topic: {
      type: String,
      trim: true,
      maxlength: 140,
      default: '',
    },
    roomOrMode: {
      type: String,
      trim: true,
      maxlength: 80,
      default: 'Offline Batch',
    },
    joinLink: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  { _id: true }
);

const timetableSchema = new mongoose.Schema(
  {
    class: {
      type: Number,
      required: true,
      unique: true,
      min: 1,
      max: 12,
    },
    slots: {
      type: [timetableSlotSchema],
      default: [],
    },
  },
  { timestamps: true }
);

export const Timetable = mongoose.model('Timetable', timetableSchema);
