# SakhiSetu Backend (`@sakhisetu/backend`)

NestJS Modular Monolith API (port `4000`), Prisma ORM schema/migrations/seeders, canonical domain contracts, double-entry financial ledger & reconciliation engine, operational scripts, and architecture documentation.

## Contents

- `src/` — NestJS modules (Auth, Users, Geography, Organizations, SHGs, Members, Savings, Loans, Payments, Reconciliation, Meetings, Schemes, Businesses, Training, Grievances, Approvals, Reports, Notifications, Field Operations, Integrations, Audit, Settings, Health)
- `contracts/` — Canonical shared domain types (`shared-types/`), Zod validation schemas (`validation/`), and RBAC role/permission config (`config/`) consumed by Backend, Frontend, and Admin
- `prisma/` — MariaDB/MySQL schema (`schema.prisma`), seeders (`seed.ts`, `seeders/`)
- `test/` — Jest API integration & financial E2E suites
- `scripts/` — Environment initialization (`init-env.mjs`), DB backup/restore (`backup-db.*`, `restore-db.*`), historical dry-run reconciliation (`reconcile-dry-run.ts`)
- `infrastructure/` — Nginx reverse proxy config and SQL hardening proposals
- `docs/` — Architecture, DB design, ledger reconciliation, security, phase verification, and deployment runbooks

## Setup & Scripts

Run from inside `backend/`:

```bash
cp .env.example .env         # Configure local DB & secrets (or run node scripts/init-env.mjs)
npm install                  # Standalone dependency install (creates package-lock.json & node_modules)
npm run db:generate          # Generate Prisma Client into backend/node_modules
npm run dev                  # NestJS watch server on http://localhost:4000
npm run build                # Compiles NestJS & contracts to dist/
npm run start:prod           # Starts dist/src/main.js
npm run typecheck            # TypeScript check across src, contracts, prisma, test
npm run lint                 # ESLint check
npm test                     # Jest unit suites
npm run test:e2e             # Jest integration/E2E suites
```
