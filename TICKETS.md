# Feature Ticket List
## Smart Hospital Patient Flow & Queue Management System

**Version:** 2.0 (Full-Stack Build)
**Companion to:** PRD.md (v2.0), ARCHITECTURE.md (v2.0), SECURITY.md (v2.0), SRS.md, FRONTEND_SPEC.md
**Last updated:** October 7, 2026

> **Changelog from v1.0:** Phase 1 (Epics A–M's frontend-facing tickets) is complete. This revision adds a **Traces to** line on backend-relevant tickets pointing to the specific requirement IDs now defined in SRS.md (`FR-B##`/`FR-F##`/`NFR-##`) and the implementation detail added to SECURITY.md v2.0, plus two new tickets (SH-B7, SH-N7) that SECURITY.md's new sections surfaced as concrete, previously-unticketed work.

---

## How to Read This Backlog

- **ID convention:** `SH-###`, numbered sequentially within each epic's block (not strictly meaningful, just stable references).
- **Phase:** maps to the roadmap in PRD.md §13 — `P1` = Frontend Prototype, `P2` = Backend Foundation, `P2+` = later Phase 2 sub-phases, `P8` = optional ML extension.
- **Priority:** `P0` = blocks the core demo if missing, `P1` = expected for a complete MVP, `P2` = nice-to-have / stretch.
- **Size:** rough effort — `S` (few hours), `M` (about a day), `L` (multi-day / needs breakdown before starting).

| Priority | Meaning |
|---|---|
| P0 | Core demo does not work without this |
| P1 | Expected in a "complete" MVP |
| P2 | Stretch — do only if time allows |

---

## Epic A — Foundation & Design System (Phase 1)

**SH-A1 — Scaffold React + Vite project** `P1` `P0` `S`
Set up Vite + React, Tailwind, folder structure per ARCHITECTURE.md §3.1.
- [ ] Project builds and runs locally
- [ ] Folder structure matches the documented layout
- [ ] Tailwind configured with design tokens from FRONTEND_SPEC.md §2

**SH-A2 — Implement design tokens** `P1` `P0` `S`
Wire up the color palette, type scale, and spacing scale as Tailwind config / CSS variables.
- [ ] All colors from FRONTEND_SPEC.md §2.1 available as Tailwind classes
- [ ] Space Grotesk, IBM Plex Sans, IBM Plex Mono loaded and applied per role (display/body/mono)

**SH-A3 — Build core components** `P1` `P0` `M`
Button, Input/Select, Modal, Toast, EmptyState, LoadingSpinner, ErrorBanner.
- [ ] Each component supports the states listed in FRONTEND_SPEC.md §5
- [ ] Keyboard focus states visible per §7

**SH-A4 — Build the Token Stub component** `P1` `P0` `M`
The signature element, per FRONTEND_SPEC.md §3, in its three sizes.
- [ ] `stub-full`, `stub-row`, `stub-compact` variants implemented
- [ ] All four status states render with correct color + label pairing (never color-only)

**SH-A5 — App shell & routing** `P1` `P0` `M`
Top bar, role-based sidebar, route table, `RequireRole` guard.
- [ ] Public / patient / doctor / receptionist / admin route trees match ARCHITECTURE.md §3.2
- [ ] Unauthorized role access redirects instead of rendering the page

---

## Epic B — Auth & Roles

**SH-B1 — Mock login/register (Phase 1)** `P1` `P0` `M`
Role-based mock auth backed by `AuthContext`.
- [ ] Login sets a user object with `role` in context
- [ ] Route guards respect the active role
- [ ] Logout clears session state

**SH-B2 — Real auth API (Phase 2)** `P2` `P0` `M`
Express endpoints: register, login, logout; bcrypt + JWT.
*Traces to: FR-B1, FR-B2, FR-B3 (SRS.md §3.1)*
- [x] Passwords hashed with bcrypt, never returned in any response
- [x] JWT payload contains only `userId`/`role`/`exp` (SECURITY.md §3)
- [x] Invalid/expired token rejected consistently across all protected routes

**SH-B3 — Staff account creation restricted to Admin** `P2` `P0` `S`
- [x] Public register endpoint only ever creates `patient` role accounts
- [x] Doctor/Receptionist/Admin accounts creatable only via an authenticated admin request

**SH-B4 — Login rate limiting** `P2+` `P1` `S`
- [x] Repeated failed logins from the same account/IP throttled (SECURITY.md §8)

**SH-B5 — Role permission matrix enforcement** `P2` `P0` `L`
Server-side authorization middleware covering every endpoint per SECURITY.md §4.1, using the `requireAuth`/`requireRole` pattern now specified in SECURITY.md §12.
*Traces to: FR-B4 (SRS.md §3.9)*
- [x] Each endpoint checks role before executing, composed visibly in the route file (SECURITY.md §12)
- [x] Automated test per role per endpoint, including negative cases (403 on wrong role)

**SH-B6 — Row-level data scoping** `P2` `P0` `L`
Query-level filtering by ownership, not post-fetch filtering (SECURITY.md §4.2).
*Traces to: FR-B16 (SRS.md §3.9)*
- [x] Patient endpoints scoped to `patientId == currentUser.id`
- [x] Doctor endpoints scoped to `doctorId == currentUser.linkedDoctorId`
- [x] Row-level checks live inside the service layer, never the middleware (SECURITY.md §12)
- [x] Verified with two same-role test accounts that neither can read the other's records

**SH-B7 — Password & session policy enforcement** `P2` `P1` `S`
*New ticket, surfaced by SECURITY.md §11.*
- [x] Minimum 8-character password enforced server-side (not just client-side UX)
- [x] bcrypt cost factor set to 10-12
- [x] JWT expiry set to 2 hours; expired-session UX is a clean re-login prompt, not a silent failure
- [x] Login rate limiting active (10 attempts / 15 min / IP) per SH-N3

---

## Epic C — Public Pages

**SH-C1 — Home page** `P1` `P1` `S`
- [ ] Hero communicates what the system does in one sentence
- [ ] Links to Find Doctor and Login/Register

**SH-C2 — Find Doctor (public)** `P1` `P0` `M`
- [ ] Filter by department/hospital
- [ ] DoctorCard list with loading/empty states
- [ ] Clicking a doctor opens their profile

**SH-C3 — About / Services / Contact** `P1` `P2` `S`
- [ ] Static content pages, consistent with app shell

**SH-C4 — Public Live Display** `P1` `P0` `M`
- [ ] Grid of `stub-compact` cards per active doctor/department
- [ ] Auto-refreshing (poll in Phase 1, socket in Phase 2)
- [ ] No patient-identifying information rendered (SECURITY.md §5.2) — cross-checked against QA checklist

---

## Epic D — Patient: Find & Book

**SH-D1 — Doctor profile page** `P1` `P0` `M`
- [ ] Shows doctor detail, department, available slots
- [ ] Primary CTA "Book Token"

**SH-D2 — Book Token flow** `P1` `P0` `M`
- [ ] Slot picker → explicit confirm step (no silent auto-book)
- [ ] Handles "slot just taken" by offering alternatives, not a bare error

**SH-D3 — Token generation logic (mock)** `P1` `P0` `M`
- [ ] `assignNextToken(doctorId, date)` produces sequential token numbers per doctor/date
- [ ] Duplicate booking for the same patient/doctor/date prevented

**SH-D4 — Token Confirmation screen** `P1` `P0` `S`
- [ ] Shows `stub-full`, link to QR view, "add to notifications" reminder

**SH-D5 — Cancel booked token** `P1` `P1` `S`
- [ ] Patient can cancel own `WAITING`/`CHECKED_IN` token
- [ ] Cancelled token frees the slot and is recorded as a QueueEvent

---

## Epic E — Patient: Live Queue & QR

**SH-E1 — Live Queue screen** `P1` `P0` `L`
The core patient screen.
- [ ] Shows current position, currently-serving token, estimated wait as a range
- [ ] Subscribes to realtime updates (pub-sub in Phase 1, Socket.IO in Phase 2)
- [ ] `aria-live="polite"` region announces status changes (FRONTEND_SPEC.md §7)
- [ ] Visually distinct "Called" state

**SH-E2 — Wait time estimation** `P1` `P0` `M`
- [ ] MVP formula implemented: patients ahead × avg consultation time
- [ ] Always displayed as a range, never a single decimal number (PRD §6.3)

**SH-E3 — QR Token screen** `P1` `P0` `M`
- [ ] QR encodes only a non-guessable appointment reference — no PII (SECURITY.md §5.1)
- [ ] Large, legible at arm's length; token number shown beneath in mono

**SH-E4 — Reconnection handling** `P1` `P1` `S`
- [ ] Live Queue screen shows a "reconnecting" state if the realtime channel drops, not a silent freeze

**SH-E5 — Approaching-turn notification trigger** `P1` `P0` `M`
- [ ] Fires when patients-ahead drops below a configurable threshold
- [ ] Threshold configurable (ties to Admin Settings, SH-J5)

---

## Epic F — Patient: Notifications, History, Feedback

**SH-F1 — Notification feed** `P1` `P0` `M`
- [ ] Chronological list, unread visually distinct, bell badge count
- [ ] Empty state present

**SH-F2 — Mark notification read** `P1` `P1` `S`
- [ ] Opening/clicking a notification marks it read; badge count updates

**SH-F3 — Appointment history** `P1` `P0` `M`
- [ ] Lists past appointments with status
- [ ] Empty state present
- [ ] Link to feedback form on completed appointments

**SH-F4 — Feedback submission** `P1` `P1` `S`
- [ ] Rating + comment, tied to a specific completed appointment
- [ ] Cannot submit feedback on a non-completed or someone else's appointment (server-side check in Phase 2)

---

## Epic G — Doctor: Queue Operations

**SH-G1 — Doctor dashboard** `P1` `P0` `M`
- [ ] Today's queue count, next-patient preview, quick Call Next

**SH-G2 — Today's Queue screen** `P1` `P0` `L`
- [ ] List of `stub-row`, currently-serving pinned at top
- [ ] Call Next / Skip / Complete prominent and unambiguous

**SH-G3 — Call Next logic** `P1` `P0` `M`
*Traces to: FR-B8, FR-B10 (SRS.md §3.3); UC-2 (SRS.md §6)*
- [ ] Picks next eligible `CHECKED_IN` token, transitions to `CALLED`
- [ ] Illegal transitions rejected (e.g. can't call an already-completed token)
- [ ] Emits a QueueEvent

**SH-G4 — Skip / Recall logic** `P1` `P1` `M`
- [ ] Skipped token moves to `SKIPPED`, remains recallable later in the queue
- [ ] Recall re-inserts it into the active queue

**SH-G5 — Start/Complete Consultation** `P1` `P0` `M`
- [ ] Start transitions to `IN_PROGRESS`; Complete transitions to `COMPLETED` with a confirm step
- [ ] Consultation duration recorded (feeds analytics later)

**SH-G6 — Atomic Call Next (race-safety)** `P2` `P0` `M`
Phase 2 only — the mock version in Phase 1 doesn't need real concurrency, but the logic shape should already anticipate it.
*Traces to: FR-B9 (SRS.md §3.3); NFR-5 (SRS.md §5); the highest-value test per ARCHITECTURE.md §15*
- [ ] Conditional update pattern prevents two staff calling the same token (ARCHITECTURE.md §5.5), backed by the compound unique index in ARCHITECTURE.md §11.1
- [ ] Test: simulate concurrent Call Next requests, confirm only one succeeds

---

## Epic H — Doctor: Schedule & History

**SH-H1 — Doctor schedule management** `P1` `P1` `M`
- [ ] Weekly availability grid, toggle windows on/off
- [ ] Saved schedule affects available booking slots (SH-D2)

**SH-H2 — Doctor unavailable / pause queue** `P1` `P1` `M`
- [ ] Doctor can pause their queue without losing patient state (ARCHITECTURE.md §5.5)
- [ ] Resuming picks up where it left off

**SH-H3 — Doctor consultation history** `P1` `P1` `S`
- [ ] Filterable table of past consultations

---

## Epic I — Receptionist

**SH-I1 — Receptionist dashboard** `P1` `P1` `S`
- [ ] Overview of active queues across doctors

**SH-I2 — Patient registration (walk-in)** `P1` `P0` `M`
- [ ] Short form: name/phone/department
- [ ] Search-existing-patient before creating a new record; surfaces duplicates instead of silently creating one

**SH-I3 — Walk-in token generation** `P1` `P0` `M`
- [ ] Doctor/department select → confirm → `stub-full` generated
- [ ] Walk-in tokens join the **same queue** as online bookings (PRD §3)

**SH-I4 — Patient check-in** `P1` `P0` `M`
- [ ] Search by name/phone/token, one-tap check-in
- [ ] "Not found" state handled clearly

**SH-I5 — Queue monitor (multi-doctor)** `P1` `P1` `M`
- [ ] Grid of `stub-row` lists across doctors, read-mostly view

---

## Epic J — Admin: Master Data

**SH-J1 — Hospitals CRUD** `P1` `P1` `M`
- [ ] Create/edit/list; DataTable + modal form pattern (FRONTEND_SPEC.md §6.5)

**SH-J2 — Departments CRUD** `P1` `P1` `M`
- [ ] Scoped under a hospital

**SH-J3 — Doctors CRUD** `P1` `P0` `M`
- [ ] Includes linking a doctor to a department and (Phase 2) a user account

**SH-J4 — Patients view (read-mostly)** `P1` `P1` `S`
- [ ] Admin can view patient list — full history access is logged (SECURITY.md §4.2/§7)

**SH-J5 — System settings** `P1` `P2` `S`
- [ ] Configurable "approaching turn" threshold, default average consultation time

---

## Epic K — Admin: Analytics

**SH-K1 — Dashboard stat cards** `P1` `P0` `M`
- [ ] Today's tokens, average wait, no-show rate as StatCards

**SH-K2 — Wait time & consultation charts** `P1` `P1` `M`
- [ ] Recharts line/bar chart, driven by QueueEvent-derived data (mocked in P1, real in P2+)

**SH-K3 — Peak hours / busiest departments** `P1` `P1` `M`
- [ ] Chart showing load distribution across the day/departments

**SH-K4 — Doctor utilization** `P1` `P2` `S`
- [ ] Queue load / throughput per doctor

---

## Epic L — Queue Engine Core (cross-cutting)

**SH-L1 — Status lifecycle implementation** `P1` `P0` `M`
- [ ] All transitions in PRD §6.1 implemented as guarded state changes
- [ ] Illegal transitions throw/return a clear error, never silently no-op

**SH-L2 — QueueEvent logging** `P1` `P0` `M`
- [ ] Every transition writes an event: appointmentId, doctorId, eventType, prev/new status, timestamp, actorId
- [ ] Events queryable per appointment (for audit) and per doctor/date (for analytics)

**SH-L3 — Priority flag (staff-only)** `P1` `P2` `S`
- [ ] Authorized staff can mark a token priority; clearly labeled as a demo convenience, not clinical triage (PRD §6.2)

**SH-L4 — No-show handling** `P1` `P1` `M`
- [ ] Called token not checked in within a grace period transitions to `NO_SHOW`

**SH-L5 — Queue seed/demo data generator** `P1` `P0` `M`
- [ ] Generates a realistic multi-doctor, multi-status queue for demoing without manual setup

---

## Epic M — Real-Time Layer

**SH-M1 — Pub-sub abstraction (Phase 1)** `P1` `P0` `M`
- [ ] `subscribe(doctorId, cb)` / `publish(doctorId, event)` implemented per ARCHITECTURE.md §3.4
- [ ] Event names/payload shape match the future Socket.IO contract

**SH-M2 — Socket.IO server (Phase 2)** `P2+` `P0` `M`
*Traces to: FR-B11, FR-B12 (SRS.md §3.4)*
- [x] Room-per-doctor (`doctor:<id>:<date>`), room-per-user for personal notifications
- [x] Emits `QUEUE_UPDATED` and `NOTIFICATION` per ARCHITECTURE.md §5.3
- [x] Socket handshake verifies JWT before allowing any room join (ARCHITECTURE.md §14)
- [x] Room-join requests checked against the same ownership rules as REST — a patient can only join their own `user:<id>` room

**SH-M3 — Socket.IO client swap-in** `P2+` `P0` `S`
- [x] `realtime.js` internals replaced; `QueueContext` call sites unchanged (validates the abstraction was worth building)

---

## Epic N — Security Hardening (Phase 2)

**SH-N1 — Server-side input validation** `P2` `P0` `M`
- [x] Schema validation on every mutating endpoint, rejects unknown/malformed fields

**SH-N2 — Security headers & CORS** `P2` `P0` `S`
- [x] `helmet` applied; CORS allow-list set to the deployed frontend origin only

**SH-N3 — Rate limiting on auth endpoints** `P2` `P0` `S`
- [x] `express-rate-limit` on login/register

**SH-N4 — Audit log for admin mutations** `P2` `P1` `M`
*Traces to: FR-B17 (SRS.md §3.8)*
- [x] Admin edits to master data logged with actorId + timestamp (SECURITY.md §7)

**SH-N5 — QR/public-display PII review** `P2+` `P0` `S`
*Traces to: FR-B14, FR-B15 (SRS.md §3.5)*
- [x] Manual review pass confirming no PII leaks into QR payload or Live Display, before each deploy/demo

**SH-N6 — Security test suite** `P2` `P1` `L`
*Traces to: NFR-6 (SRS.md §5)*
- [x] Implements SECURITY.md §10 checklist as automated tests where feasible

**SH-N7 — OWASP-mapped review pass** `P2+` `P1` `M`
*New ticket, surfaced by SECURITY.md §13.*
- [x] Walk through SECURITY.md §13's risk table item by item against the actual implementation
- [x] `npm audit` run clean (or findings consciously documented, per SECURITY.md §14)
- [x] Confirm no secret is committed to git history (`.env` in `.gitignore` from first commit)
- [x] Confirm `helmet` and explicit CORS allow-list are active in the deployed instance, not just local dev

---

## Epic O — Backend Migration (Phase 2)

**SH-O1 — Mongoose schemas for all entities** `P2` `P0` `L`
- [x] All entities from PRD §8 modeled with correct relationships (ARCHITECTURE.md §5.4)

**SH-O2 — Express route/controller/service scaffolding** `P2` `P0` `M`
- [x] Layered structure per ARCHITECTURE.md §5.1, no business logic in controllers

**SH-O3 — Replace mock `services/api/*` bodies with axios calls** `P2` `P0` `L`
- [x] Function signatures unchanged; only implementation swapped
- [x] Every screen re-tested against real API responses

**SH-O4 — Analytics endpoints backed by real QueueEvent data** `P2+` `P1` `M`
- [x] Charts in Epic K read from `/api/admin/analytics/*` instead of mock aggregation

**SH-O5 — Deployment: frontend + backend + Atlas** `P2` `P0` `M`
- [x] Free-tier deploy configurations ready (`render.yaml`, `frontend/vercel.json`, `create-admin` script, CI workflow); ready to deploy on Atlas M0 + Render + Vercel

**SH-O6 — Remove mock store, keep seed scripts** `P2+` `P2` `S`
- [x] `mockStore/` gated strictly behind explicit `VITE_USE_MOCK=true` flag; real mode has zero silent fallback and uses MongoDB seed scripts

---

## Epic P — Testing & QA

**SH-P1 — Queue engine unit tests** `P1/P2` `P0` `M`
- [x] Token generation, ordering, and status transitions covered

**SH-P2 — Role permission tests** `P2` `P0` `L`
- [x] Every endpoint tested for allowed and denied roles (ties to SH-B5)

**SH-P3 — Concurrency test (Call Next race)** `P2` `P1` `M`
- [x] Confirms SH-G6's atomic guard actually prevents double-processing

**SH-P4 — Cross-browser/responsive pass** `P1` `P1` `M`
- [ ] Patient screens verified at 375px width (FRONTEND_SPEC.md §11)

**SH-P5 — End-to-end demo script test** `P1/P2` `P0` `M`
- [x] Full walkthrough — patient books, receptionist checks in a walk-in, doctor runs both through the queue, admin views analytics — automated in Playwright (`e2e/golden-path.spec.js`)

---

## Fix Plan Changelog (`fix/working-product`)

- **Phase 0 (`F-01`..`F-03`):** Unified single database on MongoDB (Mongoose), removed Neon/`pg`, added honest 503 `/api/health`, idempotent seed with 5 linked doctors and `Asia/Kolkata` timezone helpers.
- **Phase 1 (`S-01`..`S-12`):** Segmented authorized Socket.IO rooms (`staff:doctor`, `doctor`, `live`, `user`), `ownership.middleware.js` doctor scoping, atomic transitions & partial unique indexes for duplicate bookings and single active patient (D5), D4 recall to `CHECKED_IN`, DB-checked minimal JWT claims, secure random-secret `isWalkIn` accounts, IST dates, ReDoS-safe search, audit completeness, PII/priority stripping on public payloads.
- **Phase 2 (`B-01`..`B-06`):** Automatic no-show sweeper + `/no-show` endpoint, Settings API (`GET`/`PUT /api/admin/settings`), Admin Patients + QueueEvents audit endpoints, real computed analytics + 7-day trends, pagination support on list endpoints.
- **Phase 3 (`FE-01`..`FE-09`):** Gated mock mode behind `VITE_USE_MOCK=true`, removed silent fallbacks and demo auto-login, normalized real backend response shapes, routed all admin/reception/live-display pages through APIs, reconnectable Socket.IO auth lifecycle, explicit `/queue/:doctorId/<action>` URLs, friendly error mapping, and `ServerStatusBanner`.
- **Phase 4 (`T-01`..`T-03`):** Real `node:test` + Supertest + `mongodb-memory-server` + `socket.io-client` suite (`backend/tests/app.test.js`), Playwright Golden Path E2E spec (`e2e/golden-path.spec.js`), and GitHub Actions CI (`.github/workflows/ci.yml`).
- **Phase 5 (`D-01`..`D-05`):** Added `render.yaml`, `frontend/vercel.json`, `frontend/.env.example`, `backend/scripts/createAdmin.js`, and updated `README.md`.

---

## Optional — Epic Q: ML Wait-Time Prediction (Phase 8, stretch only)

**SH-Q1 — Historical data export** `P8` `P2` `M`
- [ ] QueueEvent history exportable in a format usable for training

**SH-Q2 — Baseline linear regression model** `P8` `P2` `L`
- [ ] Trained on doctor/department/day/time/patients-ahead features, evaluated against MVP formula's accuracy

**SH-Q3 — Random forest comparison** `P8` `P2` `L`
- [ ] Compared against linear baseline; only wired into the UI if it's a clear improvement

---

## Summary Counts

| Epic | Tickets | P0 count |
|---|---|---|
| A — Foundation & Design System | 5 | 4 |
| B — Auth & Roles | 7 | 5 |
| C — Public Pages | 4 | 2 |
| D — Patient: Find & Book | 5 | 3 |
| E — Patient: Live Queue & QR | 5 | 4 |
| F — Patient: Notifications/History/Feedback | 4 | 1 |
| G — Doctor: Queue Operations | 6 | 5 |
| H — Doctor: Schedule & History | 3 | 0 |
| I — Receptionist | 5 | 3 |
| J — Admin: Master Data | 5 | 1 |
| K — Admin: Analytics | 4 | 1 |
| L — Queue Engine Core | 5 | 3 |
| M — Real-Time Layer | 3 | 2 |
| N — Security Hardening | 7 | 4 |
| O — Backend Migration | 6 | 4 |
| P — Testing & QA | 5 | 3 |
| Q — ML (optional) | 3 | 0 |

*(Epic B's new ticket, SH-B7, is P1 — included in the ticket count above but doesn't change the P0 count.)*

**Suggested build order for a solo/small-team student timeline:** A → B1 → C → D/E (patient flows) → G (doctor flows) → I (receptionist) → L (queue engine, in parallel with D/E/G since they depend on it) → J/K (admin) → M1 (realtime abstraction) → P1/P4/P5 (test the Phase 1 prototype end-to-end) → then B2–B6, N, O (Phase 2 backend) → Q only if time remains.
