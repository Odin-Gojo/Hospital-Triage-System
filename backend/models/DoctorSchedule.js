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
      type: String, // 'Monday', 'Tuesday', etc.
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
    maxTokens: {
      type: Number,
      default: 25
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
        return ret;
      }
    }
  }
);

doctorScheduleSchema.index({ doctorId: 1, dayOfWeek: 1 });

export const DoctorSchedule = mongoose.model('DoctorSchedule', doctorScheduleSchema);
