// backend/models/Doctor.js
import mongoose from 'mongoose';

const { Schema } = mongoose;

const doctorSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true
    },
    departmentId: {
      type: Schema.Types.ObjectId,
      ref: 'Department',
      required: true,
      index: true
    },
    hospitalId: {
      type: Schema.Types.ObjectId,
      ref: 'Hospital',
      required: true,
      index: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    phone: {
      type: String,
      required: true,
      trim: true
    },
    qualification: {
      type: String,
      default: 'MBBS, MD'
    },
    experience: {
      type: String,
      default: '8+ years'
    },
    consultationFee: {
      type: Number,
      default: 50
    },
    roomNumber: {
      type: String,
      default: '101'
    },
    avgConsultationTime: {
      type: Number,
      default: 15 // in minutes, used in wait time calculation (FR-B13)
    },
    rating: {
      type: Number,
      default: 4.8
    },
    image: {
      type: String,
      default: ''
    },
    status: {
      type: String,
      enum: ['active', 'on_leave', 'inactive'],
      default: 'active'
    }
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        delete ret.__v;
        ret.id = ret._id.toString();
        ret.avgConsultMinutes = ret.avgConsultationTime || 15;
        ret.avatar = ret.image || '';
        return ret;
      }
    }
  }
);

export const Doctor = mongoose.model('Doctor', doctorSchema);
