// frontend/src/services/mockStore/initialStore.js
import {
  INITIAL_HOSPITALS,
  INITIAL_DEPARTMENTS,
  INITIAL_USERS,
  INITIAL_DOCTORS,
  INITIAL_SCHEDULES
} from './mockData';
import { getTodayDateString } from '../../utils/formatTime';

const STORAGE_KEY = 'smart_hospital_store_v2';

export function createInitialSeedState() {
  const today = getTodayDateString();
  const now = new Date();

  // Create initial appointments for Doctor 1 (Dr. Robert Chen - Cardiology)
  const appointments = [
    {
      id: 'apt-101',
      patientId: 'u-pat-2',
      patientName: 'Sarah Connor',
      patientPhone: '9876543211',
      doctorId: 'doc-1',
      hospitalId: 'hosp-1',
      departmentId: 'dept-1',
      date: today,
      tokenNumber: 1,
      priority: false,
      status: 'COMPLETED',
      type: 'ONLINE',
      slotTime: '09:00 AM',
      bookingTime: new Date(now.getTime() - 150 * 60000).toISOString(),
      checkInTime: new Date(now.getTime() - 130 * 60000).toISOString(),
      calledTime: new Date(now.getTime() - 120 * 60000).toISOString(),
      inProgressTime: new Date(now.getTime() - 118 * 60000).toISOString(),
      completedTime: new Date(now.getTime() - 105 * 60000).toISOString(),
      notes: 'Routine ECG reviewed. Normal sinus rhythm.'
    },
    {
      id: 'apt-102',
      patientId: 'u-pat-3',
      patientName: 'Bruce Wayne',
      patientPhone: '9876543212',
      doctorId: 'doc-1',
      hospitalId: 'hosp-1',
      departmentId: 'dept-1',
      date: today,
      tokenNumber: 2,
      priority: false,
      status: 'COMPLETED',
      type: 'ONLINE',
      slotTime: '09:15 AM',
      bookingTime: new Date(now.getTime() - 140 * 60000).toISOString(),
      checkInTime: new Date(now.getTime() - 100 * 60000).toISOString(),
      calledTime: new Date(now.getTime() - 95 * 60000).toISOString(),
      inProgressTime: new Date(now.getTime() - 93 * 60000).toISOString(),
      completedTime: new Date(now.getTime() - 78 * 60000).toISOString(),
      notes: 'Post-exertion palpitation follow-up. Blood pressure optimal.'
    },
    {
      id: 'apt-103',
      patientId: 'u-pat-walkin-1',
      patientName: 'Arthur Dent',
      patientPhone: '9876543299',
      doctorId: 'doc-1',
      hospitalId: 'hosp-1',
      departmentId: 'dept-1',
      date: today,
      tokenNumber: 3,
      priority: true, // Emergency chest tightness walk-in
      status: 'IN_PROGRESS',
      type: 'WALK_IN',
      slotTime: '09:30 AM',
      bookingTime: new Date(now.getTime() - 80 * 60000).toISOString(),
      checkInTime: new Date(now.getTime() - 75 * 60000).toISOString(),
      calledTime: new Date(now.getTime() - 25 * 60000).toISOString(),
      inProgressTime: new Date(now.getTime() - 22 * 60000).toISOString(),
      completedTime: null,
      notes: 'Undergoing bedside echocardiogram.'
    },
    {
      id: 'apt-104',
      patientId: 'u-pat-1', // Default logged in test patient John Doe!
      patientName: 'Johnathan Doe',
      patientPhone: '9876543210',
      doctorId: 'doc-1',
      hospitalId: 'hosp-1',
      departmentId: 'dept-1',
      date: today,
      tokenNumber: 4,
      priority: false,
      status: 'CALLED', // Called right now!
      type: 'ONLINE',
      slotTime: '09:45 AM',
      bookingTime: new Date(now.getTime() - 60 * 60000).toISOString(),
      checkInTime: new Date(now.getTime() - 35 * 60000).toISOString(),
      calledTime: new Date(now.getTime() - 3 * 60000).toISOString(),
      inProgressTime: null,
      completedTime: null,
      notes: 'Awaiting entry to OPD Room 302.'
    },
    {
      id: 'apt-105',
      patientId: 'u-pat-4',
      patientName: 'Diana Prince',
      patientPhone: '9876543213',
      doctorId: 'doc-1',
      hospitalId: 'hosp-1',
      departmentId: 'dept-1',
      date: today,
      tokenNumber: 5,
      priority: false,
      status: 'CHECKED_IN',
      type: 'ONLINE',
      slotTime: '10:00 AM',
      bookingTime: new Date(now.getTime() - 50 * 60000).toISOString(),
      checkInTime: new Date(now.getTime() - 15 * 60000).toISOString(),
      calledTime: null,
      inProgressTime: null,
      completedTime: null
    },
    {
      id: 'apt-106',
      patientId: 'u-pat-5',
      patientName: 'Peter Parker',
      patientPhone: '9876543215',
      doctorId: 'doc-1',
      hospitalId: 'hosp-1',
      departmentId: 'dept-1',
      date: today,
      tokenNumber: 6,
      priority: false,
      status: 'CHECKED_IN',
      type: 'WALK_IN',
      slotTime: '10:15 AM',
      bookingTime: new Date(now.getTime() - 40 * 60000).toISOString(),
      checkInTime: new Date(now.getTime() - 10 * 60000).toISOString(),
      calledTime: null,
      inProgressTime: null,
      completedTime: null
    },
    {
      id: 'apt-107',
      patientId: 'u-pat-6',
      patientName: 'Wanda Maximoff',
      patientPhone: '9876543216',
      doctorId: 'doc-1',
      hospitalId: 'hosp-1',
      departmentId: 'dept-1',
      date: today,
      tokenNumber: 7,
      priority: false,
      status: 'WAITING', // Not yet arrived at front desk
      type: 'ONLINE',
      slotTime: '10:30 AM',
      bookingTime: new Date(now.getTime() - 30 * 60000).toISOString(),
      checkInTime: null,
      calledTime: null,
      inProgressTime: null,
      completedTime: null
    },
    {
      id: 'apt-108',
      patientId: 'u-pat-7',
      patientName: 'Steve Rogers',
      patientPhone: '9876543217',
      doctorId: 'doc-1',
      hospitalId: 'hosp-1',
      departmentId: 'dept-1',
      date: today,
      tokenNumber: 8,
      priority: false,
      status: 'WAITING',
      type: 'ONLINE',
      slotTime: '10:45 AM',
      bookingTime: new Date(now.getTime() - 20 * 60000).toISOString(),
      checkInTime: null,
      calledTime: null,
      inProgressTime: null,
      completedTime: null
    },
    {
      id: 'apt-109',
      patientId: 'u-pat-8',
      patientName: 'Natasha Romanoff',
      patientPhone: '9876543218',
      doctorId: 'doc-1',
      hospitalId: 'hosp-1',
      departmentId: 'dept-1',
      date: today,
      tokenNumber: 9,
      priority: false,
      status: 'SKIPPED',
      type: 'ONLINE',
      slotTime: '09:00 AM',
      bookingTime: new Date(now.getTime() - 110 * 60000).toISOString(),
      checkInTime: new Date(now.getTime() - 85 * 60000).toISOString(),
      calledTime: new Date(now.getTime() - 60 * 60000).toISOString(),
      inProgressTime: null,
      completedTime: null,
      notes: 'Patient stepped away for lab blood draw. Can be recalled.'
    }
  ];

  // Also seed appointments for Doctor 2 (Pediatrics) & Doctor 3 (General Medicine)
  appointments.push(
    {
      id: 'apt-201',
      patientId: 'u-pat-child-1',
      patientName: 'Leo Messi (Parent: Jorge)',
      patientPhone: '9876543251',
      doctorId: 'doc-2',
      hospitalId: 'hosp-1',
      departmentId: 'dept-2',
      date: today,
      tokenNumber: 1,
      priority: false,
      status: 'COMPLETED',
      type: 'ONLINE',
      slotTime: '09:30 AM',
      bookingTime: new Date(now.getTime() - 120 * 60000).toISOString(),
      checkInTime: new Date(now.getTime() - 90 * 60000).toISOString(),
      calledTime: new Date(now.getTime() - 85 * 60000).toISOString(),
      inProgressTime: new Date(now.getTime() - 80 * 60000).toISOString(),
      completedTime: new Date(now.getTime() - 65 * 60000).toISOString(),
      notes: 'Routine MMR immunization and growth curve check.'
    },
    {
      id: 'apt-202',
      patientId: 'u-pat-child-2',
      patientName: 'Maya Lin (Parent: Mei)',
      patientPhone: '9876543252',
      doctorId: 'doc-2',
      hospitalId: 'hosp-1',
      departmentId: 'dept-2',
      date: today,
      tokenNumber: 2,
      priority: false,
      status: 'IN_PROGRESS',
      type: 'ONLINE',
      slotTime: '10:00 AM',
      bookingTime: new Date(now.getTime() - 90 * 60000).toISOString(),
      checkInTime: new Date(now.getTime() - 40 * 60000).toISOString(),
      calledTime: new Date(now.getTime() - 18 * 60000).toISOString(),
      inProgressTime: new Date(now.getTime() - 15 * 60000).toISOString(),
      completedTime: null
    },
    {
      id: 'apt-203',
      patientId: 'u-pat-child-3',
      patientName: 'Liam Noah (Parent: Ava)',
      patientPhone: '9876543253',
      doctorId: 'doc-2',
      hospitalId: 'hosp-1',
      departmentId: 'dept-2',
      date: today,
      tokenNumber: 3,
      priority: false,
      status: 'CHECKED_IN',
      type: 'WALK_IN',
      slotTime: '10:15 AM',
      bookingTime: new Date(now.getTime() - 35 * 60000).toISOString(),
      checkInTime: new Date(now.getTime() - 10 * 60000).toISOString(),
      calledTime: null,
      inProgressTime: null,
      completedTime: null
    },
    {
      id: 'apt-301',
      patientId: 'u-pat-gen-1',
      patientName: 'Robert Vance',
      patientPhone: '9876543261',
      doctorId: 'doc-3',
      hospitalId: 'hosp-1',
      departmentId: 'dept-4',
      date: today,
      tokenNumber: 1,
      priority: false,
      status: 'IN_PROGRESS',
      type: 'ONLINE',
      slotTime: '08:30 AM',
      bookingTime: new Date(now.getTime() - 90 * 60000).toISOString(),
      checkInTime: new Date(now.getTime() - 50 * 60000).toISOString(),
      calledTime: new Date(now.getTime() - 12 * 60000).toISOString(),
      inProgressTime: new Date(now.getTime() - 10 * 60000).toISOString(),
      completedTime: null
    },
    {
      id: 'apt-302',
      patientId: 'u-pat-gen-2',
      patientName: 'Phyllis Lapin',
      patientPhone: '9876543262',
      doctorId: 'doc-3',
      hospitalId: 'hosp-1',
      departmentId: 'dept-4',
      date: today,
      tokenNumber: 2,
      priority: false,
      status: 'CHECKED_IN',
      type: 'WALK_IN',
      slotTime: '09:00 AM',
      bookingTime: new Date(now.getTime() - 30 * 60000).toISOString(),
      checkInTime: new Date(now.getTime() - 8 * 60000).toISOString(),
      calledTime: null,
      inProgressTime: null,
      completedTime: null
    }
  );

  // Queues per doctor per today's date
  const queues = [
    {
      doctorId: 'doc-1',
      date: today,
      currentToken: 4, // Currently called
      lastToken: 9,
      status: 'active', // 'active' | 'paused'
      pausedReason: null
    },
    {
      doctorId: 'doc-2',
      date: today,
      currentToken: 2,
      lastToken: 3,
      status: 'active',
      pausedReason: null
    },
    {
      doctorId: 'doc-3',
      date: today,
      currentToken: 1,
      lastToken: 2,
      status: 'active',
      pausedReason: null
    },
    {
      doctorId: 'doc-4',
      date: today,
      currentToken: 0,
      lastToken: 0,
      status: 'active',
      pausedReason: null
    }
  ];

  // Immutable QueueEvents log
  const queueEvents = [
    {
      id: 'qe-1',
      appointmentId: 'apt-101',
      doctorId: 'doc-1',
      eventType: 'CHECK_IN',
      previousStatus: 'WAITING',
      newStatus: 'CHECKED_IN',
      actorId: 'u-rec-1',
      timestamp: new Date(now.getTime() - 130 * 60000).toISOString()
    },
    {
      id: 'qe-2',
      appointmentId: 'apt-101',
      doctorId: 'doc-1',
      eventType: 'CALL_NEXT',
      previousStatus: 'CHECKED_IN',
      newStatus: 'CALLED',
      actorId: 'u-doc-1',
      timestamp: new Date(now.getTime() - 120 * 60000).toISOString()
    },
    {
      id: 'qe-3',
      appointmentId: 'apt-101',
      doctorId: 'doc-1',
      eventType: 'START_CONSULTATION',
      previousStatus: 'CALLED',
      newStatus: 'IN_PROGRESS',
      actorId: 'u-doc-1',
      timestamp: new Date(now.getTime() - 118 * 60000).toISOString()
    },
    {
      id: 'qe-4',
      appointmentId: 'apt-101',
      doctorId: 'doc-1',
      eventType: 'COMPLETE_CONSULTATION',
      previousStatus: 'IN_PROGRESS',
      newStatus: 'COMPLETED',
      actorId: 'u-doc-1',
      timestamp: new Date(now.getTime() - 105 * 60000).toISOString()
    },
    {
      id: 'qe-5',
      appointmentId: 'apt-104',
      doctorId: 'doc-1',
      eventType: 'CALL_NEXT',
      previousStatus: 'CHECKED_IN',
      newStatus: 'CALLED',
      actorId: 'u-doc-1',
      timestamp: new Date(now.getTime() - 3 * 60000).toISOString()
    }
  ];

  // Notifications
  const notifications = [
    {
      id: 'notif-1',
      userId: 'u-pat-1',
      appointmentId: 'apt-104',
      title: 'It is your turn! Proceed to Room 302',
      message: 'Dr. Robert Chen has called Token #4. Please proceed to OPD Room 302.',
      type: 'CALLED',
      isRead: false,
      createdAt: new Date(now.getTime() - 3 * 60000).toISOString()
    },
    {
      id: 'notif-2',
      userId: 'u-pat-1',
      appointmentId: 'apt-104',
      title: 'Approaching Turn Reminder',
      message: 'You have only 1 patient ahead in the queue. Please stay near OPD Room 302.',
      type: 'APPROACHING_TURN',
      isRead: true,
      createdAt: new Date(now.getTime() - 25 * 60000).toISOString()
    },
    {
      id: 'notif-3',
      userId: 'u-pat-1',
      appointmentId: 'apt-104',
      title: 'Token Booked Successfully',
      message: 'Your token #4 for Dr. Robert Chen (Cardiology) is confirmed.',
      type: 'BOOKED',
      isRead: true,
      createdAt: new Date(now.getTime() - 60 * 60000).toISOString()
    }
  ];

  // Feedbacks
  const feedbacks = [
    {
      id: 'fb-1',
      patientId: 'u-pat-2',
      patientName: 'Sarah Connor',
      doctorId: 'doc-1',
      appointmentId: 'apt-101',
      rating: 5,
      comment: 'Very smooth queue process! The estimated wait time on my phone was spot on.',
      createdAt: new Date(now.getTime() - 90 * 60000).toISOString()
    },
    {
      id: 'fb-2',
      patientId: 'u-pat-3',
      patientName: 'Bruce Wayne',
      doctorId: 'doc-1',
      appointmentId: 'apt-102',
      rating: 5,
      comment: 'Doctor took the time to answer all questions. Zero confusion in the lobby.',
      createdAt: new Date(now.getTime() - 70 * 60000).toISOString()
    }
  ];

  // System Settings
  const settings = {
    approachingTurnThreshold: 2, // Notify when <= 2 patients ahead
    defaultConsultMinutes: 12,
    enablePublicLiveDisplay: true,
    allowWalkInPriority: true,
    hospitalName: 'Metro General Hospital & Heart Institute'
  };

  // Audit Logs (admin mutation tracking per SECURITY.md §7)
  const auditLogs = [
    {
      id: 'aud-1',
      actorId: 'u-adm-1',
      actorRole: 'admin',
      action: 'UPDATE_DOCTOR_SCHEDULE',
      targetType: 'DoctorSchedule',
      targetId: 'sch-1',
      details: 'Updated Dr. Robert Chen OPD slot intervals to 15m',
      timestamp: new Date(now.getTime() - 360 * 60000).toISOString()
    }
  ];

  return {
    hospitals: INITIAL_HOSPITALS,
    departments: INITIAL_DEPARTMENTS,
    users: INITIAL_USERS,
    doctors: INITIAL_DOCTORS,
    schedules: INITIAL_SCHEDULES,
    appointments,
    queues,
    queueEvents,
    notifications,
    feedbacks,
    settings,
    auditLogs
  };
}

export function getStoredState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.appointments && parsed.doctors) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Could not read from localStorage, using fresh seed', err);
  }
  const fresh = createInitialSeedState();
  saveStoredState(fresh);
  return fresh;
}

export function saveStoredState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Could not persist to localStorage', err);
  }
}

export function resetStoredState() {
  const fresh = createInitialSeedState();
  saveStoredState(fresh);
  return fresh;
}
