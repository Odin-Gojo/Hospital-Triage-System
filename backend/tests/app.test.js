// backend/tests/app.test.js
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_for_automated_suite';
process.env.HOSPITAL_TZ = 'Asia/Kolkata';

import test, { describe, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { io as ioClient } from 'socket.io-client';
import { MongoMemoryServer } from 'mongodb-memory-server';

const { app, createServer } = await import('../app.js');
const { User } = await import('../models/User.js');
const { Hospital } = await import('../models/Hospital.js');
const { Department } = await import('../models/Department.js');
const { Doctor } = await import('../models/Doctor.js');
const { DoctorSchedule } = await import('../models/DoctorSchedule.js');
const { Appointment } = await import('../models/Appointment.js');
const { Queue } = await import('../models/Queue.js');
const { QueueEvent } = await import('../models/QueueEvent.js');
const { Consultation } = await import('../models/Consultation.js');
const { Notification } = await import('../models/Notification.js');
const { AuditLog } = await import('../models/AuditLog.js');
const { Feedback } = await import('../models/Feedback.js');
const { Settings } = await import('../models/Settings.js');
const { sweepNoShows, VALID_TRANSITIONS } = await import('../services/queueEngine.service.js');
const { todayInTZ, hourInTZ } = await import('../utils/date.js');

let mongoServer;
let httpServer;
let serverUrl;

// Fixture entities populated cleanly before tests
let hospital;
let deptCardio;
let doctorA;
let doctorB;
let adminUser;
let adminToken;
let receptionistUser;
let receptionistToken;
let doctorAUser;
let doctorAToken;
let doctorBUser;
let doctorBToken;
let doctorNullUser;
let doctorNullToken;
let patientA;
let patientAToken;
let patientB;
let patientBToken;

let ipSeq = 1;
function nextIp() {
  ipSeq++;
  return `10.0.${Math.floor(ipSeq / 250)}.${ipSeq % 250}`;
}

async function loginAs(email, password = 'Password123') {
  const res = await request(app)
    .post('/api/auth/login')
    .set('X-Forwarded-For', nextIp())
    .send({ email, password });
  assert.equal(res.status, 200, `Expected 200 login for ${email}, got ${res.status}`);
  return res.body.data.token;
}

async function seedFixtures() {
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
    AuditLog.deleteMany({}),
    Feedback.deleteMany({}),
    Settings.deleteMany({})
  ]);

  hospital = await Hospital.create({
    name: 'Test General Hospital',
    address: '123 Test Way',
    contact: '9876500000'
  });

  deptCardio = await Department.create({
    hospitalId: hospital._id,
    name: 'Cardiology',
    description: 'Heart care'
  });

  doctorA = await Doctor.create({
    departmentId: deptCardio._id,
    hospitalId: hospital._id,
    name: 'Dr. Alice Primary',
    email: 'alice.doc@hospital.local',
    phone: '9000000001',
    roomNumber: 'Room 101',
    avgConsultationTime: 15
  });

  doctorB = await Doctor.create({
    departmentId: deptCardio._id,
    hospitalId: hospital._id,
    name: 'Dr. Bob Secondary',
    email: 'bob.doc@hospital.local',
    phone: '9000000002',
    roomNumber: 'Room 102',
    avgConsultationTime: 15
  });

  const passwordHash = await User.hashPassword('Password123');

  adminUser = await User.create({
    name: 'Admin Tester',
    email: 'admin@test.local',
    phone: '9111111111',
    passwordHash,
    role: 'admin',
    status: 'active'
  });

  receptionistUser = await User.create({
    name: 'Reception Tester',
    email: 'reception@test.local',
    phone: '9222222222',
    passwordHash,
    role: 'receptionist',
    status: 'active'
  });

  doctorAUser = await User.create({
    name: 'Dr. Alice Primary',
    email: 'alice.doc@hospital.local',
    phone: '9000000001',
    passwordHash,
    role: 'doctor',
    linkedDoctorId: doctorA._id,
    status: 'active'
  });

  doctorBUser = await User.create({
    name: 'Dr. Bob Secondary',
    email: 'bob.doc@hospital.local',
    phone: '9000000002',
    passwordHash,
    role: 'doctor',
    linkedDoctorId: doctorB._id,
    status: 'active'
  });

  doctorNullUser = await User.create({
    name: 'Unlinked Doctor',
    email: 'unlinked.doc@hospital.local',
    phone: '9000000003',
    passwordHash,
    role: 'doctor',
    linkedDoctorId: null,
    status: 'active'
  });

  patientA = await User.create({
    name: 'Patient Alpha',
    email: 'alpha@test.local',
    phone: '9876543210',
    passwordHash,
    role: 'patient',
    status: 'active'
  });

  patientB = await User.create({
    name: 'Patient Beta',
    email: 'beta@test.local',
    phone: '9876543211',
    passwordHash,
    role: 'patient',
    status: 'active'
  });

  adminToken = await loginAs(adminUser.email);
  receptionistToken = await loginAs(receptionistUser.email);
  doctorAToken = await loginAs(doctorAUser.email);
  doctorBToken = await loginAs(doctorBUser.email);
  doctorNullToken = await loginAs(doctorNullUser.email);
  patientAToken = await loginAs(patientA.email);
  patientBToken = await loginAs(patientB.email);
}

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await Promise.all([
    Appointment.syncIndexes(),
    Feedback.syncIndexes(),
    Queue.syncIndexes(),
    User.syncIndexes()
  ]);

  httpServer = createServer(app);
  await new Promise((resolve) => {
    httpServer.listen(0, '127.0.0.1', () => {
      const addr = httpServer.address();
      serverUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

after(async () => {
  if (httpServer) {
    await new Promise((resolve) => httpServer.close(resolve));
  }
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('0. Health Check (F-02)', () => {
  test('GET /api/health returns 200 and connected status when MongoDB is up', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.db, 'connected');
  });
});

describe('1. Authentication, JWT Claims & Walk-in Policy (S-07, S-08)', () => {
  beforeEach(seedFixtures);

  test('register -> login -> /auth/me succeeds and JWT contains minimal claims with no email', async () => {
    const ip = nextIp();
    const reg = await request(app)
      .post('/api/auth/register')
      .set('X-Forwarded-For', ip)
      .send({
        name: 'New Patient',
        email: 'newpatient@example.com',
        phone: '9988776655',
        password: 'StrongPassword123'
      });

    assert.equal(reg.status, 201);
    assert.equal(reg.body.success, true);
    const token = reg.body.data.token;
    assert.ok(token);

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    assert.ok(decoded.userId);
    assert.equal(decoded.role, 'patient');
    assert.equal(decoded.email, undefined);
    assert.equal(decoded.id, undefined);

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(me.status, 200);
    assert.equal(me.body.data.email, 'newpatient@example.com');
  });

  test('rejects short password (< 8 chars), duplicate email (409), and self-assigned role (400)', async () => {
    const shortRes = await request(app)
      .post('/api/auth/register')
      .set('X-Forwarded-For', nextIp())
      .send({
        name: 'Short Pass',
        email: 'short@example.com',
        phone: '9999000011',
        password: 'short'
      });
    assert.equal(shortRes.status, 400);

    const dupRes = await request(app)
      .post('/api/auth/register')
      .set('X-Forwarded-For', nextIp())
      .send({
        name: 'Duplicate',
        email: patientA.email,
        phone: '9999000012',
        password: 'StrongPassword123'
      });
    assert.equal(dupRes.status, 409);

    const roleRes = await request(app)
      .post('/api/auth/register')
      .set('X-Forwarded-For', nextIp())
      .send({
        name: 'Hacker',
        email: 'hacker@example.com',
        phone: '9999000013',
        password: 'StrongPassword123',
        role: 'admin'
      });
    assert.equal(roleRes.status, 400);
    assert.equal(roleRes.body.error.code, 'UNKNOWN_FIELDS_REJECTED');
  });

  test('only admin creates staff accounts and deactivated user token gets 401 immediately', async () => {
    const patAttempt = await request(app)
      .post('/api/auth/staff')
      .set('Authorization', `Bearer ${patientAToken}`)
      .send({
        name: 'Fake Staff',
        email: 'fakestaff@test.local',
        phone: '9999111222',
        password: 'Password123',
        role: 'receptionist'
      });
    assert.equal(patAttempt.status, 403);

    const adminCreate = await request(app)
      .post('/api/auth/staff')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Real Staff',
        email: 'realstaff@test.local',
        phone: '9999111333',
        password: 'Password123',
        role: 'receptionist'
      });
    assert.equal(adminCreate.status, 201);

    await User.findByIdAndUpdate(patientA._id, { status: 'inactive' });
    const deactivatedRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${patientAToken}`);
    assert.equal(deactivatedRes.status, 401);
  });

  test('walk-in patient reuses normalized phone account and cannot log in via /auth/login', async () => {
    const today = todayInTZ();
    const w1 = await request(app)
      .post('/api/reception/walk-in')
      .set('Authorization', `Bearer ${receptionistToken}`)
      .send({
        name: 'Walk In One',
        phone: '+91 98765-99999',
        doctorId: doctorA._id.toString(),
        date: today
      });
    assert.equal(w1.status, 201);

    const walkInUsers = await User.find({ phone: '9876599999', isWalkIn: true });
    assert.equal(walkInUsers.length, 1);

    const walkInLogin = await request(app)
      .post('/api/auth/login')
      .set('X-Forwarded-For', nextIp())
      .send({ email: walkInUsers[0].email, password: 'WalkInSecure123' });
    assert.equal(walkInLogin.status, 401);

    // Same normalized phone for doctorB reuses the same walk-in user
    const w2 = await request(app)
      .post('/api/reception/walk-in')
      .set('Authorization', `Bearer ${receptionistToken}`)
      .send({
        name: 'Walk In One',
        phone: '9876599999',
        doctorId: doctorB._id.toString(),
        date: today
      });
    assert.equal(w2.status, 201);
    assert.equal(w2.body.data.patientId.toString(), walkInUsers[0]._id.toString());
  });

  test('auth rate limiter returns 429 after 10 attempts from same IP', async () => {
    const attackerIp = '203.0.113.77';
    let lastRes;
    for (let i = 0; i < 11; i++) {
      lastRes = await request(app)
        .post('/api/auth/login')
        .set('X-Forwarded-For', attackerIp)
        .send({ email: 'nobody@test.local', password: 'WrongPassword' });
    }
    assert.equal(lastRes.status, 429);
    assert.equal(lastRes.body.error.code, 'TOO_MANY_REQUESTS');
  });
});

describe('2. RBAC Matrix & Row-Level Ownership (S-02, S-03, S-10, S-11)', () => {
  beforeEach(seedFixtures);

  test('enforces role matrix across anonymous, patient, doctor, receptionist, admin', async () => {
    const today = todayInTZ();
    const docId = doctorA._id.toString();

    const checks = [
      ['get', '/api/admin/settings', null, 401],
      ['get', '/api/admin/settings', patientAToken, 403],
      ['get', '/api/admin/settings', doctorAToken, 403],
      ['get', '/api/admin/settings', receptionistToken, 403],
      ['get', '/api/admin/settings', adminToken, 200],

      ['get', '/api/admin/patients', null, 401],
      ['get', '/api/admin/patients', patientAToken, 403],
      ['get', '/api/admin/patients', doctorAToken, 403],
      ['get', '/api/admin/patients', receptionistToken, 403],
      ['get', '/api/admin/patients', adminToken, 200],

      ['get', `/api/admin/analytics/overview?date=${today}`, patientAToken, 403],
      ['get', `/api/admin/analytics/overview?date=${today}`, adminToken, 200],

      ['get', `/api/reception/queues?date=${today}`, null, 401],
      ['get', `/api/reception/queues?date=${today}`, patientAToken, 403],
      ['get', `/api/reception/queues?date=${today}`, doctorAToken, 403],
      ['get', `/api/reception/queues?date=${today}`, receptionistToken, 200],
      ['get', `/api/reception/queues?date=${today}`, adminToken, 200],

      ['get', `/api/queue/${docId}?date=${today}`, null, 401],
      ['get', `/api/queue/${docId}?date=${today}`, patientAToken, 403],
      ['get', `/api/queue/${docId}?date=${today}`, doctorAToken, 200],
      ['get', `/api/queue/${docId}?date=${today}`, receptionistToken, 200],
      ['get', `/api/queue/${docId}?date=${today}`, adminToken, 200]
    ];

    for (const [method, url, token, expectedStatus] of checks) {
      const req = request(app)[method](url);
      if (token) req.set('Authorization', `Bearer ${token}`);
      const res = await req;
      assert.equal(res.status, expectedStatus, `${method.toUpperCase()} ${url} expected ${expectedStatus}, got ${res.status}`);
    }

    // S-11: Admin patient read creates AuditLog and strips passwordHash
    const adminPatientsRes = await request(app)
      .get('/api/admin/patients')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(adminPatientsRes.body.data[0].passwordHash, undefined);
    const audit = await AuditLog.findOne({ action: 'VIEW_PATIENT_LIST' });
    assert.ok(audit, 'Admin patient read must create AuditLog entry');
  });

  test('doctor B and unlinked doctor cannot touch doctor A queue or schedule; patient A isolated from patient B', async () => {
    const today = todayInTZ();
    const docAId = doctorA._id.toString();

    const bookA = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${patientAToken}`)
      .send({ doctorId: docAId, date: today, slotTime: '10:00 AM' });
    assert.equal(bookA.status, 201);
    const aptId = bookA.body.data.id;

    // Patient B cannot read or cancel Patient A appointment
    const readByB = await request(app)
      .get(`/api/appointments/${aptId}`)
      .set('Authorization', `Bearer ${patientBToken}`);
    assert.equal(readByB.status, 403);

    const cancelByB = await request(app)
      .put(`/api/appointments/${aptId}/cancel`)
      .set('Authorization', `Bearer ${patientBToken}`);
    assert.equal(cancelByB.status, 403);

    // Doctor B cannot touch Doctor A queue or schedule
    const docBGet = await request(app)
      .get(`/api/queue/${docAId}`)
      .set('Authorization', `Bearer ${doctorBToken}`);
    assert.equal(docBGet.status, 403);

    const docBNext = await request(app)
      .post(`/api/queue/${docAId}/next`)
      .set('Authorization', `Bearer ${doctorBToken}`)
      .send({});
    assert.equal(docBNext.status, 403);

    const docBSched = await request(app)
      .put(`/api/doctors/${docAId}/schedule`)
      .set('Authorization', `Bearer ${doctorBToken}`)
      .send({ schedules: [{ dayOfWeek: 'Monday' }] });
    assert.equal(docBSched.status, 403);

    // Doctor with null linkedDoctorId gets 403
    const nullDocGet = await request(app)
      .get(`/api/queue/${docAId}`)
      .set('Authorization', `Bearer ${doctorNullToken}`);
    assert.equal(nullDocGet.status, 403);

    // Receptionist responses strip notes
    await Appointment.findByIdAndUpdate(aptId, { notes: 'Confidential doctor observation' });
    const recCheckIn = await request(app)
      .post('/api/reception/check-in')
      .set('Authorization', `Bearer ${receptionistToken}`)
      .send({ appointmentId: aptId });
    assert.equal(recCheckIn.status, 200);
    assert.equal(recCheckIn.body.data.notes, undefined);

    const recQueue = await request(app)
      .get(`/api/queue/${docAId}?date=${today}`)
      .set('Authorization', `Bearer ${receptionistToken}`);
    assert.equal(recQueue.status, 200);
    assert.equal(recQueue.body.data.appointments[0].notes, undefined);
  });

  test('patient cannot self-assign priority or book in past; searchPatients is ReDoS/regex-safe', async () => {
    const today = todayInTZ();
    const docAId = doctorA._id.toString();

    const prioRes = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${patientAToken}`)
      .send({ doctorId: docAId, date: today, slotTime: '10:00 AM', priority: true });
    assert.equal(prioRes.status, 400);
    assert.equal(prioRes.body.error.code, 'UNKNOWN_FIELDS_REJECTED');

    const pastRes = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${patientAToken}`)
      .send({ doctorId: docAId, date: '2020-01-01', slotTime: '10:00 AM' });
    assert.equal(pastRes.status, 400);
    assert.equal(pastRes.body.error.code, 'DATE_IN_PAST');

    const regexSearch = await request(app)
      .get('/api/reception/search-patients?q=.*')
      .set('Authorization', `Bearer ${receptionistToken}`);
    assert.equal(regexSearch.status, 200);
    assert.equal(regexSearch.body.data.length, 0);

    const invalidId = await request(app)
      .get('/api/doctors/not-an-objectid')
      .set('Authorization', `Bearer ${patientAToken}`);
    assert.equal(invalidId.status, 400);
    assert.equal(invalidId.body.error.code, 'INVALID_ID');
  });
});

