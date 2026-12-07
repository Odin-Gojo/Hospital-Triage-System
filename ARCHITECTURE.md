# Technical Architecture Document
## Smart Hospital Patient Flow & Queue Management System

**Version:** 2.0 (Full-Stack Build)
**Companion to:** PRD.md (v2.0), SECURITY.md, TICKETS.md
**Last updated:** October 7, 2026

> **Changelog from v1.0:** §1–§10 are unchanged in substance (Phase 1 frontend architecture, Phase 2 backend architecture at a conceptual level) — that design has held up and the frontend was built against it. This revision adds the concrete, implementation-level detail needed to actually write the backend: real Mongoose schema definitions (§11), the API response/error contract (§12), environment configuration (§13), Socket.IO authentication (§14), and testing/CI architecture (§15–§16).

---

## 1. Architectural Philosophy

Two hard constraints shape every decision here:

1. **Phase 1 has no backend.** Everything must work convincingly on mock data and local/simulated state.
2. **Phase 2 must not require a UI rewrite.** The backend gets built *underneath* the existing frontend contract, not alongside a new one.

The way to satisfy both is a **service-layer abstraction**: every component talks to a `services/` module (`getQueue()`, `bookToken()`, `callNext()`...), never directly to mock JSON or, later, directly to `axios`/`fetch`. In Phase 1 those functions read/write an in-memory (or `localStorage`-shadowed) mock store and return Promises. In Phase 2, the function bodies change to real HTTP calls — the function signatures, return shapes, and every component that calls them stay identical.

```
Component  →  services/api  →  [Phase 1: mock store]  or  [Phase 2: real HTTP + Socket.IO]
```

This single rule is what makes the two phases one project instead of two.

---

## 2. System Context

```mermaid
flowchart LR
    subgraph Users
        P[Patient]
        D[Doctor]
        R[Receptionist]
        A[Admin]
    end

    subgraph App["Smart Hospital App (SPA)"]
        UI[React UI]
        SVC[Service Layer<br/>services/*]
    end

    P & D & R & A --> UI
    UI --> SVC
    SVC -.Phase 1.-> MOCK[(Mock Store<br/>in-memory / localStorage)]
    SVC -.Phase 2.-> API[Express API]
    API --> DB[(MongoDB)]
    API --> SOCK[Socket.IO]
    SOCK -.push updates.-> UI
```

---

## 3. Phase 1 — Frontend Architecture

### 3.1 Folder Structure

```
smart-hospital-frontend/
├── src/
│   ├── app/
│   │   ├── App.jsx                # Root: providers + router
│   │   └── routes.jsx             # Route table (public / patient / doctor / reception / admin)
│   │
│   ├── components/
│   │   ├── layout/                # Navbar, Sidebar, RoleShell, PageContainer
│   │   ├── queue/                 # QueueCard, TokenBadge, LiveQueueTracker, QueueTable
│   │   ├── forms/                 # BookingForm, WalkInForm, LoginForm, RegisterForm
│   │   ├── cards/                 # DoctorCard, StatCard, AppointmentCard
│   │   ├── notifications/         # NotificationBell, NotificationList, Toast
│   │   ├── charts/                 # WaitTimeChart, PeakHoursChart, UtilizationChart
│   │   └── common/                # Button, Modal, EmptyState, LoadingSpinner, ErrorBanner
│   │
│   ├── pages/
│   │   ├── public/                 # Home, About, FindDoctor, Login, Register, Contact, LiveDisplay
│   │   ├── patient/                # Dashboard, DoctorProfile, BookToken, TokenConfirmation,
│   │   │                           # LiveQueue, QRToken, Notifications, History, Profile
│   │   ├── doctor/                 # Dashboard, TodaysQueue, AppointmentDetail, Consultation,
│   │   │                           # Schedule, History
│   │   ├── receptionist/           # Dashboard, PatientRegistration, WalkInToken, CheckIn, QueueMonitor
│   │   └── admin/                  # Dashboard, Hospitals, Departments, Doctors, Patients,
│   │                               # Appointments, Queues, Analytics, Settings
│   │
│   ├── services/
│   │   ├── api/                    # One file per domain: authApi.js, queueApi.js, appointmentApi.js,
│   │   │                           # doctorApi.js, notificationApi.js, analyticsApi.js
│   │   │                           # -> Phase 1: reads/writes mockStore. Phase 2: axios calls. Same exports.
│   │   ├── mockStore/               # In-memory data + seed generators (this IS "the backend" in Phase 1)
│   │   ├── queueEngine.js          # Pure functions: nextToken(), transition(), estimateWait()
│   │   └── realtime.js             # Phase 1: interval-based polling / pub-sub. Phase 2: Socket.IO client.
│   │
│   ├── context/
│   │   ├── AuthContext.jsx         # current user, role, login/logout
│   │   ├── QueueContext.jsx        # subscribes to realtime.js, exposes live queue state
│   │   └── NotificationContext.jsx # in-app notification feed + unread count
│   │
│   ├── hooks/
│   │   ├── useQueue.js
│   │   ├── useAuth.js
│   │   └── useNotifications.js
│   │
│   ├── utils/
│   │   ├── formatTime.js, validators.js, qrPayload.js, roleGuards.js
│   │
│   └── main.jsx
├── index.html
└── package.json
```

