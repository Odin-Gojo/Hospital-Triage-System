// backend/models/Appointment.js
import mongoose from 'mongoose';

const { Schema } = mongoose;

const appointmentSchema = new Schema(
  {
    patientId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    patientName: {
      type: String,
      required: true,
      trim: true
    },
    patientPhone: {
      type: String,
      required: true,
      trim: true
    },
    doctorId: {
      type: Schema.Types.ObjectId,
      ref: 'Doctor',
      required: true,
      index: true
    },
    hospitalId: {
      type: Schema.Types.ObjectId,
      ref: 'Hospital',
      required: true
    },
    departmentId: {
      type: Schema.Types.ObjectId,
      ref: 'Department',
      required: true
    },
    date: {
      type: String, // YYYY-MM-DD
      required: true,
      index: true
    },
    tokenNumber: {
      type: Number,
      required: true
    },
    priority: {
      type: Boolean,
      default: false
    },
    status: {
      type: String,
      enum: [
        'WAITING',
        'CHECKED_IN',
        'CALLED',
        'IN_PROGRESS',
        'COMPLETED',
        'CANCELLED',
        'SKIPPED',
        'NO_SHOW'
      ],
      default: 'WAITING',
      index: true
    },
    type: {
      type: String,
      enum: ['ONLINE', 'WALK_IN'],
      default: 'ONLINE'
    },
    slotTime: {
      type: String,
      default: '09:00 AM'
    },
    bookingTime: {
      type: Date,
      default: Date.now
    },
    checkInTime: {
      type: Date,
      default: null
    },
    calledTime: {
      type: Date,
      default: null
    },
    inProgressTime: {
      type: Date,
      default: null
    },
    completedTime: {
      type: Date,
      default: null
    },
    notes: {
      type: String,
      default: ''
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

// Unique token number per doctor per date (FR-B6)
appointmentSchema.index({ doctorId: 1, date: 1, tokenNumber: 1 }, { unique: true });

// Partial unique index enforcing at most one active token per patient per doctor per date (S-04 / FR-B7)
appointmentSchema.index(
  { patientId: 1, doctorId: 1, date: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ['WAITING', 'CHECKED_IN', 'CALLED', 'IN_PROGRESS'] }
    }
  }
);

// D5: Partial unique index enforcing at most ONE active (CALLED or IN_PROGRESS) patient per doctor per date
appointmentSchema.index(
  { doctorId: 1, date: 1 },
  {
    unique: true,
    name: 'single_active_patient_per_doctor_date',
    partialFilterExpression: {
      status: { $in: ['CALLED', 'IN_PROGRESS'] }
    }
  }
);

export const Appointment = mongoose.model('Appointment', appointmentSchema);
