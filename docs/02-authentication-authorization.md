# Module 2 — Authentication & Authorization

Status: **DRAFT — awaiting approval**. No code written yet.

## 1. Requirement Analysis

Scope: email/password signup (Employee-only) and login, JWT access + refresh tokens, remember-me, forgot/reset/change password, account lockout after repeated failed attempts, database-driven roles and permissions, single bootstrap Admin account, role-based route protection reusable by every future module.

Out of scope for this module (deferred to their own later modules per the fixed sequence):
- Full user CRUD/listing/search UI → **Employee Directory**
- Department assignment UI → **Department Management**
- Real email delivery → **Notifications**
- Activity Log query/filter/report UI → **Activity Logs** (this module adds the write path only, see §6)

## 2. Dependencies on Module 1

Reuses as-is: `env` config, `logger` (Winston), `connectDB`, `ApiError`, `apiResponse`, `asyncHandler`, `errorHandler`, `notFoundHandler`, rate limiter pattern, Express app pipeline. No changes to Module 1 files except mounting new routes in `src/routes/index.ts` and adding `req.user` typing.

All required npm packages (`bcrypt`, `jsonwebtoken`, `cookie-parser`, `express-validator`) are already installed from Module 1. No new dependencies.

## 3. Database Schema

### 3.1 Role collection (database-driven RBAC)

```
Role {
  _id: ObjectId
  name: string            // unique, lowercase slug e.g. "admin", "asset_manager", "department_head", "employee"
  displayName: string     // e.g. "Asset Manager"
  permissions: string[]   // permission keys, e.g. "assets:create", "users:manage_roles"
  isSystemRole: boolean   // true for the 4 seeded roles — blocks deletion, allows Admin to still edit their permissions
  status: "active" | "inactive"
  isDeleted: boolean
  createdAt, updatedAt: Date
  createdBy, updatedBy: ObjectId | null (ref User)
}
```

Permission keys are free-form strings owned by whichever module introduces the capability (e.g. Asset Management will later add `assets:create`, `assets:transfer`). Module 2 seeds only the auth/user-management keys that exist today:
`users:manage_roles`, `users:view_directory` (placeholder for Module 5), `auth:admin_override`.
Admin's seeded permission set is `["*"]` (wildcard = all permissions, checked first in the authorize middleware). Every future module's architecture doc will document the new permission keys it adds and which of the 4 default roles get them — the Role documents are editable via Admin UI later, so this is a starting default, not a hardcoded rule.

### 3.2 User collection

```
User {
  _id: ObjectId
  firstName: string
  lastName: string
  email: string                 // unique, lowercase, indexed
  passwordHash: string
  role: ObjectId                // ref Role — defaults to "employee" role id at signup
  department: ObjectId | null   // ref Department — nullable until Module 4 exists
  isActive: boolean              // Admin can deactivate without deleting
  failedLoginAttempts: number    // default 0
  lockUntil: Date | null         // set when attempts exceed threshold
  refreshTokenVersion: number    // default 0; incremented to invalidate all outstanding refresh tokens
  passwordResetTokenHash: string | null
  passwordResetExpires: Date | null
  lastLoginAt: Date | null
  status: "active" | "inactive" | "suspended"
  isDeleted: boolean
  createdAt, updatedAt: Date
  createdBy, updatedBy: ObjectId | null
}
```

Password is never returned by any query (`select: false` on `passwordHash`, `passwordResetTokenHash`).

### 3.3 ActivityLog collection (write path only — see §6)

```
ActivityLog {
  _id: ObjectId
  actor: ObjectId | null   // ref User; null for anonymous/failed-login-unknown-email
  action: string           // "auth.login" | "auth.logout" | "auth.login_failed" | "auth.account_locked" |
                            // "auth.signup" | "auth.password_changed" | "auth.password_reset"
  targetType: string        // "User"
  targetId: ObjectId | null
  metadata: Record<string, unknown>   // ip, userAgent, email attempted, etc.
  createdAt: Date
}
```

No `updatedAt`/soft-delete — activity logs are append-only and immutable.

## 4. API Design

Base path: `/api/v1/auth`

| Method | Route | Auth | Purpose |
|---|---|---|---|
| POST | `/signup` | public | Create Employee account |
| POST | `/login` | public | Email+password login, sets refresh cookie, returns access token |
| POST | `/refresh` | refresh cookie | Issues new access token |
| POST | `/logout` | authenticated | Clears refresh cookie |
| POST | `/logout-all` | authenticated | Bumps `refreshTokenVersion`, invalidates every session |
| GET | `/me` | authenticated | Current user profile + role + permissions |
| POST | `/forgot-password` | public | Generates reset token (stubbed delivery, see below) |
| POST | `/reset-password` | public | Consumes reset token, sets new password |
| POST | `/change-password` | authenticated | Current password → new password |
| PATCH | `/users/:id/role` | Admin only (`users:manage_roles`) | Reassign a user's role |