This mirrors the module structure from the synopsis document almost exactly, with `services/` split further because it's carrying real logic (the queue engine) in Phase 1, not just a routing layer.

### 3.2 Routing & Role Guards

- Public routes render with a minimal layout (`Navbar` + `Footer`).
- Role routes (`/patient/*`, `/doctor/*`, `/receptionist/*`, `/admin/*`) are wrapped in a `RoleShell` (sidebar + role-appropriate nav) and gated by a `RequireRole` wrapper that checks `AuthContext`.
- In Phase 1, "auth" is a mock login that sets a role in `AuthContext` (and optionally `localStorage`) — no real credential check. This is enough to demo full role separation without a backend.

```
/                          → Home
/find-doctor                → Find Doctor (public)
/login, /register           → Auth
/live-display/:doctorId     → Public live queue board

/patient/dashboard, /patient/book/:doctorId, /patient/queue/:appointmentId,
/patient/qr/:appointmentId, /patient/history, /patient/notifications

/doctor/dashboard, /doctor/queue, /doctor/consultation/:appointmentId,
/doctor/schedule, /doctor/history

/receptionist/dashboard, /receptionist/register, /receptionist/walk-in,
/receptionist/check-in, /receptionist/monitor

/admin/dashboard, /admin/hospitals, /admin/departments, /admin/doctors,
/admin/patients, /admin/analytics
```

### 3.3 State Management

Three tiers, deliberately kept separate so each has a single responsibility:

| Tier | Owns | Lives in |
|---|---|---|
| **Auth state** | Current user, role, session flag | `AuthContext` |
| **Domain state** | Queue snapshot, appointments, notifications | `QueueContext`, `NotificationContext`, fed by `services/api` |
| **UI state** | Form inputs, modals, loading/error flags | Local `useState` per component |

Rule of thumb: if two unrelated screens need the same piece of data, it belongs in a Context fed by the service layer — not duplicated local state. If only one screen cares, keep it local. This keeps Context from becoming a dumping ground.

### 3.4 Simulating "Real-Time" Without a Backend

`services/realtime.js` exposes a small pub-sub (`subscribe(doctorId, callback)` / `publish(doctorId, event)`). `queueEngine.js` calls `publish()` after every mutating action (`callNext`, `skip`, `complete`, `checkIn`). Any component subscribed via `QueueContext` re-renders immediately — no polling interval is even needed for actions the user themselves triggers, though a light interval (e.g. every 15s) can simulate "another dashboard changed this" for demo purposes (e.g. showing the live display update as if a doctor elsewhere called a patient).

This is intentionally shaped like a Socket.IO event bus (`doctorId` as the "room", named events like `QUEUE_UPDATED`) so Phase 2 replaces the pub-sub internals with real Socket.IO listeners and **nothing above it changes**.

