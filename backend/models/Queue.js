// backend/models/Queue.js
import mongoose from 'mongoose';

const { Schema } = mongoose;

const queueSchema = new Schema(
  {
    doctorId: {
      type: Schema.Types.ObjectId,
      ref: 'Doctor',
      required: true,
      index: true
    },
    date: {
      type: String, // YYYY-MM-DD
      required: true,
      index: true
    },
    currentToken: {
      type: Number,
      default: 0
    },
    lastToken: {
      type: Number,
      default: 0
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'PAUSED'],
      default: 'ACTIVE'
    },
    pausedAt: {
      type: Date,
      default: null
    },
    counters: {
      waiting: { type: Number, default: 0 },
      checkedIn: { type: Number, default: 0 },
      called: { type: Number, default: 0 },
      inProgress: { type: Number, default: 0 },
      completed: { type: Number, default: 0 },
      skipped: { type: Number, default: 0 },
      cancelled: { type: Number, default: 0 },
      noShow: { type: Number, default: 0 },
      total: { type: Number, default: 0 }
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

queueSchema.index({ doctorId: 1, date: 1 }, { unique: true });

export const Queue = mongoose.model('Queue', queueSchema);
