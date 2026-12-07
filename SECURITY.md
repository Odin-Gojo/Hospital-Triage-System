# Security & Access Control Document
## Smart Hospital Patient Flow & Queue Management System

**Version:** 2.0 (Full-Stack Build)
**Companion to:** PRD.md (v2.0), ARCHITECTURE.md (v2.0), SRS.md
**Last updated:** October 7, 2026

> **Changelog from v1.0:** v1.0 specified the security *design* for a backend that didn't exist yet, written as "Phase 2 will enforce this." That backend is now being built. §1–§9 are unchanged in substance — the design held up — but language has been updated from future tense to present/implementation tense, and §12–§15 are new: concrete middleware implementation patterns, a password/session policy, an OWASP-mapped checklist, and a lightweight incident-response note.

---

## 1. Purpose & Posture

This document defines who can see what, who can do what, and how the system protects patient data. It applies from Phase 1 (mock data) onward, so access rules are designed correctly from day one rather than bolted on later.

**Stated posture:** this system is presented as a **prototype / student project**, not a production clinical system. It follows real security practice (this isn't an excuse to be sloppy), but it does **not** claim compliance with any healthcare regulatory framework (HIPAA, DPDP, etc.). If this were ever deployed for real patients, it would need a formal compliance review first — that is explicitly out of scope here.

---

## 2. Roles & Trust Levels

| Role | Trust level | Can authenticate as |
|---|---|---|
| **Anonymous / Public** | None | Nobody — no login |
| **Patient** | Self-service | Only themselves |
| **Doctor** | Staff | Themselves, scoped to their own queue/patients |
| **Receptionist** | Staff | Themselves, scoped to front-desk operations |
| **Admin** | Elevated staff | Themselves, with cross-entity visibility |

No role can escalate itself. Role is assigned at account creation (patients self-register as `patient`; staff accounts are created by an admin — staff should never be able to self-register as `doctor`/`receptionist`/`admin`).

---

## 3. Authentication

| Concern | Approach |
|---|---|
| Password storage | `bcrypt` hash, never stored or logged in plaintext |
| Session | JWT, short expiry (e.g. 1-2 hours) + refresh flow, or a longer-lived httpOnly cookie if the deployment target supports it |
| Failed logins | Rate-limit login attempts per account/IP to blunt brute force (a simple in-memory or Mongo-backed counter is enough at this scale) |
| Token contents | `userId`, `role`, `iat`/`exp` only — never PII, never password hash |
| Logout | Client discards token; if using cookies, server clears it |
| Staff account creation | Only admin can create `doctor`/`receptionist`/`admin` accounts — no public signup for these roles |

**Status:** the frontend's mock login (a token-like object with `userId`/`role` in `AuthContext`) was deliberately shaped to mirror a real JWT payload. Implementing real auth now means the backend issues that same shape for real — `AuthContext` and every component reading the current user require no changes (PRD.md §19, Migration Contract).

---

## 4. Authorization Model (RBAC)

Authorization is enforced **server-side only** — anything checked client-side (hiding a button, route guards) is UX convenience, never a security boundary. A patient who edits `localStorage` to claim `role: admin` must be rejected by the API regardless of what the UI shows them. This maps directly to FR-B4 and FR-B16 (PRD.md §17 / SRS.md §3.9).

### 4.1 Endpoint-Level Permissions

| Action | Patient | Doctor | Receptionist | Admin |
|---|:---:|:---:|:---:|:---:|
| Book own token | ✅ | ❌ | ❌ | ❌ |
| Cancel own token | ✅ | ❌ | ❌ | ❌ |
| View own appointments/history | ✅ | ❌ | ❌ | ❌ |
| Register walk-in patient | ❌ | ❌ | ✅ | ✅ |
| Generate token (walk-in) | ❌ | ❌ | ✅ | ✅ |
| Check-in patient | ❌ | ❌ | ✅ | ✅ |
| View doctor's queue (own) | ❌ | ✅ (own only) | ✅ (any, monitor-only) | ✅ (any) |
| Call Next / Skip / Complete | ❌ | ✅ (own queue only) | ❌ | ❌ |
| View patient medical/appointment history | ❌ (own only, see §4.2) | ✅ (own patients only) | ❌ | ✅ |
| Manage hospitals/departments/doctors | ❌ | ❌ | ❌ | ✅ |
| View analytics | ❌ | ❌ (own stats only, optional) | ❌ | ✅ |
| Submit feedback | ✅ (own completed appointments) | ❌ | ❌ | ❌ |
| View feedback | ❌ | ✅ (own, optional) | ❌ | ✅ |

### 4.2 Row-Level Scoping (beyond role — *which* records)

Role alone isn't enough — most endpoints also need to scope by *ownership*:

- **Patient** endpoints filter by `patientId == currentUser.id` server-side. A patient must never be able to fetch another patient's appointment by guessing an ID.
- **Doctor** endpoints filter by `doctorId == currentUser.linkedDoctorId`. A doctor sees only their own queue and their own patients' appointment details — not another doctor's queue contents.
- **Receptionist** can create/check-in tokens for any patient but should not see full patient history beyond what's needed to register/check them in.
- **Admin** is the only role with cross-entity read access, and even admin actions that mutate data (editing a doctor, deleting a department) should be logged (see §7).

This is enforced as a query-level filter in the service layer (§5.3/5.5 of ARCHITECTURE.md), not as a post-fetch filter in the controller — never fetch broad data and filter it in application code where a bug could leak it.

---

## 5. Data Classification & Handling

| Data | Sensitivity | Who sees it | Where it must NOT appear |
|---|---|---|---|
| Patient name, phone, email | Sensitive PII | Patient (self), assigned doctor, receptionist, admin | Public live display, QR payload |
| Token number, queue position | Low sensitivity (operational) | Anyone with the token/appointment reference; shown publicly in aggregate | — |
| Appointment/consultation notes | Sensitive | Patient (self), assigned doctor, admin (for audit only) | Receptionist view, public display, QR payload |
| Password hash | Secret | Nobody — never returned by any API response | Everywhere in responses/logs |
| JWT | Secret (session credential) | Client only, transmitted over HTTPS | Logs, URLs (query strings) |
| QueueEvent log | Internal/audit | Admin | Public display |
| Feedback (rating/comment) | Sensitive-ish | Patient (own), doctor (own, optional), admin | Public display |

### 5.1 QR Token Payload

The QR code must encode **only** a non-guessable appointment/token reference (e.g. a UUID or signed token) — never patient name, phone, condition, or any other PII. Anyone scanning or intercepting the QR should learn nothing except "this maps to some appointment," and even that lookup should require an authenticated staff session server-side.

### 5.2 Public Live Display

The public queue board (§9 of PRD) shows department, doctor, currently-serving token number, and a waiting count. It must **never** show patient names, phone numbers, or any identifying detail — token numbers only.

---

## 6. Input Validation & Injection Defense

- All request bodies validated server-side against a schema (e.g. a validation library) before touching the database — reject unknown/malformed fields rather than silently dropping them.
- Mongoose schemas provide a first layer of type safety; validation middleware is a second, earlier layer that also gives cleaner error messages.
- No raw string concatenation into queries — Mongoose's query builder avoids the classic injection patterns by default; avoid `$where` and any raw-JS query operators on user input.
- File/image upload (if ever added, e.g. doctor profile photos) — validate MIME type and size server-side, never trust the client-reported type.

---

## 7. Auditability

Every queue state transition already produces a `QueueEvent` (see ARCHITECTURE.md §5.5) — this doubles as a security audit trail:

- Who (`actorId`) did what (`eventType`) to which appointment, when.
- Sufficient to answer "who called/skipped/cancelled this token and when" after the fact.
- Admin mutations to master data (hospitals, departments, doctors) should similarly be logged with `actorId` + timestamp, even at minimal effort (a simple `AuditLog` collection: `actorId, action, targetType, targetId, timestamp`).

This is cheap to add now and expensive to retrofit later — included from the backend's first cut of the schema (`AuditLog`, ARCHITECTURE.md §11).

---

## 8. Transport & Infrastructure Security

| Concern | Approach |
|---|---|
| Transport | HTTPS everywhere (Vercel/Render provide this by default on their free tiers — no extra cost or config) |
| Secrets | `.env` file locally, platform secret manager in deployment — never committed to git (`.gitignore` from day one) |
| HTTP headers | Use `helmet` (Express middleware) for sane default security headers with near-zero setup |
| CORS | Explicit allow-list of the deployed frontend origin(s) — not a wildcard `*`, especially once auth cookies/tokens are involved |
| Rate limiting | Basic per-IP rate limit on auth endpoints (`express-rate-limit` is free and simple) to blunt brute-force/credential stuffing |
| Dependency hygiene | `npm audit` periodically; keep dependencies reasonably current |

---

## 9. Privacy Principles (Plain-Language Summary)

1. A patient sees their own data — nobody else's.
2. A doctor sees the patients on their own queue — not another doctor's patients.
3. A receptionist can move patients through the queue without needing to see their full history.
4. Only admin has a "see everything" view, and that access itself should be logged.
5. Nothing that identifies a patient appears anywhere public — not the live display, not the QR code, not any error message shown to an unauthenticated user.
6. The system is a prototype and is presented as one — it should never claim to be production-ready for real patient data without a real compliance and security review first.

---

## 10. Security Testing Checklist (maps to ARCHITECTURE.md §Testing)

- [ ] Role permission matrix (§4.1) has an automated test per role per endpoint — including the negative cases (patient hitting a doctor-only endpoint should get 403, not 200 with filtered data).
- [ ] Row-level scoping (§4.2) tested with two accounts of the same role (patient A cannot fetch patient B's appointment by ID).
- [ ] Auth: expired/invalid/missing JWT all rejected consistently.
- [ ] Duplicate/race "Call Next" cannot double-process a token (ties to the atomic-update design in ARCHITECTURE.md §5.5).
- [ ] Input validation rejects malformed/oversized/unexpected-field payloads.
- [ ] No endpoint ever returns a password hash, even nested in another object.
- [ ] Public live display and QR payload manually reviewed for accidental PII leakage before each demo/deploy.

---

## 11. Password & Session Policy (Concrete)

| Concern | Policy |
|---|---|
| Password minimum | At least 8 characters; enforced client-side (UX) and server-side (boundary) via the §6 validation layer |
| Hashing | `bcrypt`, cost factor 10-12 — high enough to be meaningfully slow, low enough to not noticeably delay login on free-tier compute |
| JWT expiry | 2 hours (`JWT_EXPIRES_IN`, ARCHITECTURE.md §13); no refresh-token flow in MVP scope — an expired session simply requires re-login, which is an acceptable UX tradeoff at this project's scale |
| JWT storage | `localStorage` is acceptable for this prototype's threat model (no XSS-sensitive third-party scripts are loaded); an httpOnly cookie is a reasonable upgrade but not required — document whichever is chosen as the actual Open Technical Decision it is (ARCHITECTURE.md §17) |
| Login rate limiting | `express-rate-limit`, e.g. 10 attempts per 15 minutes per IP on `/api/auth/login` |
| Account lockout | Not implemented — rate limiting is the chosen mitigation, since hard lockouts create their own denial-of-service surface and are overkill at this scale |

## 12. Authorization Middleware — Implementation Pattern

This is the concrete shape `middleware/auth.middleware.js` and `middleware/roleGuard.middleware.js` (ARCHITECTURE.md §11) should take, so every route applies the same pattern rather than reinventing checks per-controller:

```js
// Actual pattern enforced in backend/middleware/auth.middleware.js & ownership.middleware.js
async function requireAuth(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) return res.status(401).json(errorEnvelope('UNAUTHORIZED', 'Missing token'));
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET); // { userId, role, linkedDoctorId, iat, exp }
    const user = await User.findById(decoded.userId).select('status role linkedDoctorId');
    if (!user || user.status !== 'active') return res.status(401).json(errorEnvelope('UNAUTHORIZED', 'Inactive user'));
    req.user = { id: user._id.toString(), role: user.role, linkedDoctorId: user.linkedDoctorId?.toString() || null };
    next();
  } catch {
    return res.status(401).json(errorEnvelope('UNAUTHORIZED', 'Invalid or expired token'));
  }
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json(errorEnvelope('FORBIDDEN', 'Role not permitted'));
    }
    next();
  };
}

// Ownership guards (requireOwnQueue / requireOwnDoctorSchedule) enforce doctorId === req.user.linkedDoctorId,
// failing closed if linkedDoctorId is null. Walk-in accounts carry a random unrecoverable bcrypt secret + isWalkIn:true
// and cannot log in directly. Priority may only be assigned by reception/admin endpoints.
```

Route files compose these explicitly and visibly, e.g.:
```js
router.post('/queue/:doctorId/next', requireAuth, requireRole('doctor'), callNextController);
```
— so reading the route file alone tells you the full access policy for that endpoint, without needing to trace into the controller.

## 13. OWASP-Mapped Checklist

A lightweight pass against the categories most relevant to this system's actual attack surface (not a claim of full OWASP Top 10 coverage, which is out of scope per §16):

| Risk | Mitigation already specified |
|---|---|
| Broken access control | RBAC + row-level scoping, §4, enforced server-side only |
| Cryptographic failures | bcrypt for passwords, HTTPS everywhere, no secrets in client code (§3, §8) |
| Injection | Mongoose query builder (no raw string queries), schema validation at the route boundary (§6) |
| Insecure design | Atomic Call Next transition (§7, ARCHITECTURE.md §5.5), QueueEvent audit trail by design |
| Security misconfiguration | `helmet` defaults, explicit CORS allow-list, no wildcard origins (§8) |
| Identification/auth failures | JWT + rate-limited login (§3, §11 Password & Session Policy) |
| Software/data integrity failures | `npm audit` periodically (§8); no unsigned/unverified third-party code execution |
| Security logging failures | QueueEvent + AuditLog cover the operations that matter for this system (§7) |

## 14. Secrets & Dependency Hygiene

- No secret (JWT signing key, DB connection string) is ever committed to git — `.env` is in `.gitignore` from the first commit, and deployment secrets live only in the hosting platform's secret manager (Render/Vercel), per ARCHITECTURE.md §13.
- `npm audit` run periodically (e.g. before each deploy) — fix or consciously accept-and-document any high/critical finding, don't silently ignore.
- Dependencies kept reasonably current; no requirement to chase every release, but no multi-year-stale packages either.

## 15. Lightweight Incident Note

This is a student prototype with no real patient data, so a formal incident-response plan is out of scope (§16). The practical version: if a security issue is found during development (e.g. a role check missing on a route), it is treated as a **blocking bug**, not a backlog item — fixed before the next demo or deploy, and the fix is reflected back into the §4.1 permission matrix and §10 testing checklist so the same gap gets covered by a test going forward.

---

## 16. Explicitly Out of Scope

- Formal regulatory compliance (HIPAA, DPDP, or equivalent) — noted, not implemented.
- Penetration testing / third-party security audit.
- Multi-factor authentication (a reasonable "nice to have" if time allows, not required for MVP).
- Encryption at rest beyond what MongoDB Atlas provides by default.