describe('3. Full Queue Lifecycle, D4 Recall, D5 Single Active Patient, Pause & Feedback (S-05, S-06, B-05)', () => {
  beforeEach(seedFixtures);

  test('complete lifecycle, priority order, D4 recall, D5 guard, pause/resume, feedback rules', async () => {
    const today = todayInTZ();
    const docAId = doctorA._id.toString();
    assert.deepEqual(VALID_TRANSITIONS.SKIPPED, ['CHECKED_IN', 'CANCELLED', 'NO_SHOW']);

    // Patient A books regular token #1, Patient B books token #2 (marked priority by reception)
    const b1 = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${patientAToken}`)
      .send({ doctorId: docAId, date: today, slotTime: '09:00 AM' });
    assert.equal(b1.body.data.patientName, patientA.name);
    assert.equal(b1.body.data.tokenNumber, 1);

    const b2 = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${patientBToken}`)
      .send({ doctorId: docAId, date: today, slotTime: '09:15 AM' });
    assert.equal(b2.body.data.tokenNumber, 2);

    const apt1Id = b1.body.data.id;
    const apt2Id = b2.body.data.id;

    // Feedback on WAITING appointment -> 400
    const earlyFb = await request(app)
      .post(`/api/appointments/${apt1Id}/feedback`)
      .set('Authorization', `Bearer ${patientAToken}`)
      .send({ rating: 5, comment: 'Too early' });
    assert.equal(earlyFb.status, 400);

    // Check in both and promote apt2 to emergency priority
    await request(app)
      .post('/api/reception/check-in')
      .set('Authorization', `Bearer ${receptionistToken}`)
      .send({ appointmentId: apt1Id });
    await request(app)
      .post('/api/reception/check-in')
      .set('Authorization', `Bearer ${receptionistToken}`)
      .send({ appointmentId: apt2Id });
    await request(app)
      .put(`/api/reception/appointments/${apt2Id}/priority`)
      .set('Authorization', `Bearer ${receptionistToken}`)
      .send({ priority: true });

    // Pause blocks callNext, resume unblocks
    const pauseRes = await request(app)
      .post(`/api/queue/${docAId}/pause`)
      .set('Authorization', `Bearer ${doctorAToken}`)
      .send({ date: today });
    assert.equal(pauseRes.status, 200);

    const pausedCall = await request(app)
      .post(`/api/queue/${docAId}/next`)
      .set('Authorization', `Bearer ${doctorAToken}`)
      .send({ date: today });
    assert.equal(pausedCall.status, 400);
    assert.equal(pausedCall.body.error.code, 'QUEUE_PAUSED');

    await request(app)
      .post(`/api/queue/${docAId}/resume`)
      .set('Authorization', `Bearer ${doctorAToken}`)
      .send({ date: today });

    // Call Next picks priority token #2 first
    const call1 = await request(app)
      .post(`/api/queue/${docAId}/next`)
      .set('Authorization', `Bearer ${doctorAToken}`)
      .send({ date: today });
    assert.equal(call1.status, 200);
    assert.equal(call1.body.data.id, apt2Id);
    assert.equal(call1.body.data.status, 'CALLED');

    // D5: Calling next while CALLED exists fails with 409 ACTIVE_PATIENT_EXISTS
    const d5Block = await request(app)
      .post(`/api/queue/${docAId}/next`)
      .set('Authorization', `Bearer ${doctorAToken}`)
      .send({ date: today });
    assert.equal(d5Block.status, 409);
    assert.equal(d5Block.body.error.code, 'ACTIVE_PATIENT_EXISTS');

    // Skip apt2 -> SKIPPED, then Recall -> CHECKED_IN (D4)
    const skipRes = await request(app)
      .post(`/api/queue/${docAId}/skip`)
      .set('Authorization', `Bearer ${doctorAToken}`)
      .send({ appointmentId: apt2Id });
    assert.equal(skipRes.status, 200);
    assert.equal(skipRes.body.data.status, 'SKIPPED');

    const recallRes = await request(app)
      .post(`/api/queue/${docAId}/recall`)
      .set('Authorization', `Bearer ${doctorAToken}`)
      .send({ appointmentId: apt2Id });
    assert.equal(recallRes.status, 200);
    assert.equal(recallRes.body.data.status, 'CHECKED_IN');

    // Illegal transition: complete when CHECKED_IN -> 409
    const illegalComplete = await request(app)
      .post(`/api/queue/${docAId}/complete`)
      .set('Authorization', `Bearer ${doctorAToken}`)
      .send({ appointmentId: apt1Id, notes: 'Invalid' });
    assert.equal(illegalComplete.status, 409);
    assert.equal(illegalComplete.body.error.code, 'INVALID_TRANSITION');

    // Call Next -> apt2 again (priority) -> start -> complete
    await request(app)
      .post(`/api/queue/${docAId}/next`)
      .set('Authorization', `Bearer ${doctorAToken}`)
      .send({ date: today });

    const startRes = await request(app)
      .post(`/api/queue/${docAId}/start`)
      .set('Authorization', `Bearer ${doctorAToken}`)
      .send({ appointmentId: apt2Id });
    assert.equal(startRes.status, 200);
    assert.equal(startRes.body.data.status, 'IN_PROGRESS');

    const completeRes = await request(app)
      .post(`/api/queue/${docAId}/complete`)
      .set('Authorization', `Bearer ${doctorAToken}`)
      .send({ appointmentId: apt2Id, notes: 'Recovered well' });
    assert.equal(completeRes.status, 200);
    assert.equal(completeRes.body.data.status, 'COMPLETED');

    const consult = await Consultation.findOne({ appointmentId: apt2Id });
    assert.ok(consult, 'Consultation document must exist');

    // Feedback on completed appointment succeeds once, second returns 409
    const fb1 = await request(app)
      .post(`/api/appointments/${apt2Id}/feedback`)
      .set('Authorization', `Bearer ${patientBToken}`)
      .send({ rating: 5, comment: 'Great care!' });
    assert.equal(fb1.status, 201);

    const fb2 = await request(app)
      .post(`/api/appointments/${apt2Id}/feedback`)
      .set('Authorization', `Bearer ${patientBToken}`)
      .send({ rating: 4, comment: 'Duplicate' });
    assert.equal(fb2.status, 409);
  });
});

