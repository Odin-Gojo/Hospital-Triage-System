# Software Requirements Specification (SRS)
## Smart Hospital Patient Flow & Queue Management System

**Version:** 1.0
**Format:** IEEE 830-style
**Companion to:** PRD.md, ARCHITECTURE.md, SECURITY.md, FRONTEND_SPEC.md, TICKETS.md
**Last updated:** October 7, 2026

---

## 1. Introduction

### 1.1 Purpose

This document specifies the functional and non-functional requirements of the Smart Hospital Patient Flow & Queue Management System, covering both the already-built frontend prototype and the backend currently being implemented. It is written for whoever builds, reviews, or evaluates the system — including an academic evaluator, a future contributor, or an AI coding agent implementing the backend.

### 1.2 Scope

The system is a role-based web application that digitizes hospital queue management: patients obtain tokens (online or walk-in), track their live queue position, and receive turn notifications; doctors run their consultation queue; receptionists handle walk-in registration and check-in; admins manage master data and view analytics. It is explicitly a **patient-flow and queue-management tool**, not a clinical triage, diagnostic, billing, pharmacy, or EHR system, and is built and presented as a **student prototype**, not a production medical system (see PRD.md §2–§3 for full problem statement and goals).

### 1.3 Definitions, Acronyms, Abbreviations

| Term | Meaning |
|---|---|
| Token | A unique, sequential queue number issued to a patient for a doctor/date |
| Queue | The ordered set of appointments for one doctor on one date |
| QueueEvent | An immutable record of a single queue state transition, used for audit and analytics |
| RBAC | Role-Based Access Control |
| JWT | JSON Web Token, used for stateless authentication |
| MERN | MongoDB, Express, React, Node.js |
| PII | Personally Identifiable Information |
| SPA | Single-Page Application |
| MVP | Minimum Viable Product |

### 1.4 References

- PRD.md v2.0 — product requirements, functional requirements (FR-B series), non-functional requirements, migration contract
- ARCHITECTURE.md v2.0 — system design, module breakdown, schemas, API contract
- SECURITY.md v1.0 — RBAC matrix, data classification, auth/authorization design
- FRONTEND_SPEC.md v1.0 — design system, screen-by-screen UI specification
- TICKETS.md v1.0 — feature backlog, acceptance criteria
- FRONTEND_BUILD_BRIEF.md — the brief the Phase 1 frontend was actually built from

### 1.5 Document Overview

Section 2 describes the product at a high level. Section 3 states functional requirements as numbered "shall" statements. Section 4 covers external interfaces. Section 5 covers non-functional requirements. Section 6 specifies key use cases in detail. Section 7 summarizes data requirements. Section 8 presents system models (state diagram, use case overview). Section 9 is a requirements traceability matrix back to the PRD, Architecture, and Tickets documents.

---

## 2. Overall Description

### 2.1 Product Perspective

The system is a new, self-contained product — not an add-on to an existing hospital system. It consists of a React single-page frontend (built) and a Node.js/Express/MongoDB backend (in progress), connected by a REST API and a Socket.IO real-time channel. Full component and deployment architecture is in ARCHITECTURE.md.

### 2.2 Product Functions (Summary)

- Patient self-registration, doctor discovery, online token booking, live queue tracking, QR token, notifications, history, feedback.
- Doctor queue operations: call next, skip, start/complete consultation, schedule management.
- Receptionist walk-in registration, token generation, check-in, multi-queue monitoring.
- Admin master-data management (hospitals, departments, doctors), analytics dashboards.
- System-level: real-time queue broadcast, wait-time estimation, audit logging, role-based access control.

### 2.3 User Classes and Characteristics

