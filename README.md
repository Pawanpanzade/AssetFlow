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
- Cross-cutting: Dashboard KPIs + charts, in-app Notifications, Activity Log audit trail, global search.
- Bootstrap Admin (local dev): `admin@assetflow.local` / `AssetFlow@Admin123`.

Login at http://localhost:5173/login once both servers are running.
