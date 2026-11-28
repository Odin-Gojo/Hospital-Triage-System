// backend/models/Settings.js
import mongoose from 'mongoose';

const { Schema } = mongoose;

const settingsSchema = new Schema(
  {
    approachingTurnThreshold: {
      type: Number,
      default: 2,
      min: 1,
      max: 10
    },
    defaultConsultMinutes: {
      type: Number,
      default: 15,
      min: 5,
      max: 60
    },
    noShowGraceMinutes: {
      type: Number,
      default: 10,
      min: 3,
      max: 60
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

export const Settings = mongoose.model('Settings', settingsSchema);
