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

async function seedDatabase() {
  console.log('[Seed] Connecting to MongoDB at', env.MONGO_URI);
  await mongoose.connect(env.MONGO_URI);
  console.log('[Seed] Connected. Clearing existing collections...');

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
    Notification.deleteMany({})
  ]);

  console.log('[Seed] Collections cleared. Creating hospitals...');

  const hosp1 = await Hospital.create({
    name: 'Metro General Hospital',
    address: '100 Health Way, Metropolis, NY 10001',
    contact: '+1 (555) 019-2831',
    emergencyContact: '+1 (555) 911-0000',
    status: 'active',
    rating: 4.8,
    image: 'https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&w=600&q=80'
  });

  const hosp2 = await Hospital.create({
    name: 'St. Jude Health & Research Center',
    address: '45 Central Avenue, Metropolis, NY 10022',
    contact: '+1 (555) 019-5842',
    emergencyContact: '+1 (555) 911-0011',
    status: 'active',
    rating: 4.9,
    image: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=600&q=80'
  });

  console.log('[Seed] Creating departments...');

  const deptCardio = await Department.create({
    hospitalId: hosp1._id,
    name: 'Cardiology',
    description: 'Advanced diagnosis, heart rhythm monitoring, and non-invasive cardiovascular interventions.',
    icon: 'HeartPulse',
    color: 'rose',
    status: 'active'
  });

  const deptPeds = await Department.create({
    hospitalId: hosp1._id,
    name: 'Pediatrics',
    description: 'Comprehensive preventive care, immunizations, and adolescent medicine.',
    icon: 'Baby',
    color: 'cyan',
    status: 'active'
  });

  const deptOrtho = await Department.create({
    hospitalId: hosp1._id,
    name: 'Orthopedics',
    description: 'Bone fractures, joint replacements, and musculoskeletal rehabilitation.',
    icon: 'Bone',
    color: 'amber',
    status: 'active'
  });

  const deptNeuro = await Department.create({
    hospitalId: hosp2._id,
    name: 'Neurology',
    description: 'Specialized clinic for neuromuscular conditions, headaches, and epilepsy.',
    icon: 'Brain',
    color: 'indigo',
    status: 'active'
  });

  console.log('[Seed] Creating staff and patient user accounts...');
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

  // Doctor users
  const doctorUser1 = await User.create({
    name: 'Dr. Robert Chen',
    email: 'doctor@hospital.local',
    phone: '9876540003',
    passwordHash: commonPassword,
    role: 'doctor',
    status: 'active'
  });

  const doctorUser2 = await User.create({
    name: 'Dr. Lisa Wang',
    email: 'dr.wang@hospital.local',
    phone: '9876540004',
    passwordHash: commonPassword,
    role: 'doctor',
    status: 'active'
  });

  // Patient users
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

  console.log('[Seed] Creating Doctor records and linking accounts...');

  const doc1 = await Doctor.create({
    userId: doctorUser1._id,
    departmentId: deptCardio._id,
    hospitalId: hosp1._id,
    name: 'Dr. Robert Chen',
    email: doctorUser1.email,
    phone: doctorUser1.phone,
    qualification: 'MD, FACC, Harvard Medical',
    experience: '14 years',
    consultationFee: 75,
    roomNumber: 'Cardio-302',
    avgConsultationTime: 15,
    rating: 4.9,
    image: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=600&q=80',
    status: 'active'
  });

  doctorUser1.linkedDoctorId = doc1._id;
  await doctorUser1.save();

  const doc2 = await Doctor.create({
    userId: doctorUser2._id,
    departmentId: deptPeds._id,
    hospitalId: hosp1._id,
    name: 'Dr. Lisa Wang',
    email: doctorUser2.email,
    phone: doctorUser2.phone,
    qualification: 'MD (Pediatrics), Johns Hopkins',
    experience: '9 years',
    consultationFee: 60,
    roomNumber: 'Peds-104',
    avgConsultationTime: 12,
    rating: 4.8,
    image: 'https://images.unsplash.com/photo-1594824813511-6b2165215d2a?auto=format&fit=crop&w=600&q=80',
    status: 'active'
  });

  doctorUser2.linkedDoctorId = doc2._id;
  await doctorUser2.save();

  console.log('[Seed] Creating doctor schedules...');

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  for (const day of days) {
    await DoctorSchedule.create({
      doctorId: doc1._id,
      dayOfWeek: day,
      startTime: '09:00 AM',
      endTime: '01:00 PM',
      slotDurationMinutes: 15,
      maxTokens: 25,
      isAvailable: true
    });
    await DoctorSchedule.create({
      doctorId: doc2._id,
      dayOfWeek: day,
      startTime: '10:00 AM',
      endTime: '02:00 PM',
      slotDurationMinutes: 15,
      maxTokens: 20,
      isAvailable: true
    });
  }

  console.log('[Seed] Populating live queue, appointments, events, and consultations...');
  const today = new Date().toISOString().split('T')[0];
  const now = new Date();

  // Create queue for doc1
  const queue1 = await Queue.create({
    doctorId: doc1._id,
    date: today,
    currentToken: 4, // Token 4 is CALLED right now!
    lastToken: 6,
    status: 'ACTIVE',
    counters: {
      waiting: 1,
      checkedIn: 1,
      called: 1,
      inProgress: 1,
      completed: 2,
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
    doctorId: doc1._id,
    hospitalId: hosp1._id,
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
    doctorId: doc1._id,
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
    doctorId: doc1._id,
    hospitalId: hosp1._id,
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
    doctorId: doc1._id,
    patientId: pat3._id,
    startTime: apt2.inProgressTime,
    endTime: apt2.completedTime,
    durationMinutes: 15,
    diagnosis: 'Benign stress palpitations',
    prescription: 'Magnesium 250mg once daily.',
    notes: apt2.notes
  });

  // Token 3: In Progress
  const apt3 = await Appointment.create({
    patientId: pat2._id,
    patientName: 'Arthur Dent (Walk-in)',
    patientPhone: '9876543299',
    doctorId: doc1._id,
    hospitalId: hosp1._id,
    departmentId: deptCardio._id,
    date: today,
    tokenNumber: 3,
    priority: true,
    status: 'IN_PROGRESS',
    type: 'WALK_IN',
    slotTime: '09:30 AM',
    bookingTime: new Date(now.getTime() - 80 * 60000),
    checkInTime: new Date(now.getTime() - 75 * 60000),
    calledTime: new Date(now.getTime() - 25 * 60000),
    inProgressTime: new Date(now.getTime() - 22 * 60000),
    notes: 'Undergoing bedside echocardiogram.'
  });

  // Token 4: Called right now (Assigned to logged-in test user John Doe!)
  const apt4 = await Appointment.create({
    patientId: pat1._id,
    patientName: pat1.name,
    patientPhone: pat1.phone,
    doctorId: doc1._id,
    hospitalId: hosp1._id,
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

  // Notification for John Doe
  await Notification.create({
    userId: pat1._id,
    appointmentId: apt4._id,
    title: 'Your Turn! Token Called',
    message: 'Token #4 has been called for Dr. Robert Chen (Room Cardio-302). Please proceed immediately.',
    type: 'QUEUE_ALERT'
  });

  // Token 5: Checked In (waiting in lobby)
  const apt5 = await Appointment.create({
    patientId: pat3._id,
    patientName: 'Diana Prince',
    patientPhone: '9876543215',
    doctorId: doc1._id,
    hospitalId: hosp1._id,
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
  const apt6 = await Appointment.create({
    patientId: pat1._id,
    patientName: 'Barry Allen',
    patientPhone: '9876543216',
    doctorId: doc1._id,
    hospitalId: hosp1._id,
    departmentId: deptCardio._id,
    date: today,
    tokenNumber: 6,
    priority: false,
    status: 'WAITING',
    type: 'ONLINE',
    slotTime: '10:15 AM',
    bookingTime: new Date(now.getTime() - 30 * 60000)
  });

  console.log('[Seed] Database successfully seeded with:');
  console.log(' - 2 Hospitals, 4 Departments');
  console.log(' - 2 Doctors, 10 Schedules');
  console.log(' - 4 Staff/Admin accounts (Password123):');
  console.log('     admin@hospital.local (Admin)');
  console.log('     reception@hospital.local (Receptionist)');
  console.log('     doctor@hospital.local (Dr. Robert Chen)');
  console.log('     dr.wang@hospital.local (Dr. Lisa Wang)');
  console.log(' - 3 Patients (Password123):');
  console.log('     john@example.com (Patient - Holds Token #4 CALLED)');
  console.log('     sarah@example.com (Patient)');
  console.log('     bruce@example.com (Patient)');
  console.log(' - 6 Appointments with full Queue & QueueEvents history');

  await mongoose.disconnect();
  console.log('[Seed] Disconnected. Done!');
}

seedDatabase().catch((err) => {
  console.error('[Seed Error]', err);
  process.exit(1);
});