| User Class | Technical proficiency | Primary device | Key characteristic |
|---|---|---|---|
| Patient | Low–medium, general public | Phone (primarily), sometimes desktop | Often waiting in person, possibly anxious; needs clarity over detail |
| Doctor | Medium | Desktop/tablet at a consult station | Needs minimal-click operation during active consultation hours |
| Receptionist | Medium | Desktop at a front-desk workstation | Needs speed — registering a walk-in is a repeated, time-pressured task |
| Admin | Medium–high | Desktop | Needs oversight and configuration control, used less frequently than other roles |

### 2.4 Operating Environment

- **Client:** any evergreen desktop or mobile browser (Chrome, Safari, Firefox, Edge) — no native app.
- **Server:** Node.js runtime on Render (free tier) or equivalent.
- **Database:** MongoDB Atlas (free M0 tier).
- **Network:** standard internet connectivity; the system assumes no specialized hospital network integration.

### 2.5 Design and Implementation Constraints

- Must run entirely on free-tier infrastructure (ARCHITECTURE.md §9) — no paid services.
- Must preserve the existing frontend's component and service-layer contracts (PRD.md §19) — the backend adapts to the frontend's existing shape, not the reverse.
- Must not claim or imply regulatory healthcare compliance (SECURITY.md §1, §11).
- Must not implement clinical decision-making, triage severity scoring, or diagnostic logic of any kind.

### 2.6 Assumptions and Dependencies

