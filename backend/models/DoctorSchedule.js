// backend/models/DoctorSchedule.js
import mongoose from 'mongoose';

const { Schema } = mongoose;

const doctorScheduleSchema = new Schema(
  {
    doctorId: {
      type: Schema.Types.ObjectId,
      ref: 'Doctor',
      required: true,
      index: true
    },
    dayOfWeek: {
      type: Schema.Types.Mixed, // string ('Monday') or number (1)
      required: true
    },
    startTime: {
      type: String,
      default: '09:00 AM'
    },
    endTime: {
      type: String,
      default: '01:00 PM'
    },
    slotDurationMinutes: {
      type: Number,
      default: 15
    },
    slotIntervalMinutes: {
      type: Number,
      default: 15
    },
    maxTokens: {
      type: Number,
      default: 40
    },
    maxTokensPerDay: {
      type: Number,
      default: 40
    },
    isAvailable: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        delete ret.__v;
        ret.id = ret._id.toString();
        ret.doctorId = ret.doctorId?.toString() || ret.doctorId;
        ret.slotIntervalMinutes = ret.slotIntervalMinutes || ret.slotDurationMinutes || 15;
        ret.slotDurationMinutes = ret.slotDurationMinutes || ret.slotIntervalMinutes || 15;
        ret.maxTokensPerDay = ret.maxTokensPerDay || ret.maxTokens || 40;
        ret.maxTokens = ret.maxTokens || ret.maxTokensPerDay || 40;
        return ret;
      }
    }
  }
);

doctorScheduleSchema.index({ doctorId: 1, dayOfWeek: 1 });

export const DoctorSchedule = mongoose.model('DoctorSchedule', doctorScheduleSchema);
