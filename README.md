# IndiraMitra (SakhiSetu Platform) — SHG Digital Governance & Financial Ledger

> **Notice:** Independent digital governance, financial management, and operational prototype using synthetic demo datasets (`Mock/Sandbox Mode` for external connectors). Not an official Government of Telangana, LokOS, SERP, or MEPMA portal.

## Monorepo Architecture

The repository contains three standalone TypeScript/Next.js/NestJS applications plus canonical shared contracts, Prisma schema/migrations, infrastructure configs, scripts, and documentation:

```text
sakhi-setu/
├── frontend/                  # IndiraMitra Member Mobile PWA & Field Officer App (Next.js 15, port 3000)
├── backend/                   # NestJS 10 API, Prisma ORM, Contracts, Scripts & Docs (port 4000)
│   ├── contracts/             # Canonical shared types, Zod validation schemas, RBAC permissions
│   ├── prisma/                # MySQL/MariaDB schema, migrations & synthetic seeders
│   ├── infrastructure/        # Docker Compose & Nginx hardening configs
│   ├── scripts/               # Env setup, DB backup/restore & dry-run reconciliation scripts
│   └── docs/                  # Architecture, DB ERD/design, financial workflows & security docs
└── admin/                     # Standalone Administrative Command Centre (Next.js 15, port 3001)
    └── docs/                  # System-wide runbook, build progress & known limitations
```

## Quick Local Setup

1. Ensure MySQL/MariaDB is running on `localhost:3306`.
2. Initialize environment files safely from `.env.example` templates:
   ```bash
   node backend/scripts/init-env.mjs
   ```
   Or copy `backend/.env.example` -> `backend/.env`, `frontend/.env.example` -> `frontend/.env.local`, and `admin/.env.example` -> `admin/.env.local`.
3. Install dependencies independently per package and generate Prisma Client:
   ```bash
   cd backend && npm install && npm run db:generate && npm run db:migrate && npm run db:seed
   cd ../frontend && npm install
   cd ../admin && npm install
   ```
4. Run services in separate terminals:
   - API (`http://localhost:4000/api/v1`): `cd backend && npm run dev`
   - Member & Field PWA (`http://localhost:3000`): `cd frontend && npm run dev`
   - Admin Console (`http://localhost:3001`): `cd admin && npm run dev`

## Further Documentation

- [System Overview & Seeded Demo Accounts](admin/docs/README.md)
- [Frontend Guide (`@sakhisetu/frontend`)](frontend/README.md)
- [Backend Guide (`@sakhisetu/backend`)](backend/README.md)
- [Admin Guide (`@sakhisetu/admin`)](admin/README.md)
- [Architecture & Financial Workflows](backend/docs/ARCHITECTURE.md)
