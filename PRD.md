# Product Requirements Document
## Smart Hospital Patient Flow & Queue Management System

**Version:** 2.0 (Full-Stack Build)
**Status:** Active Development — Frontend prototype complete, Backend in progress
**Owner:** [Your name]
**Last updated:** October 7, 2026

> **Changelog from v1.0:** v1.0 scoped Phase 1 (frontend-only) as the near-term deliverable and treated the backend as a future phase. The Phase 1 frontend has since been built (see FRONTEND_BUILD_BRIEF.md). This revision keeps everything from v1.0 — no frontend requirement is being rewritten — and promotes the backend from "future phase" to a fully specified, currently-in-progress part of the same product. Sections that were backend-related tables in v1.0 (§9, §10) are expanded; new sections (§17–§19) cover backend functional requirements, non-functional requirements, and the migration contract that connects the two.

---

## 1. Summary

A role-based web application that removes the guesswork from hospital waiting rooms. Patients book a digital token online or get one as a walk-in, track their position in a live queue, and get notified as their turn approaches. Doctors run their consultations from a queue dashboard. Receptionists handle walk-ins and check-ins. Admins manage hospital data and see operational analytics.

This PRD originally merged two source documents into one plan — a frontend-first academic synopsis and a full-stack MERN blueprint — and sequenced them as two phases. **Phase 1 (frontend prototype, mock data) is built.** This document now specifies **Phase 2: the real backend** — Express API, MongoDB persistence, JWT auth, Socket.IO real-time, and the server-side enforcement of every rule the frontend already assumes — with the explicit goal that the existing frontend becomes correct simply by pointing its service layer at real endpoints, not by being rewritten.

---

## 2. Problem Statement

- Patients wait without knowing their position or realistic wait time.
- Patients step away and miss their turn.
- Walk-ins are handled manually, creating friction and errors.
- Doctors and staff have no shared, real-time view of the queue.
- Admins lack visibility into wait times, no-shows, and peak load.

## 3. Goals

- Give every patient a single source of truth: *your token, your position, your estimated wait.*
- Let doctors run their queue with three buttons: Call Next, Skip, Complete.
- Let receptionists register and check in walk-ins in under 30 seconds.
- Give admins a dashboard that answers "where is the bottleneck today?"
- Ship a working, demoable prototype quickly; make the backend swap-in painless. **(Done — frontend prototype complete.)**
- **Replace every mock service call with a real one** without touching a single React component's logic, proving the Phase 1 service-layer abstraction was worth building.
- **Make every access rule the frontend already assumes actually true**, server-side — a patient editing `localStorage` to claim `role: admin` must be rejected by the API regardless of what the UI shows them.
- **Make "two staff call the same patient at once" structurally impossible**, not just unlikely.
- Keep the whole backend inside free hosting/DB tiers (Render + MongoDB Atlas M0) — no paid infrastructure required to run the full system.

### Non-Goals (explicitly out of scope for now)

- Clinical/medical decision-making or triage severity scoring (this is a *flow* system, not a diagnostic one).
- Full hospital ERP, pharmacy, billing, ambulance, or EHR functionality.
- Payments and video consultations.
- Production-grade healthcare compliance (HIPAA/DPDP-equivalent hardening) — the system will be built and presented as a **prototype**, not a deployable clinical product.

---

## 4. Users & Roles

| Role | Who they are | What they need most |
|---|---|---|
| **Patient** | Person seeking consultation | Know their token, position, wait time, and when to head to the room |
| **Doctor** | Consulting physician | A queue they can drive with minimal clicks, with patient context on hand |
| **Receptionist** | Front-desk staff | Fast walk-in registration, token generation, check-in |
| **Admin** | Hospital operations/manager | Configuration control + analytics across doctors/departments |

### 4.1 Role → Feature Matrix

| Role | Features |
|---|---|
| **Patient** | Register/Login, Find Doctor, Book Token, View QR Token, Track Live Queue, View Notifications, View History, Give Feedback |
| **Doctor** | Login, View Queue, Call Next, Skip Patient, Start/Complete Consultation, View Schedule, View History |
| **Receptionist** | Login, Register Walk-in Patient, Generate Token, Check-in Patient, Monitor Queue |
| **Admin** | Login, View Dashboard, Manage Demo/Master Data, View Doctors/Departments/Patients, View Analytics |

---

## 5. Primary User Flows

**Patient (online booking):**
Register/Login → Find Doctor (search by department/hospital) → Select Date/Slot → Book Token → Token Confirmation (+QR) → Live Queue tracking → Notification as turn approaches → Consultation → moves to History

