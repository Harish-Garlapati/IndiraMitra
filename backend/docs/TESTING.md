# SakhiSetu Testing Strategy & Acceptance Verification

## Test Layers
1. **Financial Math & Backend Unit Tests (`backend/src/**/*.spec.ts`):**
   - Verifies exact integer-paise arithmetic, balanced EMI schedule generation, `Fees -> Interest -> Principal` repayment allocation, security controls, webhook verification, and ledger reconciliation logic.
   - Run from `backend/`: `npm test`
2. **Backend E2E Workflow Suites (`backend/test/*.e2e-spec.ts`):**
   - Executes Workflows A–I and Phase 4A–4E financial/security E2E checks against NestJS + disposable MariaDB:
     - Auth, RBAC, Refresh Rotation & Reuse Revocation (Workflow A)
     - SHG Registration, Members, Maker-Checker Verification (Workflow B)
     - Savings Collections, Receipts, Idempotency, Duplicate Prevention & Non-Destructive Reversals (Workflow C)
     - Full Loan Application -> Approval -> Disbursement -> EMI Schedule -> Payoff Auto-Closure (Workflow D)
     - Payments Pending Verification, Webhook Confirmation, Duplicate Rejection & Unmatched Exception (Workflow E)
     - Meetings & Grievances Lifecycle (Workflows F & G)
     - Geographic Scope Isolation across District/Mandal/Cross-Region (Workflow H)
     - Offline Sync Duplicate & Conflict Queue Handling (Workflow I)
   - Run from `backend/`: `npm run test:e2e`
3. **Frontend PWA & Field Officer UI Tests (`frontend/tests/`):**
   - Vitest unit tests from `frontend/`: `npm test`
   - Playwright mobile & Field PWA tests from `frontend/` (with API running): `npm run test:e2e` (or `node frontend/scripts/run-e2e.mjs`)
4. **Admin Command Centre Tests (`admin/tests/`):**
   - Vitest unit tests from `admin/`: `npm test`
   - Playwright Admin desktop & security suite from `admin/` (with API running): `npm run test:e2e` (or `node admin/scripts/run-e2e.mjs`)
