# SakhiSetu — Three-Folder Architecture

> **Important Notice:** SakhiSetu is an independent digital governance, financial management, and operational integration prototype. It is **not** an officially approved Government of Telangana application or an authorized replacement for LokOS, SERP, or MEPMA. All external government/banking connectors run in configurable **Mock/Sandbox Mode** and all preloaded datasets use clearly labelled synthetic demo data.

## Project Structure

SakhiSetu is organized strictly into **three primary application directories**:

```text
sakhi-setu/
├── frontend/   # Member PWA & Field Officer Workspace (Next.js 15, port 3000)
├── backend/    # NestJS API, Prisma Schema & Contracts, Ledger Engine & Docs (port 4000)
└── admin/      # Independent Administrative Command Centre (Next.js 15, port 3001)
```

1. **[frontend/](frontend/README.md) (`@sakhisetu/frontend`, Port `3000`) — Member PWA & Field Officer App:**
   - Mobile-first Member PWA (`/member/*`) with bottom tab bar, digital savings passbook & verifiable receipts, separated principal/interest EMI schedule, payments, meetings, schemes, business P&L, training, grievances, notifications, DPDP profile, Telugu (`తెలుగు`) & English localization, and PWA offline shell.
   - Offline-capable Field Officer PWA (`/field`) with device-UUID offline queue and sync conflict resolution.
2. **[backend/](backend/README.md) (`@sakhisetu/backend`, Port `4000`) — API, Prisma & Shared Contracts:**
   - NestJS 10 Modular Monolith (`/api/v1/*`, Swagger `/api/docs`), Prisma ORM 5 + MariaDB/MySQL schema (`93` tables), double-entry accounting & ledger reconciliation engine, historical migration tools, Argon2id + JWT/refresh-token rotation, AES-256-GCM PII encryption, canonical validation/types/RBAC contracts (`backend/contracts/`), infrastructure configs (`backend/infrastructure/`), database scripts (`backend/scripts/`), and technical docs (`backend/docs/`).
3. **[admin/](admin/README.md) (`@sakhisetu/admin`, Port `3001`) — Standalone Admin Command Centre:**
   - Independent desktop-first governance application (`/admin/*`) for State, District, Mandal, Village, Finance, Loan, Scheme, and Audit administrators with live KPIs, geographic scope isolation, maker-checker approvals, reconciliation console, CSV MIS exports, and sandbox integration monitoring.

## Quick Local Setup (Windows + XAMPP)

1. Ensure XAMPP `mysql` service is running (`localhost:3006` -> MySQL on `localhost:3306`).
2. Copy `.env.example` or run the environment initializer:
   ```bash
   node backend/scripts/init-env.mjs
   ```
3. Install workspace dependencies and generate Prisma client:
   ```bash
   npm install
   npm run db:generate
   ```
4. Apply Prisma migrations and seed synthetic Telangana demo data (for fresh databases):
   ```bash
   npm run db:migrate
   npm run db:seed
   ```
5. Start all three applications together (`backend:4000`, `frontend:3000`, `admin:3001`):
   ```bash
   npm run dev
   ```
   Or start each application independently:
   ```bash
   npm run dev:backend    # http://localhost:4000/api/v1 (Swagger: /api/docs)
   npm run dev:frontend   # http://localhost:3000 (Member PWA & Field Officer)
   npm run dev:admin      # http://localhost:3001 (Admin Command Centre)
   ```

## Seeded Demo Credentials (Password for all: `SakhiDemo@2026!`)

| Role | Username | Portal / Geographic Scope |
|---|---|---|
| Super Admin | `superadmin` | `admin` (`:3001/admin`, Statewide Demo Scope) |
| State Admin | `state_admin` | `admin` (`:3001/admin`, Statewide Demo Scope) |
| District Admin (Warangal) | `dist_warangal` | `admin` (`:3001/admin`, Warangal Demo District Only) |
| District Admin (Nalgonda) | `dist_nalgonda` | `admin` (`:3001/admin`, Nalgonda Demo District Only) |
| Mandal Admin (Narsampet) | `mandal_narsampet` | `admin` (`:3001/admin`, Narsampet Demo Mandal Only) |
| Village Coordinator | `village_coord` | `admin` (`:3001/admin`, Madikonda Demo Village Only) |
| Finance Admin | `finance_admin` | `admin` (`:3001/admin/savings`, `:3001/admin/payments`) |
| Loan Admin | `loan_admin` | `admin` (`:3001/admin/loans`, `:3001/admin/emi`) |
| Scheme Admin | `scheme_admin` | `admin` (`:3001/admin/schemes`) |
| Audit Admin | `audit_admin` | `admin` (`:3001/admin/audit`) |
| Field Officer | `field_officer1` | `frontend` (`:3000/field`, Assigned Warangal SHGs) |
| SHG President | `member_lakshmi` | `frontend` (`:3000/member`, Sneha Mahila Sangham Demo) |
| SHG Treasurer | `member_padma` | `frontend` (`:3000/member`, Sneha Mahila Sangham Demo) |
| SHG Member | `member_kavitha` | `frontend` (`:3000/member`, Kiranmai Mahila Sangham Demo) |

## Verification & Testing Commands

```bash
npm run typecheck
npm run lint
npm run build
npm test
npm run test:backend:e2e
npm run test:e2e:frontend
npm run test:e2e:admin
```

## Documentation Index

- [Architecture Guide](backend/docs/ARCHITECTURE.md)
- [Database Design](backend/docs/DATABASE_DESIGN.md) | [ERD](backend/docs/DATABASE_ERD.md) | [Data Dictionary](backend/docs/DATA_DICTIONARY.md)
- [API Documentation](backend/docs/API_DOCUMENTATION.md)
- [User Roles & Permissions](backend/docs/USER_ROLES.md)
- [Financial Workflows](docs/FINANCIAL_WORKFLOWS.md)
- [Security & Privacy](docs/SECURITY.md)
- [Deployment Guide](docs/DEPLOYMENT.md) | [Backup & Restore](docs/BACKUP_RESTORE.md)
- [Testing Guide](docs/TESTING.md)
- [Build Progress](BUILD_PROGRESS.md) | [Known Limitations](KNOWN_LIMITATIONS.md)
