# SakhiSetu Admin Command Centre (`@sakhisetu/admin`)

Independent desktop-first Next.js 15 Administrative Command Centre application (port `3001`).

## Contents

- `app/` — Root redirect to `/admin`, dedicated Admin Sign-In (`/login`), and modular governance routes (`/admin`, `/admin/[section]`)
- `features/admin/` — State/District/Mandal/Village/Finance/Loan/Scheme/Audit command dashboards, SHG & Member registries, Savings & Reversals ledger, Loans & EMI portfolio, Payments & Reconciliation engine, Maker-Checker approvals, CSV MIS analytics, Audit Trail, System Settings, and Mock/Sandbox Integration monitor
- `components/` — Design system UI primitives (`components/ui/`) and Administrative Shell (`components/shell/`)
- `lib/` & `services/` & `hooks/` — Typed Backend API client, Admin auth session handling, bilingual `en`/`te` localization, and React Query hooks
- `docs/` — Project-wide overview (`README.md`), build log (`BUILD_PROGRESS.md`), and known limitations (`KNOWN_LIMITATIONS.md`)
- `tests/` — Vitest unit tests (`tests/unit/`) and Playwright Admin E2E suite (`tests/e2e/admin-command-centre.spec.ts`)

## Setup & Scripts

Run from inside `admin/`:

```bash
cp .env.example .env.local   # Configure public API & portal URLs
npm install                  # Standalone dependency install (creates package-lock.json & node_modules)
npm run dev                  # Next.js dev server on http://localhost:3001
npm run build                # Production Next.js build
npm run start                # Next.js production server on port 3001
npm run typecheck            # TypeScript check
npm run lint                 # ESLint check
npm test                     # Vitest unit tests
npm run test:e2e             # Playwright suite (requires backend + admin running)
npm run test:e2e:full        # Auto-starts backend & admin and runs Playwright E2E
```
