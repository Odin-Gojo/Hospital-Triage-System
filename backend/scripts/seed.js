// backend/scripts/seed.js
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Hospital } from '../models/Hospital.js';
import { Department } from '../models/Department.js';
import { Doctor } from '../models/Doctor.js';
import { DoctorSchedule } from '../models/DoctorSchedule.js';
import { Appointment } from '../models/Appointment.js';
import { Queue } from '../models/Queue.js';
import { QueueEvent } from '../models/QueueEvent.js';
import { Consultation } from '../models/Consultation.js';
import { Notification } from '../models/Notification.js';
import { AuditLog } from '../models/AuditLog.js';
import { todayInTZ } from '../utils/date.js';

export async function seedDatabase() {
  if (env.NODE_ENV === 'production' && process.env.ALLOW_SEED !== 'true') {
    console.error('[Seed Error] Refusing to seed in production without ALLOW_SEED=true');
    process.exit(1);
  }

  console.log('[Seed] Connecting to MongoDB at', env.MONGO_URI);
  if (mongoose.connection.readyState !== 1) {
    await mongoose.connect(env.MONGO_URI);
  }
  console.log('[Seed] Connected. Clearing existing collections for idempotent seed...');

  await Promise.all([
    User.deleteMany({}),
    Hospital.deleteMany({}),
    Department.deleteMany({}),
    Doctor.deleteMany({}),
    DoctorSchedule.deleteMany({}),
    Appointment.deleteMany({}),
    Queue.deleteMany({}),
    QueueEvent.deleteMany({}),
    Consultation.deleteMany({}),
    Notification.deleteMany({}),
    AuditLog.deleteMany({})
  ]);

  console.log('[Seed] Creating Hospital...');
  const hospital = await Hospital.create({
    name: 'Metro General Hospital',
    address: '100 Health Way, Metropolis, NY 10001',
    contact: '+1 (555) 019-2831',
    emergencyContact: '+1 (555) 911-0000',
    status: 'active',
    rating: 4.8,
    image: 'https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&w=600&q=80'
  });

  console.log('[Seed] Creating Departments...');
  const deptCardio = await Department.create({
    hospitalId: hospital._id,
    name: 'Cardiology',
    description: 'Advanced diagnosis, heart rhythm monitoring, and non-invasive cardiovascular interventions.',
    icon: 'HeartPulse',
    color: 'rose',
    status: 'active'
  });

  const deptPeds = await Department.create({
    hospitalId: hospital._id,
    name: 'Pediatrics',
    description: 'Comprehensive preventive care, immunizations, and adolescent medicine.',
    icon: 'Baby',
    color: 'cyan',
    status: 'active'
  });

  const deptOrtho = await Department.create({
    hospitalId: hospital._id,
    name: 'Orthopedics',
    description: 'Bone fractures, joint replacements, and musculoskeletal rehabilitation.',
    icon: 'Bone',
    color: 'amber',
    status: 'active'
  });

  const deptNeuro = await Department.create({
    hospitalId: hospital._id,
    name: 'Neurology',
    description: 'Specialized clinic for neuromuscular conditions, headaches, and epilepsy.',
    icon: 'Brain',
    color: 'indigo',
    status: 'active'
  });

  console.log('[Seed] Creating Staff and Patient User accounts...');
  const commonPassword = await User.hashPassword('Password123');

  // Admin user
  const adminUser = await User.create({
    name: 'Eleanor Vance (Administrator)',
    email: 'admin@hospital.local',
    phone: '9876540001',
    passwordHash: commonPassword,
    role: 'admin',
    status: 'active'
  });

  // Receptionist user
  const receptionistUser = await User.create({
    name: 'Emily Blunt',
    email: 'reception@hospital.local',
    phone: '9876540002',
    passwordHash: commonPassword,
    role: 'receptionist',
    status: 'active'
  });

  // 5 Doctor users
  const doctorUsersData = [
    { name: 'Dr. Robert Chen', email: 'doctor@hospital.local', phone: '9876540003', dept: deptCardio, qual: 'MD, FACC, Harvard Medical', exp: '14 years', fee: 75, room: 'Cardio-302', avg: 15, rating: 4.9, img: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=600&q=80' },
    { name: 'Dr. Lisa Wang', email: 'dr.wang@hospital.local', phone: '9876540004', dept: deptPeds, qual: 'MD (Pediatrics), Johns Hopkins', exp: '9 years', fee: 60, room: 'Peds-104', avg: 12, rating: 4.8, img: 'https://images.unsplash.com/photo-1594824813511-6b2165215d2a?auto=format&fit=crop&w=600&q=80' },
    { name: 'Dr. Marcus Brody', email: 'dr.brody@hospital.local', phone: '9876540005', dept: deptOrtho, qual: 'MS (Ortho), Stanford', exp: '16 years', fee: 80, room: 'Ortho-201', avg: 20, rating: 4.7, img: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&w=600&q=80' },
    { name: 'Dr. Sarah Jenkins', email: 'dr.jenkins@hospital.local', phone: '9876540006', dept: deptNeuro, qual: 'MD, DM (Neuro), Oxford', exp: '11 years', fee: 90, room: 'Neuro-405', avg: 15, rating: 4.9, img: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=600&q=80' },
    { name: 'Dr. Priya Patel', email: 'dr.patel@hospital.local', phone: '9876540007', dept: deptCardio, qual: 'MD, DM (Cardio), AIIMS', exp: '10 years', fee: 70, room: 'Cardio-305', avg: 15, rating: 4.8, img: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=600&q=80' }
  ];

  const doctors = [];
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

  for (const d of doctorUsersData) {
    const docUser = await User.create({
      name: d.name,
      email: d.email,
      phone: d.phone,
      passwordHash: commonPassword,
      role: 'doctor',
      status: 'active'
    });

    const docRecord = await Doctor.create({
      userId: docUser._id,
      departmentId: d.dept._id,
      hospitalId: hospital._id,
      name: d.name,
      email: d.email,
      phone: d.phone,
      qualification: d.qual,
      experience: d.exp,
      consultationFee: d.fee,
      roomNumber: d.room,
      avgConsultationTime: d.avg,
      rating: d.rating,
      image: d.img,
      status: 'active'
    });

    docUser.linkedDoctorId = docRecord._id;
    await docUser.save();

    doctors.push(docRecord);

    for (const day of days) {
      await DoctorSchedule.create({
        doctorId: docRecord._id,
        dayOfWeek: day,
        startTime: '09:00 AM',
        endTime: '01:00 PM',
        slotDurationMinutes: 15,
        slotIntervalMinutes: 15,
        maxTokens: 30,
        maxTokensPerDay: 30,
        isAvailable: true
      });
    }
  }

  // 3 Patients
  const pat1 = await User.create({
    name: 'Johnathan Doe',
    email: 'john@example.com',
    phone: '9876543210',
    passwordHash: commonPassword,
    role: 'patient',
    status: 'active',
    age: 38,
    gender: 'Male'
  });

  const pat2 = await User.create({
    name: 'Sarah Connor',
    email: 'sarah@example.com',
    phone: '9876543211',
    passwordHash: commonPassword,
    role: 'patient',
    status: 'active',
    age: 29,
    gender: 'Female'
  });

  const pat3 = await User.create({
    name: 'Bruce Wayne',
    email: 'bruce@example.com',
    phone: '9876543212',
    passwordHash: commonPassword,
    role: 'patient',
    status: 'active',
    age: 42,
    gender: 'Male'
  });

  console.log('[Seed] Populating live queue and appointments for Dr. Robert Chen...');
  const today = todayInTZ();
  const now = new Date();
  const primaryDoc = doctors[0]; // Dr. Robert Chen

  // Create queue for primaryDoc (D5 compliant: single active CALLED token #4)
  await Queue.create({
    doctorId: primaryDoc._id,
    date: today,
    currentToken: 4,
    lastToken: 6,
    status: 'ACTIVE',
    counters: {
      waiting: 1,
      checkedIn: 1,
      called: 1,
      inProgress: 0,
      completed: 3,
      skipped: 0,
      cancelled: 0,
      noShow: 0,
      total: 6
    }
  });

  // Token 1: Completed
  const apt1 = await Appointment.create({
    patientId: pat2._id,
    patientName: pat2.name,
    patientPhone: pat2.phone,
    doctorId: primaryDoc._id,
    hospitalId: hospital._id,
    departmentId: deptCardio._id,
    date: today,
    tokenNumber: 1,
    priority: false,
    status: 'COMPLETED',
    type: 'ONLINE',
    slotTime: '09:00 AM',
    bookingTime: new Date(now.getTime() - 150 * 60000),
    checkInTime: new Date(now.getTime() - 130 * 60000),
    calledTime: new Date(now.getTime() - 120 * 60000),
    inProgressTime: new Date(now.getTime() - 118 * 60000),
    completedTime: new Date(now.getTime() - 105 * 60000),
    notes: 'Routine ECG reviewed. Normal sinus rhythm.'
  });

  await Consultation.create({
    appointmentId: apt1._id,
    doctorId: primaryDoc._id,
    patientId: pat2._id,
    startTime: apt1.inProgressTime,
    endTime: apt1.completedTime,
    durationMinutes: 13,
    diagnosis: 'Normal sinus rhythm',
    prescription: 'Electrolyte balance advised, maintain hydration.',
    notes: apt1.notes
  });

  // Token 2: Completed
  const apt2 = await Appointment.create({
    patientId: pat3._id,
    patientName: pat3.name,
    patientPhone: pat3.phone,
    doctorId: primaryDoc._id,
    hospitalId: hospital._id,
    departmentId: deptCardio._id,
    date: today,
    tokenNumber: 2,
    priority: false,
    status: 'COMPLETED',
    type: 'ONLINE',
    slotTime: '09:15 AM',
    bookingTime: new Date(now.getTime() - 140 * 60000),
    checkInTime: new Date(now.getTime() - 100 * 60000),
    calledTime: new Date(now.getTime() - 95 * 60000),
    inProgressTime: new Date(now.getTime() - 93 * 60000),
    completedTime: new Date(now.getTime() - 78 * 60000),
    notes: 'Post-exertion palpitation follow-up. Blood pressure optimal.'
  });

  await Consultation.create({
    appointmentId: apt2._id,
    doctorId: primaryDoc._id,
    patientId: pat3._id,
    startTime: apt2.inProgressTime,
    endTime: apt2.completedTime,
    durationMinutes: 15,
    diagnosis: 'Benign stress palpitations',
    prescription: 'Magnesium 250mg once daily.',
    notes: apt2.notes
  });

  // Token 3: Completed Walk-in (finished before Token #4 was called, honoring D5 single active patient)
  const apt3 = await Appointment.create({
    patientId: pat2._id,
    patientName: 'Arthur Dent (Walk-in)',
    patientPhone: '9876543299',
    doctorId: primaryDoc._id,
    hospitalId: hospital._id,
    departmentId: deptCardio._id,
    date: today,
    tokenNumber: 3,
    priority: true,
    status: 'COMPLETED',
    type: 'WALK_IN',
    slotTime: '09:30 AM',
    bookingTime: new Date(now.getTime() - 80 * 60000),
    checkInTime: new Date(now.getTime() - 75 * 60000),
    calledTime: new Date(now.getTime() - 25 * 60000),
    inProgressTime: new Date(now.getTime() - 22 * 60000),
    completedTime: new Date(now.getTime() - 8 * 60000),
    notes: 'Bedside echocardiogram normal.'
  });

  await Consultation.create({
    appointmentId: apt3._id,
    doctorId: primaryDoc._id,
    patientId: pat2._id,
    startTime: apt3.inProgressTime,
    endTime: apt3.completedTime,
    durationMinutes: 14,
    diagnosis: 'Normal echocardiogram',
    prescription: 'Annual checkup recommended.',
    notes: apt3.notes
  });

  // Token 4: Called right now (Assigned to test patient John Doe!)
  const apt4 = await Appointment.create({
    patientId: pat1._id,
    patientName: pat1.name,
    patientPhone: pat1.phone,
    doctorId: primaryDoc._id,
    hospitalId: hospital._id,
    departmentId: deptCardio._id,
    date: today,
    tokenNumber: 4,
    priority: false,
    status: 'CALLED',
    type: 'ONLINE',
    slotTime: '09:45 AM',
    bookingTime: new Date(now.getTime() - 60 * 60000),
    checkInTime: new Date(now.getTime() - 35 * 60000),
    calledTime: new Date(now.getTime() - 3 * 60000),
    notes: 'Annual cardiology screening.'
  });

  await Notification.create({
    userId: pat1._id,
    appointmentId: apt4._id,
    title: 'Your Turn! Token Called',
    message: 'Token #4 has been called for Dr. Robert Chen (Room Cardio-302). Please proceed immediately.',
    type: 'QUEUE_ALERT'
  });

  // Token 5: Checked In (waiting in lobby)
  await Appointment.create({
    patientId: pat3._id,
    patientName: 'Diana Prince',
    patientPhone: '9876543215',
    doctorId: primaryDoc._id,
    hospitalId: hospital._id,
    departmentId: deptCardio._id,
    date: today,
    tokenNumber: 5,
    priority: false,
    status: 'CHECKED_IN',
    type: 'ONLINE',
    slotTime: '10:00 AM',
    bookingTime: new Date(now.getTime() - 50 * 60000),
    checkInTime: new Date(now.getTime() - 20 * 60000)
  });

  // Token 6: Booked (Waiting to arrive/check-in)
  await Appointment.create({
    patientId: pat1._id,
    patientName: 'Barry Allen',
    patientPhone: '9876543216',
    doctorId: primaryDoc._id,
    hospitalId: hospital._id,
    departmentId: deptCardio._id,
    date: today,
    tokenNumber: 6,
    priority: false,
    status: 'WAITING',
    type: 'ONLINE',
    slotTime: '10:15 AM',
    bookingTime: new Date(now.getTime() - 30 * 60000)
  });

  console.log('\n======================================================');
  console.log('  Database successfully seeded with demo data:');
  console.log('  - 1 Hospital, 4 Departments');
  console.log('  - 5 Doctors, each with weekly DoctorSchedules');
  console.log('  - 7 Staff accounts (Password123):');
  console.log('      admin@hospital.local        -> Admin');
  console.log('      reception@hospital.local    -> Receptionist');
  console.log('      doctor@hospital.local       -> Dr. Robert Chen');
  console.log('      dr.wang@hospital.local      -> Dr. Lisa Wang');
  console.log('      dr.brody@hospital.local     -> Dr. Marcus Brody');
  console.log('      dr.jenkins@hospital.local   -> Dr. Sarah Jenkins');
  console.log('      dr.patel@hospital.local     -> Dr. Priya Patel');
  console.log('  - 3 Patients (Password123):');
  console.log('      john@example.com   -> Patient (Holds Token #4 CALLED)');
  console.log('      sarah@example.com  -> Patient');
  console.log('      bruce@example.com  -> Patient');
  console.log('  - 6 Appointments with queue/events for today (' + today + ')');
  console.log('======================================================\n');
}

// Execute if run directly
if (process.argv[1]?.endsWith('seed.js')) {
  seedDatabase()
    .then(async () => {
      await mongoose.disconnect();
      console.log('[Seed] Disconnected. Done!');
      process.exit(0);
    })
    .catch((err) => {
      console.error('[Seed Error]', err);
      process.exit(1);
    });
}
