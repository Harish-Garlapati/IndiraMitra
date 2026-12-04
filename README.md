# SakhiSetu — SHG Digital Governance, Financial Management & Integration Platform

> **Important Notice:** SakhiSetu is an independent digital governance, financial management, and operational integration prototype. It is **not** an officially approved Government of Telangana application or an authorized replacement for LokOS, SERP, or MEPMA. All external government/banking connectors run in configurable **Mock/Sandbox Mode** and all preloaded datasets use clearly labelled synthetic demo data.

## Key Capabilities

1. **Member Application (`/member/*` — Mobile-First PWA):**
   - Home Dashboard, My SHG, Digital Savings Passbook & Verifiable Receipts, Loans & Separated Principal/Interest EMI Schedule, Payments, Meetings/Attendance/Resolutions, Government Schemes Catalogue, SHG Business & Marketplace P&L, Training & Certificates, Grievances, Notifications, and Masked Profile with DPDP Consent.
2. **Field Officer Workspace (`/field` — Offline-Capable PWA):**
   - Assigned villages/SHGs, field visit logging & checklists, offline collection queue with device-generated `clientEventUuid` & timestamps, duplicate protection, and Sync Conflict resolution queue.
3. **Administrative Command Centre (`/admin/*` — Desktop-First Governance Suite):**
   - 23 dedicated governance views with live MariaDB KPIs, Recharts analytics, cascading geography filters (`State → District → Mandal → Panchayat/Village/ULB → SHG → Member`), Maker-Checker verification & loan approvals, double-entry savings accounting with non-destructive reversals, automated payment reconciliation & exception queue, CSV MIS exports, audit log monitoring, and external integration adapter hub.

## Tech Stack

- **Frontend:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Radix UI, Lucide Icons, Recharts, React Hook Form, Zod, TanStack Query, Service Worker + Offline Queue.
- **Backend:** NestJS 10 (Modular Monolith), TypeScript, Prisma ORM 5, Swagger/OpenAPI (`/api/docs`), Argon2id password hashing, JWT + Refresh Token Rotation with reuse revocation, AES-256-GCM PII encryption, Helmet, Rate Limiting.
- **Database:** MySQL / MariaDB (`sakhi_setu`, `utf8mb4` via XAMPP locally; PostgreSQL-ready Prisma schema).

## Quick Local Setup (Windows + XAMPP)

1. Ensure XAMPP `mysql` service is running (`localhost:3306`).
2. Copy `.env.example` or run the environment initializer:
   ```bash
   node scripts/init-env.mjs
   ```
3. Install dependencies and build shared packages:
   ```bash
   npm install
   npm run build:packages
   ```
4. Apply Prisma migrations and seed synthetic Telangana demo data:
   ```bash
   npm run db:generate
   npm run db:migrate
   npm run db:seed
   ```
5. Start both API (`http://localhost:4000`) and Web (`http://localhost:3000`):
   ```bash
   npm run dev
   ```
   - **Swagger API Docs:** `http://localhost:4000/api/docs`
   - **Health Check:** `http://localhost:4000/api/v1/health`

## Seeded Demo Credentials (Password for all: `SakhiDemo@2026!`)

| Role | Username | Portal / Geographic Scope |
|---|---|---|
| Super Admin | `superadmin` | `/admin` (Statewide Demo Scope) |
| State Admin | `state_admin` | `/admin` (Statewide Demo Scope) |
| District Admin (Warangal) | `dist_warangal` | `/admin` (Warangal Demo District Only) |
| District Admin (Nalgonda) | `dist_nalgonda` | `/admin` (Nalgonda Demo District Only) |
| Mandal Admin (Narsampet) | `mandal_narsampet` | `/admin` (Narsampet Demo Mandal Only) |
| Village Coordinator | `village_coord` | `/admin` (Madikonda Demo Village Only) |
| Finance Admin | `finance_admin` | `/admin/savings`, `/admin/payments` |
| Loan Admin | `loan_admin` | `/admin/loans`, `/admin/emi` |
| Scheme Admin | `scheme_admin` | `/admin/schemes` |
| Audit Admin | `audit_admin` | `/admin/audit` |
| Field Officer | `field_officer1` | `/field` (Assigned Warangal SHGs) |
| SHG President | `member_lakshmi` | `/member` (Sneha Mahila Sangham Demo) |
| SHG Treasurer | `member_padma` | `/member` (Sneha Mahila Sangham Demo) |
| SHG Member | `member_kavitha` | `/member` (Kiranmai Mahila Sangham Demo) |

## Verification & Testing Commands

```bash
npm run typecheck
npm run lint
npm run build
npm run test --workspace=@sakhisetu/api
npm run test:e2e --workspace=@sakhisetu/api
npm run test:e2e --workspace=@sakhisetu/web
```

## Documentation Index

- [Architecture Guide](docs/ARCHITECTURE.md)
- [Database Design](docs/DATABASE_DESIGN.md) | [ERD](docs/DATABASE_ERD.md) | [Data Dictionary](docs/DATA_DICTIONARY.md)
- [API Documentation](docs/API_DOCUMENTATION.md)
- [User Roles & Permissions](docs/USER_ROLES.md)
- [Financial Workflows](docs/FINANCIAL_WORKFLOWS.md)
- [Security & Privacy](docs/SECURITY.md)
- [Deployment Guide](docs/DEPLOYMENT.md) | [Backup & Restore](docs/BACKUP_RESTORE.md)
- [Testing Guide](docs/TESTING.md)
- [Build Progress](BUILD_PROGRESS.md) | [Known Limitations](KNOWN_LIMITATIONS.md)