**Patient (walk-in, via receptionist):**
Receptionist → Register/Find Patient → Select Department/Doctor → Generate Token → Check-in → patient joins the **same live queue** as online bookings

**Doctor:**
Login → Dashboard → Today's Queue → Call Next → (patient status → IN_PROGRESS) → Complete or Skip → next patient

**Receptionist:**
Login → Reception Dashboard → Walk-in Registration → Token Generation → Check-in → Queue Monitor

**Admin:**
Login → Dashboard → Manage Hospitals/Departments/Doctors/Patients → Analytics

---

## 6. Core Concepts

### 6.1 Appointment / Token Status Lifecycle

```
WAITING → CHECKED_IN → CALLED → IN_PROGRESS → COMPLETED
                 ↘ SKIPPED ↗
        ↘ CANCELLED      ↘ NO_SHOW
```

| Status | Meaning |
|---|---|
| `WAITING` | Token booked, not yet checked in (online bookings before arrival) |
| `CHECKED_IN` | Patient has arrived / confirmed presence, eligible to be called |
| `CALLED` | Doctor has called this token; patient should proceed to room |
| `IN_PROGRESS` | Consultation started |
| `COMPLETED` | Consultation finished |
| `SKIPPED` | Doctor skipped; token can be recalled later in the queue |
| `CANCELLED` | Patient or staff cancelled before being served |
| `NO_SHOW` | Called and not present after a grace period |

### 6.2 Queue Engine (the heart of the system)

- One active queue per **doctor + date**.
- Tokens are ordered by check-in sequence by default; a limited **priority** flag is available to authorized staff (receptionist/admin) — this is a demo convenience, **not a clinical triage engine**.
- Every transition (call next, skip, complete, cancel, no-show, recall) is written as an immutable **QueueEvent** for audit/debugging and for driving analytics.
- State transitions must be atomic — two staff cannot call the same patient twice (this matters even in the mock/local-state phase, so the state-management pattern should be designed correctly from day one).
- Doctor "unavailable" pauses the queue instead of destroying its state; resuming picks up where it left off.

### 6.3 Wait Time Estimation

- **MVP formula:** `patients ahead × average consultation time for that doctor`.
- Always shown as a **range** (e.g. "32–41 minutes"), never a false-precision single number.
- **Future (Phase 2+):** feed doctor, department, day-of-week, time-of-day, historical consultation duration, and no-show rate into a regression model (linear regression baseline, random forest as a stronger comparison) once enough real/demo data exists. This is explicitly an *extension*, not a dependency for the core product.

### 6.4 QR Token & Live Display

- Each token gets a QR code encoding a safe reference (token ID/appointment ID only — never patient PII).
- Reception can scan a token to check in a patient instantly instead of searching.
- A **public live display** (e.g., a screen in the waiting room) shows: department, doctor, currently-serving token, and waiting count — with **no patient-identifying information**.

### 6.5 Notifications

- **Approaching turn:** fires when patients-ahead drops below a configurable threshold (e.g. ≤3).
- **Called:** high-priority notification the moment the doctor calls the token.
- **Completed:** confirms consultation end and pushes the record into history.
- In-app/browser notifications for MVP; email is optional/future.

---

## 7. Screens / Page Map

| Area | Pages |
|---|---|
| **Public** | Home, About, Services, Find Doctor, Login, Register, Contact, Live Display (public queue board) |
| **Patient** | Dashboard, Find Doctor, Doctor Profile, Book Token, Token Confirmation, Live Queue, QR Token, Notifications, History, Profile |
| **Doctor** | Dashboard, Today's Queue, Patient/Appointment Detail, Consultation, Schedule, History |
| **Receptionist** | Dashboard, Patient Registration, Walk-in Token, Check-in, Queue Monitor |
| **Admin** | Dashboard, Hospitals, Departments, Doctors, Patients, Appointments, Queues, Analytics, Settings |

---

## 8. Data Model (target shape — implemented as mock objects in Phase 1, real collections in Phase 2)

