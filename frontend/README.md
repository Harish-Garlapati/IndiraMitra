# SakhiSetu Frontend (`@sakhisetu/frontend`)

SHG Member Mobile-First PWA and Offline-Capable Field Officer application (port `3000`).

## Contents

- `app/` — Landing overview (`/`), Member & Field Sign-In (`/login`), Member PWA routes (`/member`, `/member/[section]`), Field Officer workspace (`/field`)
- `features/member/` — Mobile-first SHG Member PWA experience, sections, modals, and metric helpers
- `features/field/` — Field Officer offline visit logging and sync queue panels
- `components/` — Design system UI primitives (`components/ui/`) and Field shell (`components/shell/`)
- `lib/` & `services/` & `hooks/` — API fetch client, auth context, bilingual `en`/`te` translations, React Query hooks, and offline collection queue
- `public/` — PWA manifest, icons (`192`, `512`, `maskable`, Apple touch), offline fallback page, and Service Worker (`sw.js`)
- `tests/` — Vitest unit tests (`tests/unit/`) and Playwright E2E specs (`tests/e2e/`)

## Setup & Scripts

Run from inside `frontend/`:

```bash
cp .env.example .env.local   # Or copy public env vars from .env.example
npm install                  # Standalone dependency install (creates package-lock.json & node_modules)
npm run dev                  # Next.js dev server on http://localhost:3000
npm run build                # Production Next.js build
npm run start                # Next.js production server on port 3000
npm run typecheck            # TypeScript check
npm run lint                 # ESLint check
npm test                     # Vitest unit tests
npm run test:e2e             # Playwright suite (requires backend + frontend running)
npm run test:e2e:full        # Auto-starts backend & frontend and runs Playwright E2E
```
