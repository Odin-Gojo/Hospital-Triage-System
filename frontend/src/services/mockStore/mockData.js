// frontend/src/services/mockStore/mockData.js

export const INITIAL_HOSPITALS = [
  {
    id: 'hosp-1',
    name: 'Aarogya Metro General Hospital',
    address: '100 Rajpath Road, New Delhi - 110001',
    contact: '+91 11 2345 6789',
    emergencyContact: '+91 11 1066 0000',
    status: 'active',
    rating: 4.8,
    image: 'https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'hosp-2',
    name: 'Sanjeevani Health & Research Centre',
    address: '45 MG Road, Bengaluru - 560001',
    contact: '+91 80 2345 7890',
    emergencyContact: '+91 80 1066 0011',
    status: 'active',
    rating: 4.9,
    image: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=600&q=80'
  }
];

export const INITIAL_DEPARTMENTS = [
  {
    id: 'dept-1',
    hospitalId: 'hosp-1',
    name: 'Cardiology',
    description: 'Advanced diagnosis, heart rhythm monitoring, and non-invasive cardiovascular interventions.',
    icon: 'HeartPulse',
    color: 'rose',
    status: 'active'
  },
  {
    id: 'dept-2',
    hospitalId: 'hosp-1',
    name: 'Pediatrics',
    description: 'Comprehensive preventive care, immunizations, and specialized adolescent medicine.',
    icon: 'Baby',
    color: 'cyan',
    status: 'active'
  },
  {
    id: 'dept-3',
    hospitalId: 'hosp-1',
    name: 'Orthopedics',
    description: 'Bone fractures, joint replacements, sports injuries, and musculoskeletal rehabilitation.',
    icon: 'Bone',
    color: 'amber',
    status: 'active'
  },
  {
    id: 'dept-4',
    hospitalId: 'hosp-1',
    name: 'General Medicine',
    description: 'Primary triage, systemic evaluations, seasonal infections, and chronic disease management.',
    icon: 'Stethoscope',
    color: 'teal',
    status: 'active'
  },
  {
    id: 'dept-5',
    hospitalId: 'hosp-2',
    name: 'Neurology',
    description: 'Specialized clinic for neuromuscular conditions, headaches, epilepsy, and neurological disorders.',
    icon: 'Brain',
    color: 'indigo',
    status: 'active'
  }
];

export const INITIAL_USERS = [
  {
    id: 'u-pat-1',
    name: 'Arjun Sharma',
    email: 'john@example.com',
    phone: '9876543210',
    role: 'patient',
    status: 'active',
    age: 38,
    gender: 'Male',
    createdAt: '2026-09-15T09:00:00.000Z'
  },
  {
    id: 'u-pat-2',
    name: 'Priya Nair',
    email: 'sarah@example.com',
    phone: '9876543211',
    role: 'patient',
    status: 'active',
    age: 29,
    gender: 'Female',
    createdAt: '2026-09-18T11:20:00.000Z'
  },
  {
    id: 'u-pat-3',
    name: 'Vikram Mehta',
    email: 'bruce@example.com',
    phone: '9876543212',
    role: 'patient',
    status: 'active',
    age: 44,
    gender: 'Male',
    createdAt: '2026-09-20T14:10:00.000Z'
  },
  {
    id: 'u-doc-1',
    name: 'Dr. Rajesh Kumar',
    email: 'dr.chen@hospital.org',
    phone: '9876543220',
    role: 'doctor',
    linkedDoctorId: 'doc-1',
    status: 'active',
    createdAt: '2026-08-01T10:00:00.000Z'
  },
  {
    id: 'u-doc-2',
    name: 'Dr. Priya Patel',
    email: 'dr.patel@hospital.org',
    phone: '9876543221',
    role: 'doctor',
    linkedDoctorId: 'doc-2',
    status: 'active',
    createdAt: '2026-08-01T10:00:00.000Z'
  },
  {
    id: 'u-doc-3',
    name: 'Dr. Suresh Iyer',
    email: 'dr.vance@hospital.org',
    phone: '9876543222',
    role: 'doctor',
    linkedDoctorId: 'doc-3',
    status: 'active',
    createdAt: '2026-08-01T10:00:00.000Z'
  },
  {
    id: 'u-rec-1',
    name: 'Sunita Verma',
    email: 'reception@hospital.org',
    phone: '9876543230',
    role: 'receptionist',
    status: 'active',
    createdAt: '2026-08-10T08:00:00.000Z'
  },
  {
    id: 'u-adm-1',
    name: 'Hospital Administrator',
    email: 'admin@hospital.org',
    phone: '9876543240',
    role: 'admin',
    status: 'active',
    createdAt: '2026-07-01T08:00:00.000Z'
  }
];