| Entity | Key Fields |
|---|---|
| **User** | name, email, phone, passwordHash, role, createdAt, status |
| **Hospital** | name, address, contact, status |
| **Department** | hospitalId, name, description, status |
| **Doctor** | userId, departmentId, qualification, experience, consultationFee, status |
| **DoctorSchedule** | doctorId, dayOfWeek, startTime, endTime, slot/queue rules |
| **Appointment** | patientId, doctorId, hospitalId, departmentId, date, tokenNumber, priority, status, bookingTime, checkInTime, completedTime |
| **Queue** | doctorId, date, currentToken, lastToken, status, counters |
| **QueueEvent** | appointmentId, doctorId, eventType, previousStatus, newStatus, timestamp, actorId |
| **Consultation** | appointmentId, doctorId, startTime, endTime, notes |
| **Notification** | userId, appointmentId, message, type, isRead, createdAt |
| **Feedback** | patientId, doctorId, appointmentId, rating, comment, createdAt |

---

## 9. Technology

### Frontend (built)

| Layer | Choice | Why |
|---|---|---|
| Framework | React + Vite | Fast dev loop, component reuse across 4 role dashboards |
| Routing | React Router | Public + role-based route trees |
| Styling | Tailwind CSS | Fast, consistent, responsive by default |
| State | React Context + local component state | Already shaped to receive real async data with no structural change |
| Data (today) | Mock store behind an async `services/api/*` layer, shaped exactly like the real REST contract in §10 | This is *the* seam — see §19 |
| Charts | Recharts | Admin analytics |
| Icons | lucide-react | Consistent icon set |

### Backend (in progress — this document's new scope)

| Layer | Choice | Why |
|---|---|---|
| Runtime/Framework | Node.js + Express | Matches the MERN blueprint; huge ecosystem, easy free hosting fit |
| Database | MongoDB + Mongoose | Document model fits the Appointment/QueueEvent shape naturally; free M0 tier on Atlas |
| Auth | JWT + bcrypt | Stateless sessions, industry-standard password hashing |
| Real-time | Socket.IO | Replaces the frontend's simulated pub-sub 1:1 (same event names/payloads) |
| Validation | A schema validation library (e.g. `zod` or `joi`) at the route boundary | Server-side validation is a security boundary; client-side validation (already built) is only UX |
| Security middleware | `helmet`, `express-rate-limit`, CORS allow-list | Covered fully in SECURITY.md |
| QR | A standard QR generation/scanning library (e.g. `qrcode`) | Free, open-source, no external API |
| ML (optional, later) | Python + scikit-learn, trained on accumulated QueueEvent history | Explicitly an extension, not a dependency of the core backend |
| Deployment | Vercel/Netlify (frontend, already deployable), Render (backend), MongoDB Atlas M0 | All free-tier; see ARCHITECTURE.md §9 for the cost breakdown |

**The rule that makes this a swap, not a rewrite:** every frontend service function (`getQueue()`, `bookToken()`, `callNext()`, etc.) was already written as an async call shaped like a future API request. Building the backend now means implementing the API in §10 so that those same function signatures resolve to real HTTP/Socket.IO calls — no component, page, or context should need to change shape to accommodate the real backend. §19 makes this contract explicit.

---

## 10. API Structure (Phase 2 target — informs Phase 1 mock service signatures)