### 3.5 Queue Engine (Phase 1, pure logic — carries over conceptually to backend)

```js
// services/queueEngine.js (shape, not full implementation)
transition(appointmentId, event)   // WAITING -> CHECKED_IN -> CALLED -> IN_PROGRESS -> COMPLETED
                                    // + SKIPPED / CANCELLED / NO_SHOW branches
callNext(doctorId)                 // picks next eligible token, transitions it to CALLED
estimateWait(doctorId, tokenNumber)// patientsAhead * avgConsultTime, returned as a range
```

Even in Phase 1 this should guard against illegal transitions (e.g. completing a token that was never called) the same way the real backend will — so the logic is genuinely reusable, not throwaway.

### 3.6 Component Design Principles

- **Presentational vs. container split**: `components/` are dumb and reusable (props in, events out); `pages/` wire them to Context/services.
- **One queue visual language everywhere**: `TokenBadge` and `QueueCard` are shared by the patient live-queue view, the doctor queue view, and the public live display — same component, different props — so queue state always *looks* consistent across roles.
- **Every list has three states beyond "loaded"**: loading, empty, error. Build `EmptyState`/`ErrorBanner` once, reuse everywhere.

---

## 4. Key Flows (Sequence-Level)

### 4.1 Online Booking → Live Queue

```mermaid
sequenceDiagram
    participant Patient
    participant UI
    participant SVC as services/appointmentApi
    participant QE as queueEngine
    participant RT as realtime.js

    Patient->>UI: Select doctor + slot, submit
    UI->>SVC: bookToken(patientId, doctorId, date)
    SVC->>QE: assignNextToken(doctorId, date)
    QE-->>SVC: appointment {tokenNumber, status: WAITING}
    SVC-->>UI: appointment
    UI->>Patient: Token Confirmation + QR
    Patient->>UI: Opens Live Queue
    UI->>RT: subscribe(doctorId)
    RT-->>UI: QUEUE_UPDATED events as others check in / get called
```

### 4.2 Doctor Calls Next Patient

```mermaid
sequenceDiagram
    participant Doctor
    participant UI as Doctor Dashboard
    participant QE as queueEngine
    participant RT as realtime.js
    participant Others as Patient / Live Display views

    Doctor->>UI: Click "Call Next"
    UI->>QE: callNext(doctorId)
    QE->>QE: find next CHECKED_IN token, transition -> CALLED
    QE->>QE: append QueueEvent
    QE->>RT: publish(doctorId, QUEUE_UPDATED)
    RT-->>Others: push new queue snapshot
    Others->>Others: re-render current token / notify if "you're next"
```

---

## 5. Phase 2 — Backend Architecture

### 5.1 Layered Structure

```
backend/
├── routes/          # Thin: map HTTP verb+path to controller
├── controllers/      # Parse request, call service, shape response
├── services/         # Business logic (this is where queueEngine.js logic moves to, server-side)
├── models/           # Mongoose schemas (User, Hospital, Department, Doctor, DoctorSchedule,
│                     # Appointment, Queue, QueueEvent, Consultation, Notification, Feedback)
├── middleware/        # auth (JWT verify), roleGuard, validation, error handler, rate limiter
├── socket/            # Socket.IO server: room-per-doctor, emits QUEUE_UPDATED / NOTIFICATION
├── config/            # env, db connection
└── server.js
```

**Why the split matters:** controllers should never contain business logic, and services should never touch `req`/`res`. This is what lets `services/` be unit-tested without spinning up Express, and it's the same logic (queue transitions, wait estimation) that already exists as pure functions from Phase 1 — moved server-side, not reinvented.

### 5.2 Request Lifecycle

```mermaid
flowchart LR
    Req[HTTP Request] --> MW1[Auth Middleware<br/>JWT verify]
    MW1 --> MW2[Role Guard]
    MW2 --> MW3[Validation]
    MW3 --> CTRL[Controller]
    CTRL --> SVC[Service Layer]
    SVC --> MODEL[Mongoose Model]
    MODEL --> DB[(MongoDB)]
    SVC --> SOCKET[Socket.IO emit]
    CTRL --> Res[HTTP Response]
```

