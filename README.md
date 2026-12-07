# Smart Hospital Patient Flow & Queue Management System

A role-based hospital outpatient queue & digital token platform built on MongoDB (Mongoose), Express.js, Socket.IO, and React 19 + Vite. Patients book digital tokens online, track live queue positions in real time across devices, and receive instant approaching-turn & call notifications. Doctors, receptionists, and administrators manage OPD queues, walk-ins, schedules, settings, and computed operational analytics.

---

## 🌟 Key Features

- **Patient Portal:**
  - Online token booking with atomic sequential numbering & collision protection.
  - Live queue tracker synced in real time via Socket.IO without page refresh.
  - Zero-PII QR token ticket & configurable approaching-turn notifications.
  - Consultation history & post-consultation feedback.
- **Doctor Console:**
  - Single-active-patient-enforced queue runner (`Call Next`, `Start`, `Skip`, `Recall` to pool, `Complete`, `No-Show`, `Pause`/`Resume`).
  - Doctor ownership isolation (`linkedDoctorId` scoped per queue and schedule).
  - Weekly OPD schedule editor & completed consultation history.
- **Receptionist Station:**
  - Walk-in registration under 30s with normalized-phone duplicate detection.
  - Patient arrival verification & one-tap check-in across doctors.
  - Multi-doctor real-time queue monitor (clinical notes redacted from receptionist payloads).
- **Admin & Analytics:**
  - Hospitals, Departments, Doctors CRUD, Settings API (`approachingTurnThreshold`, `defaultConsultMinutes`, `noShowGraceMinutes`), and audit-logged Patients Directory.
  - Real computed analytics (mean wait time, consultation duration, 7-day trends, peak hours in hospital time zone, doctor utilization).
- **Public Live Display:**
  - Zero-PII waiting-hall live board powered by `live:<doctorId>` rooms.

---

## 🏗️ Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS, React Router, Recharts, Socket.IO Client
- **Backend:** Node.js (v22+), Express.js, Mongoose (MongoDB), Socket.IO, JWT (`jsonwebtoken`), `bcryptjs`, Helmet, Rate Limiting
- **Testing:** `node:test`, Supertest, `mongodb-memory-server`, `socket.io-client`, Playwright E2E

---

## 📁 Repository Structure

```text
├── .github/workflows/ci.yml # CI pipeline (backend tests + frontend lint/build)
├── ARCHITECTURE.md          # System architecture & Socket.IO design
├── PRD.md                   # Product Requirements Document
├── SECURITY.md              # Access control, RBAC & privacy policies
├── SRS.md                   # Software Requirements Specification
├── TICKETS.md               # Backlog & completed fix changelog
├── render.yaml              # Render free-tier web service blueprint
├── backend/                 # Express REST API & Socket.IO server
│   ├── config/              # MongoDB & env config
│   ├── controllers/         # HTTP controllers
│   ├── middleware/          # Auth (DB-verified), RBAC, ownership, validation, rate limit
│   ├── models/              # Mongoose schemas & partial unique indexes
│   ├── routes/              # API routes
│   ├── scripts/             # Idempotent demo seed & production admin bootstrap
│   ├── services/            # Queue engine, sweeper, analytics, reception, settings
│   ├── socket/              # Room-scoped Socket.IO server (staff, doctor, live, user)
│   └── tests/               # Integration, concurrency & socket privacy suite
├── frontend/                # React + Vite SPA + Vercel SPA rewrite config
│   └── src/                 # Contexts, API services, components, role pages
└── e2e/                     # Playwright Golden Path multi-browser spec
```

---

## ⚙️ Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `MONGO_URI` | Yes | `mongodb://127.0.0.1:27017/smart_hospital` | MongoDB connection URI (local or Atlas M0) |
| `JWT_SECRET` | Yes | — | Signing secret for 2h JWTs |
| `JWT_EXPIRES_IN` | No | `2h` | Access token lifetime |
| `CORS_ORIGIN` | Yes in prod | `http://localhost:5173,http://127.0.0.1:5173` | Allowed frontend origin(s), comma-separated |
| `PORT` | No | `5000` | HTTP + WebSocket listen port |
| `NODE_ENV` | No | `development` | `development`, `test`, or `production` |
| `HOSPITAL_TZ` | No | `Asia/Kolkata` | Time zone for queue dates and peak-hour buckets |
| `NO_SHOW_GRACE_MINUTES` | No | `10` | Initial grace window for automatic no-show sweeper |
| `APPROACHING_TURN_THRESHOLD` | No | `2` | Initial patients-ahead threshold for alerts |