export const INITIAL_DOCTORS = [
  {
    id: 'doc-1',
    userId: 'u-doc-1',
    name: 'Dr. Rajesh Kumar',
    hospitalId: 'hosp-1',
    departmentId: 'dept-1',
    qualification: 'MD, DM (Cardiology) - Senior Consultant Cardiologist',
    experience: '14 years',
    consultationFee: 700,
    roomNumber: 'OPD 302 (3rd Floor)',
    avgConsultMinutes: 12,
    status: 'active',
    rating: 4.9,
    reviewsCount: 142,
    avatar: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=400&q=80',
    bio: 'Specialist in preventative cardiology, coronary health assessment, and clinical cardiac monitoring.'
  },
  {
    id: 'doc-2',
    userId: 'u-doc-2',
    name: 'Dr. Priya Patel',
    hospitalId: 'hosp-1',
    departmentId: 'dept-2',
    qualification: 'MD (Pediatrics), DCH, Pediatric Fellowship - AIIMS',
    experience: '9 years',
    consultationFee: 500,
    roomNumber: 'OPD 105 (1st Floor)',
    avgConsultMinutes: 10,
    status: 'active',
    rating: 4.95,
    reviewsCount: 198,
    avatar: 'https://images.unsplash.com/photo-1594824813512-25916f1947e4?auto=format&fit=crop&w=400&q=80',
    bio: 'Dedicated pediatrician focused on neonatal care, routine developmental milestones, and child wellness.'
  },
  {
    id: 'doc-3',
    userId: 'u-doc-3',
    name: 'Dr. Suresh Iyer',
    hospitalId: 'hosp-1',
    departmentId: 'dept-4',
    qualification: 'MBBS, MD (Internal Medicine) - JIPMER',
    experience: '18 years',
    consultationFee: 400,
    roomNumber: 'OPD 204 (2nd Floor)',
    avgConsultMinutes: 8,
    status: 'active',
    rating: 4.82,
    reviewsCount: 220,
    avatar: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&w=400&q=80',
    bio: 'Experienced physician handling adult acute complaints, hypertension management, and wellness checkups.'
  },
  {
    id: 'doc-4',
    userId: null,
    name: 'Dr. Ananya Krishnamurthy',
    hospitalId: 'hosp-1',
    departmentId: 'dept-3',
    qualification: 'MS (Ortho), Fellowship Arthroscopic Surgery - CMC Vellore',
    experience: '11 years',
    consultationFee: 800,
    roomNumber: 'OPD 210 (2nd Floor)',
    avgConsultMinutes: 15,
    status: 'active',
    rating: 4.78,
    reviewsCount: 88,
    avatar: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=400&q=80',
    bio: 'Expert in joint preservation, orthopedic trauma, ligament repair, and chronic spine ergonomics.'
  }
];

export const INITIAL_SCHEDULES = [
  {
    id: 'sch-1',
    doctorId: 'doc-1',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    timeSlots: ['09:00 AM - 01:00 PM', '02:00 PM - 05:00 PM'],
    slotIntervalMinutes: 15,
    maxTokensPerDay: 40
  },
  {
    id: 'sch-2',
    doctorId: 'doc-2',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    timeSlots: ['09:30 AM - 01:30 PM', '03:00 PM - 06:00 PM'],
    slotIntervalMinutes: 15,
    maxTokensPerDay: 45
  },
  {
    id: 'sch-3',
    doctorId: 'doc-3',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    timeSlots: ['08:30 AM - 12:30 PM', '02:00 PM - 06:00 PM'],
    slotIntervalMinutes: 10,
    maxTokensPerDay: 60
  },
  {
    id: 'sch-4',
    doctorId: 'doc-4',
    days: ['Tuesday', 'Thursday', 'Saturday'],
    timeSlots: ['10:00 AM - 02:00 PM'],
    slotIntervalMinutes: 20,
    maxTokensPerDay: 25
  }
];