| Module | Endpoints |
|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout` |
| Hospitals/Departments | `GET/POST/PUT /api/hospitals`, `GET/POST/PUT /api/departments` |
| Doctors | `GET /api/doctors`, `GET /api/doctors/:id`, `POST/PUT/DELETE /api/doctors/:id` |
| Schedules | `GET/POST/PUT /api/doctors/:id/schedule` |
| Appointments | `POST /api/appointments`, `GET /api/appointments/my`, `GET /api/appointments/:id`, `PUT /api/appointments/:id/cancel` |
| Queue | `GET /api/queue/:doctorId`, `GET /api/queue/:doctorId/status`, `POST /api/queue/:doctorId/next`, `POST /api/queue/:doctorId/skip` |
| Reception | `POST /api/reception/walk-in`, `POST /api/reception/check-in`, `GET /api/reception/queues` |
| Notifications | `GET /api/notifications`, `PUT /api/notifications/:id/read` |
| Analytics | `GET /api/admin/analytics/{overview,queues,doctors,departments}` |

---

## 11. Analytics (Admin Dashboard)

- Total tokens/appointments today
- Average wait time & average consultation duration
- No-show and cancellation rate
- Peak hours, busiest departments
- Doctor utilization / queue load
- Queue throughput (completions per hour)
- Historical trend charts

---

## 12. Security & Privacy Principles

- Passwords hashed (bcrypt), auth via JWT, all endpoints role-checked (Phase 2).
- Patient data visible only to that patient, their doctor, and staff with a legitimate reason to see it — never on the public live display or inside the QR payload.
- All request input validated server-side (Phase 2); client-side validation in Phase 1 is UX, not a security boundary.
- Environment variables for all secrets (Phase 2).
- The project is positioned throughout as a **prototype**, not a deployable clinical/production system — real deployment would require a proper compliance review.

---

## 13. Roadmap

| Phase | Deliverable | Status |
|---|---|---|
| **1. Frontend Prototype** | React app, routing, 4 role dashboards, mock data, simulated queue engine, all screens in §7 | ✅ Done |
| **2. Backend Foundation** | Express + MongoDB, auth, role-based access | 🔨 In progress |
| **3. Hospital/Doctor Management** | Real hospital/department/doctor/schedule CRUD (admin) | Planned |
| **4. Booking & Check-in** | Online booking + walk-in registration + check-in against the real queue engine | Planned |
| **5. Real-Time Queue** | Socket.IO live updates, doctor call-next/skip/complete wired to real state transitions | Planned |
| **6. Notifications, QR, History** | Real notification delivery, QR generation/scanning, appointment history | Planned |
| **7. Analytics & Audit** | Admin analytics dashboards backed by real QueueEvent data | Planned |
| **8. Service-layer cutover** | Replace mock `services/api/*` bodies with real HTTP/Socket.IO calls, one module at a time (see §19) | Planned |
| **9. Hardening & Deployment** | Security review (per SECURITY.md), testing pass (per TICKETS.md Epic P), deploy to free tiers | Planned |
| **10. (Optional) ML Wait-Time Prediction** | Only after core system is stable and enough historical data exists | Stretch |

---

## 14. Success Criteria

- A patient can go from "book token" to "see live position and estimated wait" with zero page reloads (Phase 1: simulated; Phase 2: real-time).
- A doctor can process a full queue using only Call Next / Skip / Complete.
- A receptionist can register and check in a walk-in in under 30 seconds.
- Admin dashboard surfaces at least: wait time, no-show rate, and peak hours, backed by real interaction data (not hardcoded numbers) by end of Phase 1.

## 15. Open Questions

- Single app with role-switch login vs. fully separate dashboards per role — needs a decision before scaffolding routes.
- How much of "priority" queueing should be exposed in the UI, given it's explicitly *not* a clinical triage feature?
- Multi-hospital support in Phase 1, or single-hospital demo data to start simpler?
- Is SMS/email notification in scope at all, or strictly in-app for the foreseeable future?

---

## 16. Explicitly In Scope vs. Out of Scope

| In Scope | Out of Scope |
|---|---|
| Digital tokens (online + walk-in) | Full hospital ERP |
| Doctor/reception/admin dashboards | Pharmacy management |
| Live queue tracking (simulated → real-time) | Ambulance management |
| Notifications, QR token | Payment gateway |
| Wait-time estimation | Video consultation |
| Analytics & queue history | Full EHR / medical-records platform |
| Optional ML wait-time prediction | Clinical diagnosis or triage decision-making |

---

## 17. Backend Functional Requirements

Numbered for traceability into TICKETS.md and SRS.md. Each maps to an API module in §10.

| ID | Requirement |
|---|---|
| FR-B1 | System shall allow a patient to register and log in; passwords stored only as bcrypt hashes. |
| FR-B2 | System shall issue a JWT on login containing only `userId`, `role`, `iat`, `exp`. |
| FR-B3 | System shall reject any request with a missing, invalid, or expired JWT on a protected route. |
| FR-B4 | System shall prevent any role from accessing another role's restricted endpoints, enforced server-side regardless of client-sent role claims. |
| FR-B5 | System shall allow only `admin` accounts to create `doctor`/`receptionist`/`admin` accounts. |
| FR-B6 | System shall generate a unique, sequential token number per doctor per date on booking or walk-in registration. |
| FR-B7 | System shall prevent a patient from holding two active (non-terminal-status) tokens for the same doctor on the same date. |
| FR-B8 | System shall transition appointment status only along the paths defined in §6.1; any other transition shall be rejected with a clear error. |
| FR-B9 | System shall process "Call Next" as an atomic, conditional operation such that two concurrent requests cannot both succeed against the same appointment. |
| FR-B10 | System shall record a `QueueEvent` for every status transition, including actor, previous status, new status, and timestamp. |
| FR-B11 | System shall broadcast a `QUEUE_UPDATED` event via Socket.IO to all clients subscribed to a doctor's queue room whenever that queue's state changes. |
| FR-B12 | System shall send a `NOTIFICATION` event to a patient's personal room when their patients-ahead count drops below the configured threshold, and when they are called. |
| FR-B13 | System shall compute estimated wait as a range (min/max), never a single precise value, per the formula in §6.3. |
| FR-B14 | System shall encode only a non-guessable appointment reference in the QR payload — never patient name, phone, or any PII. |
| FR-B15 | System shall exclude all patient-identifying fields from any public (unauthenticated) endpoint, including the Live Display feed. |
| FR-B16 | System shall scope every patient-facing query to `patientId == requester.id` and every doctor-facing queue query to `doctorId == requester.linkedDoctorId`, enforced in the service layer, not the client. |
| FR-B17 | System shall log every admin mutation to master data (hospital/department/doctor) with actor and timestamp. |
| FR-B18 | System shall validate every request body against a schema before it reaches business logic, rejecting unknown or malformed fields. |
| FR-B19 | System shall expose analytics aggregates (wait time, no-show rate, peak hours, utilization) computed from persisted `QueueEvent`/`Appointment` data, not hardcoded values. |
| FR-B20 | System shall support a doctor-paused queue state that preserves all existing appointment state rather than clearing it. |

---

## 18. Non-Functional Requirements

| Category | Requirement |
|---|---|
| **Performance** | A queue-state-changing request (Call Next, Check-in, etc.) shall complete and broadcast its update within ~1 second under normal (demo/student-project) load. |
| **Real-time latency** | Socket.IO updates shall reach subscribed clients within ~1-2 seconds of the originating action, with no manual refresh required. |
| **Availability** | No formal SLA — free-tier hosting (Render) is expected to sleep when idle; a cold-start delay of up to ~60 seconds on the first request after idle is acceptable and should be communicated during demos, not treated as a defect. |
| **Scalability** | Must comfortably handle demo-scale concurrency (a handful of simultaneous doctors/queues, tens of concurrent patient connections) — horizontal scaling/Redis-backed Socket.IO adapters are explicitly **not required** at this scope. |
| **Data integrity** | No two actors shall ever successfully complete conflicting transitions on the same appointment (see FR-B9). |
| **Security** | Full detail in SECURITY.md; this PRD requires server-side enforcement of auth, RBAC, and row-level scoping as non-negotiable, not aspirational. |
| **Maintainability** | Controllers contain no business logic; business logic lives in `services/`, matching ARCHITECTURE.md §5.1, so it is independently testable. |
| **Portability/Cost** | Entire backend must run on free tiers (Render + Atlas M0) with no paid dependency required to demo or evaluate the project. |
| **Auditability** | Every queue transition and every admin master-data mutation must be reconstructable after the fact from persisted logs (QueueEvent / AuditLog). |
| **Compatibility** | Every endpoint's request/response shape must match what the already-built frontend's service layer expects (§10) — this is a hard constraint, not a preference, since the frontend is not being rewritten. |

---

## 19. Frontend↔Backend Migration Contract

This section exists to protect the investment already made in the Phase 1 frontend. It is the explicit promise the backend must keep.

1. **No component, page, or Context changes shape.** `AuthContext`, `QueueContext`, and `NotificationContext` already expect the data shapes defined in §8. The backend's API responses must match those shapes exactly, or the service layer (not the components) absorbs the difference.
2. **Service function signatures are frozen.** `services/api/*.js` exports (`getQueue(doctorId, date)`, `bookToken(...)`, `callNext(doctorId)`, etc.) keep their names, parameters, and return shapes. Only their internal implementation changes — from reading `mockStore` to calling `axios`/`fetch` against real endpoints in §10.
3. **Realtime event names are frozen.** `QUEUE_UPDATED` and `NOTIFICATION` are already used by the frontend's simulated pub-sub (`services/realtime.js`). The real Socket.IO server must emit the same event names with the same payload shapes so `QueueContext`'s subscription logic requires no changes.
4. **Status values, role names, and entity field names are frozen** to those already defined across PRD §4, §6.1, §8 and used throughout FRONTEND_SPEC.md and the built UI. The backend does not get to rename `CHECKED_IN` to `checked-in` or `doctorId` to `doctor_id` for backend-style convenience — consistency with the shipped frontend wins.
5. **Cutover happens module by module** (per the roadmap §13 and TICKETS.md Epic O), swapping one `services/api/*` file's internals at a time, so the app remains runnable and demoable throughout the migration rather than breaking all at once.

If a real backend requirement turns out to need a shape the frontend didn't anticipate, that is a deliberate, documented exception — not a silent drift. Log it here as an addendum rather than quietly diverging.