describe('4. Concurrency & Race Safety (S-04, S-05, S-06)', () => {
  beforeEach(seedFixtures);

  test('20 simultaneous bookings produce unique tokens 1..20 with zero failures', async () => {
    const today = todayInTZ();
    const docAId = doctorA._id.toString();
    const passwordHash = await User.hashPassword('Password123');

    const patientTokens = [];
    for (let i = 0; i < 20; i++) {
      const u = await User.create({
        name: `Race Patient ${i}`,
        email: `race${i}@test.local`,
        phone: `98000000${String(i).padStart(2, '0')}`,
        passwordHash,
        role: 'patient',
        status: 'active'
      });
      patientTokens.push(await loginAs(u.email));
    }

    const responses = await Promise.all(
      patientTokens.map((tok) =>
        request(app)
          .post('/api/appointments')
          .set('Authorization', `Bearer ${tok}`)
          .send({ doctorId: docAId, date: today, slotTime: '10:00 AM' })
      )
    );

    const statuses = responses.map((r) => r.status);
    assert.ok(statuses.every((s) => s === 201), `Expected all 201, got: ${JSON.stringify(statuses)}`);

    const tokens = responses.map((r) => r.body.data.tokenNumber).sort((a, b) => a - b);
    assert.deepEqual(tokens, Array.from({ length: 20 }, (_, idx) => idx + 1));
  });

  test('5 simultaneous bookings by same patient allow only 1; 10 parallel complete/callNext have single winner', async () => {
    const today = todayInTZ();
    const docAId = doctorA._id.toString();

    const samePatientReqs = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(app)
          .post('/api/appointments')
          .set('Authorization', `Bearer ${patientAToken}`)
          .send({ doctorId: docAId, date: today, slotTime: '10:00 AM' })
      )
    );

    const createdCount = samePatientReqs.filter((r) => r.status === 201).length;
    assert.equal(createdCount, 1, 'Exactly one booking should succeed for same patient');

    // Add 2 more patients and check all 3 in
    const aptAId = samePatientReqs.find((r) => r.status === 201).body.data.id;
    const bookB = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${patientBToken}`)
      .send({ doctorId: docAId, date: today, slotTime: '10:15 AM' });
    const aptBId = bookB.body.data.id;

    await request(app)
      .post('/api/reception/check-in')
      .set('Authorization', `Bearer ${receptionistToken}`)
      .send({ appointmentId: aptAId });
    await request(app)
      .post('/api/reception/check-in')
      .set('Authorization', `Bearer ${receptionistToken}`)
      .send({ appointmentId: aptBId });

    // 10 parallel callNext -> exactly 1 wins (200), rest 409
    const callNextRace = await Promise.all(
      Array.from({ length: 10 }, () =>
        request(app)
          .post(`/api/queue/${docAId}/next`)
          .set('Authorization', `Bearer ${doctorAToken}`)
          .send({ date: today })
      )
    );
    const callWinners = callNextRace.filter((r) => r.status === 200);
    assert.equal(callWinners.length, 1);

    const wonAptId = callWinners[0].body.data.id;
    await request(app)
      .post(`/api/queue/${docAId}/start`)
      .set('Authorization', `Bearer ${doctorAToken}`)
      .send({ appointmentId: wonAptId });

    // 10 parallel complete -> exactly 1 wins, exactly 1 Consultation row & 1 COMPLETED event
    const completeRace = await Promise.all(
      Array.from({ length: 10 }, () =>
        request(app)
          .post(`/api/queue/${docAId}/complete`)
          .set('Authorization', `Bearer ${doctorAToken}`)
          .send({ appointmentId: wonAptId, notes: 'Done' })
      )
    );
    assert.equal(completeRace.filter((r) => r.status === 200).length, 1);
    assert.equal(await Consultation.countDocuments({ appointmentId: wonAptId }), 1);
    assert.equal(await QueueEvent.countDocuments({ appointmentId: wonAptId, newStatus: 'COMPLETED' }), 1);
  });
});

describe('5. No-Show Sweeper, Time Zone, Analytics & Settings (B-01, B-02, B-04, S-09)', () => {
  beforeEach(seedFixtures);

  test('sweepNoShows marks expired CALLED tokens NO_SHOW without touching IN_PROGRESS', async () => {
    const today = todayInTZ();
    const expiredCall = await Appointment.create({
      patientId: patientA._id,
      patientName: patientA.name,
      patientPhone: patientA.phone,
      doctorId: doctorA._id,
      hospitalId: hospital._id,
      departmentId: deptCardio._id,
      date: today,
      tokenNumber: 1,
      status: 'CALLED',
      calledTime: new Date(Date.now() - 15 * 60000)
    });

    const activeConsult = await Appointment.create({
      patientId: patientB._id,
      patientName: patientB.name,
      patientPhone: patientB.phone,
      doctorId: doctorB._id,
      hospitalId: hospital._id,
      departmentId: deptCardio._id,
      date: today,
      tokenNumber: 1,
      status: 'IN_PROGRESS',
      calledTime: new Date(Date.now() - 25 * 60000),
      inProgressTime: new Date(Date.now() - 20 * 60000)
    });

    await sweepNoShows(10);

    const refreshedExpired = await Appointment.findById(expiredCall._id);
    const refreshedActive = await Appointment.findById(activeConsult._id);
    assert.equal(refreshedExpired.status, 'NO_SHOW');
    assert.equal(refreshedActive.status, 'IN_PROGRESS');

    const notif = await Notification.findOne({ appointmentId: expiredCall._id });
    assert.ok(notif);
  });

  test('time zone helpers and real analytics computations', async () => {
    assert.equal(todayInTZ(new Date('2026-11-28T19:00:00Z'), 'Asia/Kolkata'), '2026-11-29');
    assert.equal(hourInTZ(new Date('2026-11-29T04:30:00Z'), 'Asia/Kolkata'), 10);

    const today = todayInTZ();
    // Empty DB returns null wait/consult averages, NOT hardcoded 18/14
    const emptyOv = await request(app)
      .get(`/api/admin/analytics/overview?date=${today}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(emptyOv.status, 200);
    assert.equal(emptyOv.body.data.avgWaitTimeMinutes, null);
    assert.equal(emptyOv.body.data.avgConsultationMinutes, null);

    // Known fixture: wait = 10 min, consult = 20 min
    const base = new Date();
    const apt = await Appointment.create({
      patientId: patientA._id,
      patientName: patientA.name,
      patientPhone: patientA.phone,
      doctorId: doctorA._id,
      hospitalId: hospital._id,
      departmentId: deptCardio._id,
      date: today,
      tokenNumber: 1,
      status: 'COMPLETED',
      checkInTime: new Date(base.getTime() - 30 * 60000),
      calledTime: new Date(base.getTime() - 20 * 60000),
      inProgressTime: new Date(base.getTime() - 20 * 60000),
      completedTime: base
    });
    await Consultation.create({
      appointmentId: apt._id,
      doctorId: doctorA._id,
      patientId: patientA._id,
      startTime: new Date(base.getTime() - 20 * 60000),
      endTime: base,
      durationMinutes: 20
    });

    const computedOv = await request(app)
      .get(`/api/admin/analytics/overview?date=${today}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(computedOv.body.data.avgWaitTimeMinutes, 10);
    assert.equal(computedOv.body.data.avgConsultationMinutes, 20);

    const trendsRes = await request(app)
      .get('/api/admin/analytics/trends?days=7')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(trendsRes.status, 200);
    assert.equal(trendsRes.body.data.length, 7);
  });
});

describe('6. Socket.IO Authorization & Privacy (S-01, S-12)', () => {
  beforeEach(seedFixtures);

  test('isolates staff payloads, denies unauthorized rooms, and strips PII from public/patient channels', async () => {
    const today = todayInTZ();
    const docAId = doctorA._id.toString();

    const anonSock = ioClient(serverUrl, { transports: ['websocket'] });
    const patASock = ioClient(serverUrl, { auth: { token: patientAToken }, transports: ['websocket'] });
    const docBSock = ioClient(serverUrl, { auth: { token: doctorBToken }, transports: ['websocket'] });
    const recSock = ioClient(serverUrl, { auth: { token: receptionistToken }, transports: ['websocket'] });

    try {
      await Promise.all([
        new Promise((res) => anonSock.on('connect', res)),
        new Promise((res) => patASock.on('connect', res)),
        new Promise((res) => docBSock.on('connect', res)),
        new Promise((res) => recSock.on('connect', res))
      ]);

      const anonDenied = new Promise((res) => anonSock.once('JOIN_DENIED', res));
      const docBDenied = new Promise((res) => docBSock.once('JOIN_DENIED', res));

      let anonGotQueueUpdate = false;
      anonSock.on('QUEUE_UPDATED', () => {
        anonGotQueueUpdate = true;
      });

      const patQueuePayload = new Promise((res) => patASock.once('QUEUE_UPDATED', res));
      const patNotification = new Promise((res) => patASock.once('NOTIFICATION', res));
      const recStaffPayload = new Promise((res) => recSock.once('QUEUE_UPDATED', res));

      // Attempt unauthorized joins
      anonSock.emit('join_staff_queue', { doctorId: docAId, date: today });
      docBSock.emit('join_staff_queue', { doctorId: docAId, date: today });

      // Authorized joins
      patASock.emit('join_doctor_queue', { doctorId: docAId, date: today });
      recSock.emit('join_staff_queue', { doctorId: docAId, date: today });

      await Promise.all([anonDenied, docBDenied]);
      // Give room joins a tick to complete
      await new Promise((r) => setTimeout(r, 100));

      // Patient A books a token -> broadcasts QUEUE_UPDATED and NOTIFICATION
      const bookRes = await request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${patientAToken}`)
        .send({ doctorId: docAId, date: today, slotTime: '11:00 AM' });
      assert.equal(bookRes.status, 201);

      const [patPayload, notifPayload, staffPayload] = await Promise.all([
        patQueuePayload,
        patNotification,
        recStaffPayload
      ]);

      assert.equal(anonGotQueueUpdate, false, 'Anonymous socket must not receive staff QUEUE_UPDATED');
      assert.ok(notifPayload.title, 'Patient receives personal NOTIFICATION');

      // Patient room must contain zero patientName/patientPhone/notes/priority
      const patJson = JSON.stringify(patPayload);
      assert.equal(patJson.includes(patientA.name), false);
      assert.equal(patJson.includes(patientA.phone), false);
      assert.equal(patPayload.tokens[0].priority, undefined);

      // Receptionist receives appointments without notes
      assert.equal(staffPayload.appointments[0].notes, undefined);

      // Public /queue/:doctorId/status is also PII-free and priority-free
      const pubStatus = await request(app).get(`/api/queue/${docAId}/status?date=${today}`);
      assert.equal(pubStatus.status, 200);
      const pubJson = JSON.stringify(pubStatus.body);
      assert.equal(pubJson.includes(patientA.name), false);
      assert.equal(pubJson.includes(patientA.phone), false);
      assert.equal(pubStatus.body.data.tokens[0].priority, undefined);
    } finally {
      anonSock.disconnect();
      patASock.disconnect();
      docBSock.disconnect();
      recSock.disconnect();
    }
  });
});
