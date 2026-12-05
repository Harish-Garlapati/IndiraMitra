# SakhiSetu — Standalone Three-Folder Architecture

> **Important Notice:** SakhiSetu is an independent digital governance, financial management, and operational integration prototype. It is **not** an officially approved Government of Telangana application or an authorized replacement for LokOS, SERP, or MEPMA. All external government/banking connectors run in configurable **Mock/Sandbox Mode** and all preloaded datasets use clearly labelled synthetic demo data.

## Project Structure

The repository root contains strictly **three independent application directories**:

```text
sakhi-setu/
├── frontend/   # Member PWA & Field Officer Workspace (Next.js 15, port 3000)
├── backend/    # NestJS API, Prisma Schema, Contracts, Scripts & Docs (port 4000)
└── admin/      # Independent Administrative Command Centre (Next.js 15, port 3001)
```

1. **[frontend/](../../frontend/README.md) (`@sakhisetu/frontend`, Port `3000`) — Member PWA & Field Officer App**
   - Mobile-first Member PWA (`/member/*`), PWA icons/manifest/offline shell, and offline-capable Field Officer workspace (`/field`).
2. **[backend/](../../backend/README.md) (`@sakhisetu/backend`, Port `4000`) — API, Prisma, Contracts & Infrastructure**
   - NestJS 10 Modular Monolith (`/api/v1/*`, Swagger `/api/docs`), Prisma ORM 5 (`93` tables), canonical contracts (`backend/contracts/`), operational scripts (`backend/scripts/`), Docker/Nginx infrastructure (`backend/infrastructure/`), and backend technical docs (`backend/docs/`).
3. **[admin/](../README.md) (`@sakhisetu/admin`, Port `3001`) — Standalone Admin Command Centre**
   - Independent desktop-first governance application (`/admin/*`) for State, District, Mandal, Village, Finance, Loan, Scheme, and Audit administrators plus project-wide documentation (`admin/docs/`).

## Quick Local Setup (Independent Applications)

1. Ensure XAMPP `mysql` service is running (`localhost:3306`).
2. Initialize environment files inside `backend/`, `frontend/`, and `admin/`:
   ```bash
   node backend/scripts/init-env.mjs
   ```
   Or copy `.env.example` inside each folder (`backend/.env.example` -> `backend/.env`, `frontend/.env.example` -> `frontend/.env.local`, `admin/.env.example` -> `admin/.env.local`).
3. Install dependencies independently in each folder:
   ```bash
   cd backend && npm install && npm run db:generate
   cd ../frontend && npm install
   cd ../admin && npm install
   ```
4. Apply Prisma migrations and seed synthetic Telangana demo data (for fresh databases):
   ```bash
   cd backend
   npm run db:migrate
   npm run db:seed
   ```
5. Start each application independently in separate terminals:
   ```bash
   # Terminal 1 (API: http://localhost:4000/api/v1)
   cd backend && npm run dev

   # Terminal 2 (Member PWA & Field App: http://localhost:3000)
   cd frontend && npm run dev

   # Terminal 3 (Admin Command Centre: http://localhost:3001)
   cd admin && npm run dev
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

## Per-Application Verification & Testing

- **Backend (`cd backend`):** `npm run typecheck && npm run lint && npm run build && npm test && npm run test:e2e`
- **Frontend (`cd frontend`):** `npm run typecheck && npm run lint && npm run build && npm test && npm run test:e2e:full`
- **Admin (`cd admin`):** `npm run typecheck && npm run lint && npm run build && npm test && npm run test:e2e:full`

## Documentation Index

- [Architecture Guide](../../backend/docs/ARCHITECTURE.md)
- [Database Design](../../backend/docs/DATABASE_DESIGN.md) | [ERD](../../backend/docs/DATABASE_ERD.md) | [Data Dictionary](../../backend/docs/DATA_DICTIONARY.md)
- [API Documentation](../../backend/docs/API_DOCUMENTATION.md)
- [User Roles & Permissions](../../backend/docs/USER_ROLES.md)
- [Financial Workflows](../../backend/docs/FINANCIAL_WORKFLOWS.md)
- [Security & Privacy](../../backend/docs/SECURITY.md)
- [Deployment Guide](../../backend/docs/DEPLOYMENT.md) | [Backup & Restore](../../backend/docs/BACKUP_RESTORE.md)
- [Testing Guide](../../backend/docs/TESTING.md)
- [Build Progress](BUILD_PROGRESS.md) | [Known Limitations](KNOWN_LIMITATIONS.md)