### 5.3 Real-Time Layer

- Segmented Socket.IO room model:
  - `staff:doctor:<id>:<date>`: authenticated doctor owning `linkedDoctorId == id`, receptionist, or admin. Receives full appointment objects (`notes` stripped for receptionists).
  - `doctor:<id>:<date>`: any authenticated user (patients). Receives strictly PII-free summary (`tokenNumber`, `status`, `slotTime`, counters, `currentToken`, queue status — no `patientName`, `patientPhone`, `notes`, or `priority`).
  - `live:<id>`: public waiting-room board (anonymous permitted). Receives strictly PII-free summary.
  - `user:<id>`: personal authenticated room automatically joined from verified JWT for `NOTIFICATION` pushes.
- Unauthorized room join requests are rejected with `JOIN_DENIED`.
- Server emits `QUEUE_UPDATED` after every state-changing service call (including cancellation and automatic `NO_SHOW` sweeps) and `NOTIFICATION` directly to `user:<id>`.

### 5.4 Data Layer — Entity Relationships

```mermaid
erDiagram
    HOSPITAL ||--o{ DEPARTMENT : has
    DEPARTMENT ||--o{ DOCTOR : has
    DOCTOR ||--o{ DOCTORSCHEDULE : has
    DOCTOR ||--o{ APPOINTMENT : sees
    USER ||--o{ APPOINTMENT : books
    APPOINTMENT ||--o{ QUEUEEVENT : generates
    APPOINTMENT ||--|| CONSULTATION : produces
    DOCTOR ||--|| QUEUE : "runs (per date)"
    APPOINTMENT }o--|| QUEUE : "belongs to"
    USER ||--o{ NOTIFICATION : receives
    APPOINTMENT ||--o| FEEDBACK : "may have"
```

### 5.5 Concurrency & Data Integrity

The riskiest operation in this system is **"call next patient"** — two receptionist/doctor sessions must never be able to call or complete the same token. Approach:

- Model the transition as a single **atomic conditional update** (e.g. Mongo `findOneAndUpdate` with a `status: 'CHECKED_IN'` filter and `status: 'CALLED'` update) — if the filter doesn't match (because someone else already moved it), the operation simply fails harmlessly instead of double-processing.
- Every accepted transition writes a `QueueEvent` row — this is the audit trail and also the raw material for analytics and (later) ML features, so it's written once and reused everywhere rather than recomputed.

### 5.6 Auth & Authorization

