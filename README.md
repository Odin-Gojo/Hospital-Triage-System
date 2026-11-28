# Smart Hospital Patient Flow & Queue Management System (Hospital Triage System)

An intelligent, role-based web application designed to eliminate waiting room guesswork in hospitals. Patients can book digital tokens, track their live queue position, and receive notifications as their turn approaches. Doctors, receptionists, and administrators have real-time dashboards to manage queues, handle walk-ins, and inspect operational analytics.

---

## 🌟 Key Features

- **Patient Portal:**
  - Online token booking & walk-in QR token generation.
  - Live queue tracker with real-time position updates and estimated wait times.
  - In-app and approaching-turn notifications.
  - Consultation history and profile management.

- **Doctor Dashboard:**
  - One-click queue management: *Call Next*, *Skip*, *Complete*.
  - Real-time patient list and queue status.
  - Consultation notes and patient history access.

- **Receptionist Station:**
  - Fast walk-in patient registration and token issue under 30 seconds.
  - Patient check-in and queue monitoring.

- **Admin & Analytics:**
  - Hospital data configuration (doctors, departments, schedules).
  - Real-time operational metrics, peak load analysis, wait-time statistics, and audit logs.

- **Public Display:**
  - Real-time waiting room TV display view showing current tokens being called.

---

## 🏗️ Architecture & Tech Stack

### Frontend
- **Framework:** React 19 + Vite
- **Styling:** Tailwind CSS + PostCSS
- **Routing & State:** React Router DOM, Context API
- **Icons & Real-Time:** Lucide React, Socket.IO Client

### Backend
- **Runtime:** Node.js + Express.js
- **Database:** PostgreSQL (Neon Serverless) / MongoDB dual-support architecture
- **Real-Time:** Socket.IO
- **Security & Auth:** JWT (JSON Web Tokens), bcryptjs, CORS, Helmet, Rate Limiting

---

## 📁 Repository Structure

```
├── ARCHITECTURE.md          # Comprehensive architecture documentation
├── PRD.md                   # Product Requirements Document (PRD v2.0)
├── SECURITY.md              # Security policies & threat modeling
├── SRS.md                   # Software Requirements Specification
├── TICKETS.md               # Development tickets & backlog
├── backend/                 # Express.js REST API & Socket.IO server
│   ├── config/              # Database and environment configurations
│   ├── controllers/         # Route controllers (auth, queue, doctor, etc.)
│   ├── middleware/          # Auth, role guard, validation, rate limiting
│   ├── migrations/          # PostgreSQL schema migrations
│   ├── models/              # Data models (SQL / NoSQL)
│   ├── routes/              # API endpoints
│   ├── scripts/             # Seed scripts and database utilities
│   ├── services/            # Core business logic (queue engine, etc.)
│   ├── socket/              # WebSocket events and live updates
│   └── tests/               # Backend test suite
└── frontend/                # Vite + React client application
    ├── public/              # Static assets
    └── src/
        ├── components/      # Reusable UI components
        ├── context/         # Auth and Queue contexts
        ├── pages/           # Pages (Admin, Doctor, Patient, Receptionist, Public)
        ├── services/        # API client and mock data engine
        └── utils/           # Helper functions & validators
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- npm or pnpm
- PostgreSQL or MongoDB instance

### 1. Backend Setup

```bash
cd backend
npm install

# Configure environment variables
cp .env.example .env
# Edit .env with your database credentials and JWT secrets

# Run database migration (if using PostgreSQL/Neon)
node scripts/seed.js

# Start backend server
npm run dev # or npm start
```

### 2. Frontend Setup

```bash
cd frontend
npm install

# Start Vite development server
npm run dev
```

Visit `http://localhost:5173` in your browser.

---

## 🔒 Security & Privacy

For details on authentication, authorization, role guards, and data handling policies, refer to [SECURITY.md](./SECURITY.md).

---

## 📄 Documentation

- [Product Requirements Document (PRD)](./PRD.md)
- [Architecture & Design Details](./ARCHITECTURE.md)
- [Software Requirements Specification (SRS)](./SRS.md)
- [Development Backlog & Tickets](./TICKETS.md)