All responses use Module 1's envelope: `{ success, message, data, errors, pagination? }`.

### Forgot Password delivery (per your decision)

`/forgot-password` always responds `200 { message: "If that email exists, a reset link has been generated." }` regardless of whether the email exists (prevents user enumeration). In non-production, the raw reset token/link is included in `data.resetLink` and also written via `logger.info`. In production, the field is omitted — real delivery becomes a TODO wired up when the Notifications module (with its own email dependency, subject to your approval then) is built.

## 5. Token Design

- **Access token** (JWT, `JWT_ACCESS_SECRET`, 15 min): payload `{ sub: userId, roleId, roleName, permissions[] }`. Returned in the JSON response body; the frontend keeps it in memory (React context), never `localStorage`. Sent as `Authorization: Bearer <token>`.
- **Refresh token** (JWT, `JWT_REFRESH_SECRET`, 7d normal / 30d if `rememberMe`): payload `{ sub: userId, ver: refreshTokenVersion }`. Set as an `HttpOnly`, `SameSite=Lax`, `Secure` (prod only) cookie, scoped to `path=/api/v1/auth`. Never exposed to JS.
- Refresh flow is **versioned, not rotated**: each refresh reuses the same refresh token until it expires; `change-password`, `logout-all`, and Admin-forced role changes bump `refreshTokenVersion`, instantly invalidating every outstanding refresh token for that user. Plain `logout` just clears the cookie (documented tradeoff — a stolen refresh token remains valid until its own expiry unless a version-bumping action happens; acceptable for this scale, revisit with rotation + reuse-detection if compliance later requires it).
- `requirePermission(key)` middleware checks the JWT's embedded `permissions` array (`"*"` short-circuits as Admin). This means a permission change by Admin takes effect for a given user only after their access token expires/refreshes (≤15 min staleness) — documented, standard JWT tradeoff.

## 6. Middleware & Cross-Cutting Additions