- JWT issued on login, stored client-side (httpOnly cookie preferred over `localStorage` if feasible for the deployment target).
- `roleGuard` middleware checks the JWT's role claim against an allow-list per route (e.g. only `doctor` can hit `/api/queue/:doctorId/next`).
- Patient-facing endpoints additionally scope by `userId` (a patient can only ever fetch *their own* appointments/history — never another patient's).

---

## 6. Cross-Cutting Concerns

| Concern | Phase 1 approach | Phase 2 approach |
|---|---|---|
| Validation | Client-side (UX only) | Client-side **and** server-side (security boundary) |
| Error handling | Try/catch around service calls → `ErrorBanner` | Centralized Express error middleware → same `ErrorBanner` contract |
| Loading states | Simulated latency (`setTimeout` in mock services) so loading UI is actually exercised | Real network latency |
| Auditability | `QueueEvent`-shaped log kept in mock store (not persisted) | `QueueEvent` collection, persisted, drives analytics |
| Privacy | N/A (no real data) | Role-scoped queries; QR payload and public live display carry no PII |

---

## 7. Deployment Architecture

**Phase 1:** static SPA — Vite build deployed to Vercel/Netlify. No infra beyond a static host.

```
Browser  →  CDN (Vercel/Netlify)  →  React SPA (all state client-side)
```

**Phase 2:**

```
Browser → Vercel (frontend)
             │
             ▼
      Render/Railway (Express + Socket.IO)
             │
             ▼
      MongoDB Atlas
```

- Socket.IO requires a persistent connection — confirm the chosen host supports WebSockets (Render/Railway do; some serverless platforms don't without extra config).
- Environment variables (`JWT_SECRET`, `MONGO_URI`, etc.) injected via the hosting platform's secret manager, never committed.

---

## 8. Migration Checklist: Phase 1 → Phase 2

1. Stand up Express + MongoDB with schemas matching §5.4.
2. Reimplement `queueEngine.js` transition logic as server-side services (same rules, atomic updates).
3. Replace each `services/api/*Api.js` function body with an `axios` call to the matching endpoint from PRD §10 — keep exported function names/signatures identical.
4. Replace `services/realtime.js` internals with a Socket.IO client; keep `subscribe()`/`publish()` call sites in `QueueContext` unchanged.
5. Add JWT-based login to replace the Phase 1 mock `AuthContext` login.
6. Point analytics charts at `/api/admin/analytics/*` instead of mock aggregation functions.
7. Remove `mockStore/` once parity is confirmed; keep the seed generators as backend DB-seeding scripts (they're useful for demos either way).

---

## 9. Cost: Staying on Free Tiers

This is a student project — every piece of the stack below has a genuinely usable free tier. No paid plan is required at any phase.

| Piece | Free option | Gotcha to know about |
|---|---|---|
| Frontend hosting | **Vercel** or **Netlify** (free tier) | None significant at this scale |
| Backend hosting | **Render** free web service | Free instances **sleep after ~15 min idle** and take ~30-60s to wake on the next request — fine for a demo, mention it if presenting live so a "slow first load" doesn't look like a bug |
| Database | **MongoDB Atlas M0** (free forever, 512MB) | 512MB is plenty for a student-project dataset; no card needed for M0 |
| Auth | JWT + bcrypt | Pure code, $0 |
| Real-time | Socket.IO | Pure code, $0 — just confirm the free host supports WebSockets (Render does) |
| QR generation | `qrcode` (npm, free/open-source) | Generates QR client-side or server-side, no external API/service needed |
| Charts | Recharts | Free, open-source |
| Version control / CI | **GitHub** (free) + GitHub Actions free minutes | Plenty for a project this size |
| Domain | Vercel/Render/Netlify subdomains (e.g. `your-app.vercel.app`) | Skip buying a custom domain entirely — not needed for a college project |

**One thing worth doing:** if you have a `.edu`-equivalent student email, sign up for the **GitHub Student Developer Pack** — it unlocks extra free credits on several platforms (sometimes including Railway/Render credits) on top of what's already free. Not required, just a nice-to-have.

**Net result:** you can build, deploy, and demo the entire system — Phase 1 and Phase 2 — without spending anything or entering payment details anywhere except optionally verifying student status for the Student Pack.

---

## 11. Backend Module Breakdown (Concrete)

Expands §5.1 from a conceptual layer list into the actual files to create.

```
backend/
├── models/
│   ├── User.js            # name, email, phone, passwordHash, role, status, timestamps
│   ├── Hospital.js        # name, address, contact, status
│   ├── Department.js      # hospitalId (ref), name, description, status
│   ├── Doctor.js          # userId (ref), departmentId (ref), qualification, experience,
│   │                      # consultationFee, status
│   ├── DoctorSchedule.js  # doctorId (ref), dayOfWeek, startTime, endTime, slotRules
│   ├── Appointment.js     # patientId (ref), doctorId (ref), hospitalId, departmentId, date,
│   │                      # tokenNumber, priority, status, bookingTime, checkInTime, completedTime
│   ├── Queue.js           # doctorId (ref), date, currentToken, lastToken, status, counters
│   ├── QueueEvent.js      # appointmentId (ref), doctorId, eventType, previousStatus,
│   │                      # newStatus, timestamp, actorId
│   ├── Consultation.js    # appointmentId (ref), doctorId, startTime, endTime, notes
│   ├── Notification.js    # userId (ref), appointmentId (ref), message, type, isRead, createdAt
│   ├── Feedback.js        # patientId, doctorId, appointmentId (refs), rating, comment, createdAt
│   └── AuditLog.js        # actorId, action, targetType, targetId, timestamp (SECURITY.md §7)
│
├── routes/
│   ├── auth.routes.js, hospital.routes.js, department.routes.js, doctor.routes.js,
│   │   schedule.routes.js, appointment.routes.js, queue.routes.js, reception.routes.js,
│   │   notification.routes.js, analytics.routes.js
│
├── controllers/            # One per route file above, same naming (auth.controller.js, ...)
│
├── services/
│   ├── auth.service.js, hospital.service.js, doctor.service.js, appointment.service.js,
│   │   queueEngine.service.js   # <- the Phase 1 queueEngine.js logic, server-side,
│   │                            #    now with atomic Mongo updates (§5.5)
│   ├── notification.service.js, analytics.service.js
│
├── middleware/
│   ├── auth.middleware.js       # JWT verification
│   ├── roleGuard.middleware.js  # per-route role allow-list
│   ├── validate.middleware.js   # schema validation (zod/joi) per route
│   ├── errorHandler.middleware.js
│   └── rateLimit.middleware.js
│
├── socket/
│   ├── index.js            # Socket.IO server init, auth handshake (§14)
│   └── queueEvents.js      # emits QUEUE_UPDATED / NOTIFICATION
│
├── config/
│   ├── db.js                # Mongoose connection
│   └── env.js                # loads/validates environment variables (§13)
│
├── tests/                   # mirrors src structure — see §15
├── server.js
└── package.json
```

### 11.1 Example Schema (Appointment — the most important one)

```js
// models/Appointment.js (shape, not full implementation)
const appointmentSchema = new Schema({
  patientId:    { type: ObjectId, ref: 'User', required: true, index: true },
  doctorId:     { type: ObjectId, ref: 'Doctor', required: true, index: true },
  hospitalId:   { type: ObjectId, ref: 'Hospital', required: true },
  departmentId: { type: ObjectId, ref: 'Department', required: true },
  date:         { type: String, required: true },   // YYYY-MM-DD, paired with doctorId for queue lookup
  tokenNumber:  { type: Number, required: true },
  priority:     { type: Boolean, default: false },
  status: {
    type: String,
    enum: ['WAITING','CHECKED_IN','CALLED','IN_PROGRESS','COMPLETED','CANCELLED','SKIPPED','NO_SHOW'],
    default: 'WAITING',
    index: true
  },
  bookingTime:   Date,
  checkInTime:   Date,
  completedTime: Date,
}, { timestamps: true });

appointmentSchema.index({ doctorId: 1, date: 1, tokenNumber: 1 }, { unique: true });
```

The compound unique index (`doctorId + date + tokenNumber`) is what makes duplicate token generation structurally impossible (FR-B6/FR-B7 in PRD.md §17) — a race on token assignment fails at the database level, not just in application logic.

---

## 12. API Contract: Response & Error Shape

All endpoints use one consistent envelope, so the frontend's service layer can handle success/error generically rather than per-endpoint.

```json
// Success
{ "success": true, "data": { ... } }

// Error
{ "success": false, "error": { "code": "SLOT_TAKEN", "message": "That slot was just taken." } }
```

| HTTP status | Used for |
|---|---|
| 200 | Successful GET/PUT |
| 201 | Successful POST (resource created) |
| 400 | Validation failure (malformed/unknown fields) |
| 401 | Missing/invalid/expired JWT |
| 403 | Valid JWT, wrong role or wrong ownership (row-level scoping failure) |
| 404 | Resource not found |
| 409 | Conflict — e.g. "Call Next" lost the atomic race, slot already taken |
| 429 | Rate limited |
| 500 | Unhandled server error (logged, generic message returned — never a stack trace to the client) |

`error.code` values are short, stable, machine-readable strings (`SLOT_TAKEN`, `INVALID_TRANSITION`, `NOT_FOUND`, `UNAUTHORIZED`, `FORBIDDEN`) that the frontend's `ErrorBanner`/toast logic can map to the human copy already written per FRONTEND_SPEC.md §8 — error message wording stays a frontend concern, the backend just supplies a stable code.

List endpoints (patients, appointments, doctors in admin tables) use simple offset/limit query params (`?page=1&limit=20`) with `{ data: [...], total, page, limit }` — no need for cursor-based pagination at this scale.

---

## 13. Environment & Configuration

| Variable | Purpose |
|---|---|
| `PORT` | Express listen port |
| `MONGO_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Signing secret for access tokens |
| `JWT_EXPIRES_IN` | e.g. `2h` |
| `CORS_ORIGIN` | Allow-listed frontend origin(s), comma-separated if more than one |
| `NODE_ENV` | `development` / `production` |
| `APPROACHING_TURN_THRESHOLD` | Default patients-ahead count that triggers a notification (overridable via Admin Settings, stored in DB once that screen exists — this env var is just the bootstrap default) |

All loaded and validated once at startup (`config/env.js`) — fail fast with a clear message if a required variable is missing, rather than failing confusingly later on first use.

---

## 14. Socket.IO Authentication

- Client connects with the JWT attached (`io(url, { auth: { token } })`).
- Server-side connection middleware verifies the JWT before allowing the socket to join any room — an unauthenticated or invalid-token socket is rejected at handshake, not after.
- Room-join requests are themselves checked against the same role/ownership rules as REST (a patient can only join `user:<their own id>`; a doctor can only join `doctor:<their own linked doctor id>:*`). The public Live Display connects to a separate, read-only, unauthenticated room that only ever receives the already-PII-stripped broadcast (never the same room staff/patients use).

---

## 15. Testing Architecture

| Layer | Tool | What it covers |
|---|---|---|
| Unit | Jest | `services/*` in isolation — queue transitions, wait estimation, token assignment — no Express or DB needed (mock the model layer) |
| Integration | Jest + Supertest + an in-memory/test MongoDB instance | Full request→response cycles per route, including auth/role rejection paths (ties to SECURITY.md §10) |
| Concurrency | A small script/test that fires concurrent "Call Next" requests at the same appointment and asserts exactly one succeeds | Validates FR-B9 / §5.5 directly — this is the single highest-value test in the whole backend |
| Frontend↔backend contract | Manual or lightly scripted pass per module during cutover (TICKETS.md Epic O) | Confirms real API responses match what each already-built page expects, per the Migration Contract in PRD.md §19 |

Tests mirror the `backend/` source structure 1:1 (`tests/services/queueEngine.service.test.js`, etc.) so coverage gaps are visible by directory.

---

## 16. CI/CD & Observability (lightweight, student-project scale)

- **CI:** a single GitHub Actions workflow — install, lint, run the Jest suite — on every push/PR. Free minutes are more than sufficient at this project's size.
- **CD:** Render and Vercel/Netlify both auto-deploy on push to `main` once connected to the GitHub repo — no custom pipeline needed.
- **Logging:** structured console logging (request method/path/status/duration + errors) is sufficient; a hosted log aggregator is not required at this scale, but Render's built-in log viewer is free and enough for debugging a deployed instance.
- **Health check:** a simple `GET /api/health` returning `{ status: 'ok', db: 'connected' }` — useful both for manual checks and as a target if any uptime-ping service is ever added later.

---

## 17. Open Technical Decisions

- Confirm hosting target before finalizing the Socket.IO approach (some platforms need sticky sessions or a Redis adapter for multi-instance Socket.IO — not needed at demo scale, worth flagging for later if this ever grows beyond one server instance).
- Decide whether `localStorage` persistence is worth adding on the frontend (survives refresh) — independent of the backend build, doesn't block it.
- Decide token/session storage approach (httpOnly cookie vs. `localStorage` JWT) — affects both `auth.middleware.js` and the Socket.IO handshake in §14, so settle this before starting Epic O/B tickets.
- Decide validation library (`zod` vs `joi`) — either satisfies §12/FR-B18 equally; pick one and use it everywhere for consistency.
