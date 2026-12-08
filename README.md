# AssetFlow — Enterprise Asset & Resource Management ERP

Enterprise-grade ERP for managing departments, employees, roles, assets, allocations, transfers, resource bookings, maintenance, audits, notifications, reports, and activity logs.

## Stack

- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS v4, shadcn/ui, React Router DOM, React Hook Form, Zod, Axios, TanStack Query, Recharts, Lucide Icons
- **Backend**: Node.js, Express.js, TypeScript, MongoDB (Mongoose), JWT Auth, bcrypt, Multer, csv-parser, Helmet, Morgan, CORS, Winston, Express Validator

## Project Structure

```
oddoo 2026/
├── backend/     independent Express + TypeScript API
├── frontend/    independent React + Vite SPA
└── docs/        architecture specs per module
```

## Prerequisites

- Node.js 20+
- MongoDB running locally (`mongodb://127.0.0.1:27017`) — installed as a Windows service by default

## Running locally

**Backend** (http://localhost:5000):
```
cd backend
npm install
npm run dev
```

**Frontend** (http://localhost:5173):
```
cd frontend
npm install
npm run dev
```

**Frontend and backend together** (from the repository root):
```
npm install
npm run dev
```

The root development command starts the backend on port `5000` and the
frontend on port `5173` in one terminal. MongoDB must still be running first.

Copy `.env.example` to `.env` in each project before first run.

## Module Development Sequence

Project Initialization → Authentication & Authorization → Roles & Permissions → Department Management → Employee Directory → Asset Categories → Asset Management → Asset Allocation → Transfer Management → Asset Returns → Resource Booking → Maintenance Management → Audit Management → Dashboard & Reports → Notifications → Activity Logs → Final Integration.

Each module's architecture (FRS, schema, API design, security, testing plan) is documented in `docs/` before implementation and requires approval before code generation.

## Status

**All 17 modules implemented and verified end-to-end.** Modules 1–2 went through the full architecture-doc-and-approval process (see `docs/`); from Module 3 onward the build proceeded module-by-module without a written FRS per module, per explicit user direction.

- Auth & RBAC: JWT access/refresh, HttpOnly refresh cookie, account lockout, forgot/reset/change password, database-driven roles & permissions, bootstrap Admin.
- Org setup: Departments, Employee Directory, Roles & Permissions admin UI.
- Assets: Categories, Asset CRUD, auto-generated tags (`AF-000001…`), QR codes, CSV bulk import with per-row validation report.
- Lifecycle workflows: Allocation, Transfer (request/approve), Return (request/approve with condition), Maintenance (request → approve → in-progress → resolved), Resource Booking (overlap-safe time slots), Audit Cycles (assign → verify → close).
- Shared approvals: Department Head → Asset Manager sequencing, Admin reassignment/escalation/cancellation, immutable approval history, and employee-to-employee borrowing with owner consent, handover, return, and overdue processing.
- Cross-cutting: Dashboard KPIs + charts, in-app Notifications, Activity Log audit trail, global search.
- Bootstrap Admin (local dev): `admin@assetflow.local` / `admin123`.

### Workflow prerequisites

- Local standalone MongoDB is supported. Critical workflows use MongoDB transactions automatically when `MONGO_URI` points to a replica set or MongoDB deployment that supports transactions; standalone local MongoDB runs the same workflow without transaction wrapping and logs a warning.
- Optional email delivery is disabled unless `SMTP_HOST` and `SMTP_FROM` are configured. In-app notifications remain enabled either way. Configure `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, and `SMTP_PASSWORD` when authentication is required.
- The server processes queued email retries and overdue borrowings periodically while it is running. For multi-instance or restart-safe scheduling, move these workers to a persistent job runner.

Login at http://localhost:5173/login once both servers are running.

For a presentation dataset, run `cd backend; npm run seed-demo` and follow
[the demo-data guide](./docs/demo-data.md). After adding or updating backend
routes, rebuild and restart the backend so the running server loads the latest
route registry:

```powershell
cd backend
npm run build
npm start
```

If `npm start` reports that port `5000` is already in use, do not start a
second backend. The existing process is usually already serving the API. Check
it with `Invoke-WebRequest http://localhost:5000/api/v1/health` in
PowerShell, or stop the specific process shown by
`Get-NetTCPConnection -LocalPort 5000 -State Listen` before restarting.