- `middleware/authenticate.ts` — verifies `Authorization: Bearer`, attaches `req.user = { id, roleId, roleName, permissions }`, 401 on missing/invalid/expired.
- `middleware/authorize.ts` — `requirePermission(key)` and `requireRole(...names)` factories, 403 on mismatch.
- `middleware/accountLock` logic lives inside `auth.service.ts` (not separate middleware — it's a state check during login, not a request-gate).
- `services/activityLog.service.ts` — `recordActivity({ actor, action, targetType, targetId, metadata })`, fire-and-forget (logs its own errors, never throws into the request path). Called from `auth.service.ts` for every auth event listed in §3.3. The later **Activity Logs module** adds `GET /api/v1/activity-logs` (filterable, paginated) reading this same collection — no schema migration needed then.
- Stricter rate limiter on `/login`, `/forgot-password`, `/signup` (e.g. 10 requests / 15 min per IP) layered on top of Module 1's global limiter.

## 7. Backend Folder Additions

```
backend/src/
├── models/
│   ├── Role.model.ts
│   ├── User.model.ts
│   └── ActivityLog.model.ts
├── services/
│   ├── auth.service.ts        # business logic: signup, login, lockout, tokens, password reset
│   ├── token.service.ts       # sign/verify access & refresh JWTs
│   └── activityLog.service.ts
├── controllers/
│   └── auth.controller.ts     # thin: parse req, call service, shape response
├── routes/
│   └── auth.routes.ts
├── middleware/
│   ├── authenticate.ts
│   └── authorize.ts
├── validators/
│   └── auth.validator.ts      # express-validator chains per endpoint
├── constants/
│   ├── roles.ts               # seeded role names + default permission sets
│   └── permissions.ts         # permission key constants
├── types/
│   └── express.d.ts           # augments Express.Request with `user`
└── scripts/
    └── seed.ts                # idempotent: seeds 4 roles + the single bootstrap Admin from env
```

New env vars: `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_FIRST_NAME`, `ADMIN_LAST_NAME` (consumed only by `seed.ts`, never by the running app).

## 8. Frontend Folder Additions

```
frontend/src/
├── contexts/
│   └── AuthContext.tsx        # holds { user, accessToken, isLoading }, login/logout/refresh methods
├── hooks/
│   └── useAuth.ts
├── services/
│   └── auth.service.ts        # axios calls; response interceptor: on 401 → call /refresh once → retry original request
├── validators/
│   └── auth.schema.ts         # zod schemas for RHF (login/signup/forgot/reset/change password)
├── pages/auth/
│   ├── LoginPage.tsx
│   ├── SignupPage.tsx
│   ├── ForgotPasswordPage.tsx
│   ├── ResetPasswordPage.tsx
│   └── ChangePasswordPage.tsx
├── routes/
│   ├── ProtectedRoute.tsx     # redirects to /login if no user
│   ├── PublicOnlyRoute.tsx    # redirects logged-in users away from /login,/signup
│   └── AppRoutes.tsx          # replaces the inline <Routes> in App.tsx
└── types/
    └── auth.types.ts
```

`apiClient` (Axios instance from Module 1) gets a request interceptor to attach the in-memory access token, and a response interceptor for the 401→refresh→retry flow described above.

## 9. Validation Rules (express-validator + Zod mirrors)

- `email`: valid email, normalized lowercase, max 254 chars.
- `password`: min 8 chars, at least one letter and one number (both signup and reset/change).
- `firstName`/`lastName`: 1–50 chars, required.
- `rememberMe`: boolean, optional, default false.
- Role reassignment: `roleId` must reference an existing, non-deleted, active Role document.

## 10. Security Considerations

- Passwords hashed with bcrypt, cost factor from `BCRYPT_SALT_ROUNDS` (default 10).
- Generic, non-enumerating error messages on `/login` ("Invalid email or password") and `/forgot-password` (always 200).
- Account lockout: `ACCOUNT_LOCK_MAX_ATTEMPTS` (default 5) failed attempts → lock for `ACCOUNT_LOCK_DURATION_MINUTES` (default 15); attempts counter resets on any successful login.
- Refresh token cookie: `HttpOnly`, `Secure` in production, `SameSite=Lax`, path-scoped to `/api/v1/auth`.
- Reset tokens: cryptographically random (32 bytes), stored only as a SHA-256 hash + expiry (30 min) — never stored in plaintext, same pattern as passwords.
- Every auth failure/lockout/signup/login/logout/password-change/reset writes an `ActivityLog` entry (§3.3, §6).
- Stacked rate limiting on brute-forceable endpoints (§6).

## 11. Testing Strategy

- **Unit** (`tests/unit/auth.service.test.ts`): password hashing round-trip, token sign/verify, lockout threshold math, refresh-version invalidation logic — mocked Mongoose model.
- **Integration** (`tests/integration/auth.routes.test.ts`, supertest + in-memory Mongo via `mongodb-memory-server`): signup happy path + duplicate email; login happy path, wrong password, lockout after N attempts, locked-account rejection; refresh happy path, expired/invalid refresh; forgot/reset password full loop; change password + confirms old refresh tokens rejected after; role reassignment by Admin vs 403 for non-Admin.
- All new dev dependency needed: `mongodb-memory-server` (test-only, not part of the fixed runtime stack) — flagging this now so it's an explicit, approved addition rather than a silent one.

## 12. Integration Plan

1. Add `Role`/`User`/`ActivityLog` models.
2. Add `seed.ts`, run once (`npm run seed`) to create the 4 roles + bootstrap Admin.
3. Add services → controllers → routes → mount under `/api/v1/auth` in `routes/index.ts`.
4. Add `authenticate`/`authorize` middleware, exported for reuse by every future module's routes.
5. Frontend: AuthContext + interceptors wired at the root (`main.tsx`/`App.tsx`), auth pages, protected/public route wrappers.
6. `SystemStatusPage` from Module 1 stays as-is at `/` for ops visibility; real app entry becomes `/login` → `/dashboard` (dashboard itself is a later module — for now, a minimal placeholder authenticated page proves the guard works).

## 13. Future Dependencies (for later modules to be aware of)

- Employee Directory (Module 5) will extend `User` with more profile fields and add list/search/CRUD endpoints — no schema-breaking changes anticipated.
- Department Management (Module 4) will populate `User.department`.
- Notifications module will add real email delivery, replacing the forgot-password stub.
- Activity Logs module will add the read/query API + UI over the `ActivityLog` collection this module writes to.
- Role management (creating custom roles beyond the 4 seeded ones, editing permission sets via UI) — Module 2 only guarantees the schema and enforcement supports it; the Admin UI for it can land alongside Employee Directory or as part of a later "Organization Setup" screen.