- Assumes patients have access to a smartphone or desktop browser to view their token/QR; no SMS-only fallback is in scope.
- Assumes one doctor consults one patient at a time (no multi-room/multi-patient-per-doctor concurrency model).
- Depends on MongoDB Atlas, Render/Vercel/Netlify, and their free-tier availability and behavior (including Render's idle sleep, noted in PRD.md §18).
- Assumes reasonably accurate clock synchronization between client and server for wait-time and timestamp display (no explicit clock-skew handling is in scope).

---

## 3. System Features / Functional Requirements

Each requirement is a "shall" statement, grouped by module, with an ID for traceability (§9). Backend-specific requirements reuse the `FR-B##` IDs already defined in PRD.md §17 for consistency; this SRS adds frontend-facing and cross-cutting requirements as `FR-F##` and `FR-S##`.

### 3.1 Authentication & Account Management

| ID | Requirement |
|---|---|
| FR-F1 | The system shall provide a registration form for patients capturing name, email, phone, and password. |
| FR-F2 | The system shall provide a login form and, on success, route the user to the dashboard matching their role. |
| FR-B1 | The system shall allow a patient to register and log in; passwords stored only as bcrypt hashes. (PRD §17) |
| FR-B2 | The system shall issue a JWT on login containing only `userId`, `role`, `iat`, `exp`. (PRD §17) |
| FR-B5 | The system shall allow only `admin` accounts to create `doctor`/`receptionist`/`admin` accounts. (PRD §17) |
| FR-S1 | The system shall never display, log, or transmit a plaintext password or password hash to any client. |

### 3.2 Patient: Find & Book

| ID | Requirement |
|---|---|
| FR-F3 | The system shall allow any visitor (authenticated or not) to search and filter doctors by department and hospital. |
| FR-F4 | The system shall display a doctor's available slots on their profile page, derived from their configured schedule. |
| FR-F5 | The system shall require an explicit confirmation step before finalizing a token booking (no silent auto-book). |
| FR-B6 | The system shall generate a unique, sequential token number per doctor per date on booking or walk-in registration. (PRD §17) |
| FR-B7 | The system shall prevent a patient from holding two active (non-terminal-status) tokens for the same doctor on the same date. (PRD §17) |
| FR-F6 | The system shall display the booked token, assigned doctor, and room (if set) on a confirmation screen immediately after booking. |

### 3.3 Queue Engine (Core)

| ID | Requirement |
|---|---|
| FR-B8 | The system shall transition appointment status only along the paths `WAITING → CHECKED_IN → CALLED → IN_PROGRESS → COMPLETED`, with branches to `SKIPPED`, `CANCELLED`, and `NO_SHOW`; any other transition shall be rejected. (PRD §17, §6.1) |
| FR-B9 | The system shall process "Call Next" as an atomic, conditional operation such that two concurrent requests cannot both succeed against the same appointment. (PRD §17) |
| FR-B10 | The system shall record a QueueEvent for every status transition, including actor, previous status, new status, and timestamp. (PRD §17) |
| FR-B13 | The system shall compute estimated wait as a range (minimum/maximum), never a single precise value. (PRD §17) |
| FR-B20 | The system shall support a doctor-paused queue state that preserves all existing appointment state rather than clearing it. (PRD §17) |
| FR-S2 | The system shall support a staff-settable "priority" flag on a token that affects ordering, explicitly presented in the UI as a demo/operational convenience and never as a clinical triage indicator. |

### 3.4 Real-Time Updates & Notifications

| ID | Requirement |
|---|---|
| FR-B11 | The system shall broadcast a `QUEUE_UPDATED` event to all clients subscribed to a doctor's queue whenever that queue's state changes. (PRD §17) |
| FR-B12 | The system shall send a `NOTIFICATION` event to a patient when their patients-ahead count drops below the configured threshold, and when they are called. (PRD §17) |
| FR-F7 | The system shall update a patient's Live Queue screen without requiring a manual page refresh. |
| FR-F8 | The system shall visually and textually distinguish the "Called" state from all other states on any screen showing a token. |
| FR-F9 | The system shall display a "reconnecting" state on the Live Queue screen if the real-time channel disconnects, rather than silently freezing. |

### 3.5 QR Token & Public Live Display

| ID | Requirement |
|---|---|
| FR-B14 | The system shall encode only a non-guessable appointment reference in the QR payload — never patient name, phone, or any PII. (PRD §17) |
| FR-B15 | The system shall exclude all patient-identifying fields from any public (unauthenticated) endpoint, including the Live Display feed. (PRD §17) |
| FR-F10 | The system shall render a QR code on the patient's QR Token screen large enough to be scanned at arm's length. |
| FR-F11 | The public Live Display shall show only department, doctor, currently-serving token number, and a waiting count. |

### 3.6 Doctor Operations

| ID | Requirement |
|---|---|
| FR-F12 | The system shall provide a doctor dashboard showing today's queue count and a preview of the next patient. |
| FR-F13 | The system shall provide Call Next, Skip, Start Consultation, and Complete Consultation as explicit, unambiguous controls on the doctor's queue screen. |
| FR-F14 | The system shall require explicit confirmation before marking a consultation complete. |
| FR-F15 | The system shall allow a doctor to configure weekly availability windows that affect patient-visible booking slots. |

### 3.7 Receptionist Operations

| ID | Requirement |
|---|---|
| FR-F16 | The system shall allow a receptionist to search for an existing patient by name or phone before creating a new patient record, and shall surface likely duplicates rather than silently creating a new record. |
| FR-F17 | The system shall allow a receptionist to generate a walk-in token that joins the same queue as online-booked tokens for the same doctor/date. |
| FR-F18 | The system shall allow a receptionist to check in a patient by searching name, phone, or token number. |
| FR-F19 | The system shall provide a queue-monitor view showing multiple doctors' queues simultaneously, in a read-mostly layout. |

### 3.8 Admin Operations

| ID | Requirement |
|---|---|
| FR-F20 | The system shall provide CRUD management screens for hospitals, departments, and doctors, restricted to the admin role. |
| FR-B17 | The system shall log every admin mutation to master data (hospital/department/doctor) with actor and timestamp. (PRD §17) |
| FR-B19 | The system shall expose analytics aggregates (wait time, no-show rate, peak hours, utilization) computed from persisted data, not hardcoded values. (PRD §17) |
| FR-F21 | The system shall allow an admin to configure the "approaching turn" notification threshold and default average consultation time. |

### 3.9 Access Control (Cross-Cutting)

| ID | Requirement |
|---|---|
| FR-B3 | The system shall reject any request with a missing, invalid, or expired JWT on a protected route. (PRD §17) |
| FR-B4 | The system shall prevent any role from accessing another role's restricted endpoints, enforced server-side regardless of client-sent role claims. (PRD §17) |
| FR-B16 | The system shall scope every patient-facing query to the requester's own `patientId` and every doctor-facing queue query to the requester's own linked `doctorId`, enforced server-side. (PRD §17) |
| FR-B18 | The system shall validate every request body against a schema before it reaches business logic, rejecting unknown or malformed fields. (PRD §17) |

Full role × action permission matrix is defined in SECURITY.md §4.1 and is incorporated here by reference rather than duplicated.

---

## 4. External Interface Requirements

### 4.1 User Interfaces

Full design system, screen inventory, and per-screen state requirements are specified in FRONTEND_SPEC.md and are incorporated by reference. Summary constraints relevant to requirements traceability:

- All patient-facing screens shall be usable at a 375px viewport width without horizontal scrolling (FRONTEND_SPEC.md §11).
- All status indicators shall pair color with a text label (never color-only), per FRONTEND_SPEC.md §7.
- Every list/table view shall define loading, empty, and error states, not only the populated state.

### 4.2 Hardware Interfaces

None required. An optional camera may be used client-side by staff to scan a patient's QR code via the browser's camera API; no dedicated scanning hardware is required or assumed.

### 4.3 Software Interfaces

| Interface | Purpose |
|---|---|
| MongoDB Atlas | Persistent data store, accessed via Mongoose ODM |
| Socket.IO | Real-time bidirectional events between server and connected clients |
| `qrcode` (npm) | QR code generation for tokens |
| Recharts | Client-side chart rendering for admin analytics |
| `bcrypt`, `jsonwebtoken` (npm) | Password hashing and JWT issuance/verification |

### 4.4 Communication Interfaces

- All client-server HTTP communication occurs over HTTPS.
- Real-time updates occur over a WebSocket connection (Socket.IO), authenticated per ARCHITECTURE.md §14.
- The REST API follows the request/response envelope and status-code conventions defined in ARCHITECTURE.md §12.

---

## 5. Non-Functional Requirements

Restated from PRD.md §18 with explicit, testable acceptance criteria where possible.

| ID | Category | Requirement | Acceptance Criterion |
|---|---|---|---|
| NFR-1 | Performance | Queue-state-changing requests shall complete and broadcast within normal operating conditions | Observed round-trip (click → UI reflects change on a second client) under ~2 seconds in manual testing |
| NFR-2 | Real-time latency | Socket.IO updates shall reach subscribed clients promptly | No manual refresh required to see a queue change; update visible within ~1-2 seconds |
| NFR-3 | Availability | No formal SLA; free-tier cold starts are acceptable | A documented, known behavior — not treated as a defect in evaluation |
| NFR-4 | Scalability | Must handle demo-scale concurrency | System remains responsive with a handful of simultaneous doctor queues and tens of concurrent patient connections |
| NFR-5 | Data integrity | No two actors shall successfully complete conflicting transitions on the same appointment | Verified by the concurrency test in ARCHITECTURE.md §15 |
| NFR-6 | Security | Server-side enforcement of auth, RBAC, and row-level scoping is mandatory | Verified against SECURITY.md §10 checklist |
| NFR-7 | Maintainability | Business logic shall not reside in controllers | Verified by code review against ARCHITECTURE.md §5.1/§11 layering |
| NFR-8 | Portability/Cost | Entire system must run on free hosting/DB tiers | No paid service required to deploy or demo, per ARCHITECTURE.md §9 |
| NFR-9 | Auditability | Every queue transition and admin mutation must be reconstructable after the fact | QueueEvent/AuditLog entries exist for 100% of transitions/mutations in testing |
| NFR-10 | Compatibility | Backend responses must match the already-built frontend's expected data shapes | No frontend component requires modification during backend integration, per PRD.md §19 |
| NFR-11 | Accessibility | WCAG AA contrast and keyboard operability on all interactive elements | Verified against FRONTEND_SPEC.md §7 and the QA checklist in §11 |
| NFR-12 | Usability | A receptionist can register and check in a walk-in patient quickly | Under 30 seconds in manual timing, per PRD.md §14 |

---

## 6. Use Case Specifications

### UC-1: Patient Books a Token Online

- **Actor:** Patient
- **Preconditions:** Patient is registered and logged in.
- **Main Flow:**
  1. Patient searches for a doctor by department/hospital.
  2. Patient opens the doctor's profile and selects an available slot.
  3. Patient confirms the booking.
  4. System assigns the next sequential token for that doctor/date (FR-B6).
  5. System displays the Token Confirmation screen with the token and a QR code link.
- **Alternate Flow (slot taken):** If the slot was booked by another patient between selection and confirmation, the system returns a 409 conflict (ARCHITECTURE.md §12) and the frontend offers alternative slots rather than a bare error.
- **Postconditions:** A new Appointment exists in `WAITING` status; a QueueEvent is recorded.

### UC-2: Doctor Calls Next Patient

- **Actor:** Doctor
- **Preconditions:** Doctor is logged in; at least one appointment in `CHECKED_IN` status exists in their queue.
- **Main Flow:**
  1. Doctor opens Today's Queue.
  2. Doctor clicks "Call Next."
  3. System atomically transitions the next eligible `CHECKED_IN` appointment to `CALLED` (FR-B9).
  4. System records a QueueEvent and broadcasts `QUEUE_UPDATED` (FR-B10, FR-B11).
  5. The called patient's client receives a `NOTIFICATION` event and the Live Queue screen reflects the new status immediately (FR-F7, FR-F8).
- **Alternate Flow (race):** If two Call Next requests arrive concurrently, only one succeeds; the other receives a 409 and the doctor UI refreshes to the actual current state rather than erroring destructively.
- **Postconditions:** One appointment is in `CALLED` status; all subscribed clients reflect the updated queue.

### UC-3: Receptionist Registers a Walk-in Patient

- **Actor:** Receptionist
- **Preconditions:** Receptionist is logged in.
- **Main Flow:**
  1. Receptionist searches for the patient by name/phone.
  2. If no match, receptionist registers a new patient record (FR-F16).
  3. Receptionist selects a department/doctor and generates a token (FR-F17).
  4. Receptionist checks the patient in.
  5. The walk-in token joins the same queue and ordering as online bookings for that doctor/date.
- **Postconditions:** A new Appointment exists in `CHECKED_IN` status, visible identically to online bookings in the doctor's queue.

### UC-4: Admin Edits a Doctor Record

- **Actor:** Admin
- **Preconditions:** Admin is logged in.
- **Main Flow:**
  1. Admin opens the Doctors management screen.
  2. Admin edits a doctor's department, qualification, or status.
  3. System validates and persists the change (FR-B18).
  4. System logs the mutation with actor and timestamp (FR-B17).
- **Postconditions:** Doctor record updated; AuditLog entry created.

### UC-5: Patient Tracks Live Queue Position

- **Actor:** Patient
- **Preconditions:** Patient has a `WAITING` or `CHECKED_IN` token.
- **Main Flow:**
  1. Patient opens the Live Queue screen.
  2. Client subscribes to the relevant doctor's queue room (ARCHITECTURE.md §14).
  3. Screen displays current position, currently-serving token, and estimated wait range (FR-B13).
  4. As other patients are called/completed, the screen updates in real time without a manual refresh (FR-F7).
  5. When the patient's own token is called, the screen visibly changes state and a notification is sent (FR-F8, FR-B12).
- **Postconditions:** None (read-only use case) — patient remains informed throughout their wait.

---

## 7. Data Requirements

Full entity-relationship model and concrete Mongoose schemas are specified in ARCHITECTURE.md §5.4 and §11, and are incorporated by reference rather than duplicated here. Summary of entities: `User`, `Hospital`, `Department`, `Doctor`, `DoctorSchedule`, `Appointment`, `Queue`, `QueueEvent`, `Consultation`, `Notification`, `Feedback`, `AuditLog`.

Data retention: QueueEvent and AuditLog records are retained indefinitely for the life of the prototype (no automated purge is in scope); this is acceptable given the free-tier 512MB storage ceiling and the demo-scale data volumes expected (ARCHITECTURE.md §9).

---

## 8. System Models

### 8.1 Appointment State Model

```mermaid
stateDiagram-v2
    [*] --> WAITING: booked online
    [*] --> CHECKED_IN: walk-in registered
    WAITING --> CHECKED_IN: patient checks in
    WAITING --> CANCELLED: patient/staff cancels
    CHECKED_IN --> CALLED: doctor calls next
    CHECKED_IN --> CANCELLED: patient/staff cancels
    CALLED --> IN_PROGRESS: doctor starts consultation
    CALLED --> SKIPPED: doctor skips
    CALLED --> NO_SHOW: grace period elapses
    SKIPPED --> CHECKED_IN: doctor recalls (re-enters pool)
    IN_PROGRESS --> COMPLETED: doctor completes
    COMPLETED --> [*]
    CANCELLED --> [*]
    NO_SHOW --> [*]
```

### 8.2 Use Case Overview

```mermaid
flowchart TB
    Patient((Patient)) --> UC1[Book Token]
    Patient --> UC5[Track Live Queue]
    Patient --> UC6[View History/Feedback]
    Doctor((Doctor)) --> UC2[Call Next / Run Queue]
    Doctor --> UC7[Manage Schedule]
    Receptionist((Receptionist)) --> UC3[Register Walk-in]
    Receptionist --> UC8[Check-in Patient]
    Admin((Admin)) --> UC4[Manage Master Data]
    Admin --> UC9[View Analytics]
```

Detailed sequence-level interaction diagrams for the booking and call-next flows are provided in ARCHITECTURE.md §4 and are not duplicated here.

---

## 9. Requirements Traceability Matrix

| Requirement ID | PRD.md | ARCHITECTURE.md | SECURITY.md | TICKETS.md |
|---|---|---|---|---|
| FR-B1–B5 (Auth) | §17 | §5.6, §13, §14 | §3 | Epic B |
| FR-B6–B9, B13, B20 (Queue Engine) | §17, §6 | §5.4, §5.5, §11 | §4.2 | Epic G, L |
| FR-B10, B17 (Audit) | §17 | §11 (AuditLog) | §7 | Epic N |
| FR-B11–B12 (Real-time) | §17 | §5.3, §14 | — | Epic M |
| FR-B14–B15 (QR/Public display) | §17, §6.4 | §12 | §5.1, §5.2 | Epic E, C |
| FR-B16, B18 (Access/Validation) | §17 | §12 | §4.2, §6 | Epic B, N |
| FR-B19 (Analytics) | §17 | §5.1 | — | Epic K |
| FR-F1–F21 (Frontend behaviors) | §7 (screens) | §3 | — | Epics A, C–K |
| NFR-1–12 | §18 | §15, §16 | §8 | Epic P |

This table is the pivot point for any future audit of "does requirement X actually exist in the build": each row names exactly where the requirement is defined (here), where it's architected, where its security posture is defined (if applicable), and which ticket(s) implement it.

---

## 10. Appendix: Glossary

See §1.3 for core terminology. Role names, status values, and entity field names used throughout this document are authoritative and frozen per the Migration Contract in PRD.md §19 — they must not be renamed or reinterpreted during implementation.