### Frontend (`frontend/.env`)

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `VITE_API_BASE_URL` | Yes in prod | `http://localhost:5000/api` | Backend REST base URL |
| `VITE_WS_URL` | Yes in prod | `http://localhost:5000` | Backend Socket.IO origin |
| `VITE_HOSPITAL_TZ` | No | `Asia/Kolkata` | Time zone matching `HOSPITAL_TZ` |
| `VITE_USE_MOCK` | No | unset (`false`) | Set to `true` ONLY for standalone offline demo mode |

---

## 🚀 Local Setup (Real MongoDB Stack)

### Prerequisites
- Node.js `v20+` (tested on `v22`)
- Local MongoDB instance or a free **MongoDB Atlas M0** connection string

### 1. Backend
```bash
cd backend
npm ci
cp .env.example .env
# Edit backend/.env with your MONGO_URI and a strong JWT_SECRET

# Seed demo hospital, 4 departments, 5 doctors, staff, and patients (dev only):
npm run seed

# Start the API + WebSocket server:
npm run dev   # or npm start
```

### 2. Frontend
```bash
cd frontend
npm ci
cp .env.example .env
npm run dev
```

Visit `http://localhost:5173`.

### Development Seed Logins (Dev Only — Password: `Password123`)
- **Admin:** `admin@hospital.local`
- **Receptionist:** `reception@hospital.local`
- **Doctor (Dr. Robert Chen):** `doctor@hospital.local`
- **Doctor (Dr. Sarah Jenkins):** `dr.jenkins@hospital.local`
- **Patient:** `john@example.com`

### Standalone Offline Mock Demo Mode
If running the UI strictly offline without MongoDB or the backend:
```bash
cd frontend
VITE_USE_MOCK=true npm run dev
```

---

## 🧪 Running Tests

### Backend Integration, Concurrency & Socket Suite (`mongodb-memory-server`)
```bash
cd backend
npm test
```
Covers health checks, auth/JWT claims, walk-in security, full RBAC matrix, row-level ownership, queue lifecycle (D4 recall & D5 single active patient), 20-way concurrent booking & race guards, automatic no-show sweeper, IST time-zone helpers, real analytics, and Socket.IO room/PII isolation.

### Frontend Lint & Build
```bash
cd frontend
npm run lint
npm run build
```

### Playwright End-to-End Golden Path
```bash
cd e2e
npm ci
npx playwright test
```

---

## ☁️ Free-Tier Deployment Guide

1. **MongoDB Atlas (M0 Free):**
   - Create an M0 cluster and a dedicated database user scoped to your database.
   - Add `0.0.0.0/0` in Network Access (Render free web services use dynamic outbound IPs) and copy the connection string into `MONGO_URI`.
2. **Backend on Render (Free Web Service):**
   - Blueprint included at [`render.yaml`](./render.yaml) (`rootDir: backend`, `buildCommand: npm ci`, `startCommand: node server.js`, `healthCheckPath: /api/health`).
   - Set `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, and `CORS_ORIGIN=https://<your-vercel-domain>`.
   - Bootstrap your first production admin once (seed refuses to run in production without `ALLOW_SEED=true`):
     ```bash
     ADMIN_EMAIL=admin@yourdomain.com ADMIN_PASSWORD='YourStrong12+Password!' npm --prefix backend run create-admin
     ```
3. **Frontend on Vercel (Free Hobby):**
   - Set Root Directory to `frontend`, Build Command `npm run build`, Output Directory `dist` (SPA rewrites configured in [`frontend/vercel.json`](./frontend/vercel.json)).
   - Set `VITE_API_BASE_URL`, `VITE_WS_URL`, `VITE_HOSPITAL_TZ=Asia/Kolkata`, and leave `VITE_USE_MOCK` unset.

### Known Operational Notes
- **Render Cold Start:** Free instances sleep after ~15 minutes of inactivity (~30–60s cold start). The frontend surfaces a `ServerStatusBanner` (`"Server is waking up or unreachable — retrying automatically…"`) during wake-up.
- **Academic Prototype Disclaimer:** Not certified for real HIPAA/clinical patient records (PHI). Do not store real patient data.

---

## 🔒 Security & Documentation

- [Security Policies](./SECURITY.md)
- [Product Requirements Document (PRD)](./PRD.md)
- [Architecture & Design Details](./ARCHITECTURE.md)
- [Software Requirements Specification (SRS)](./SRS.md)
- [Development Backlog & Changelog](./TICKETS.md)
