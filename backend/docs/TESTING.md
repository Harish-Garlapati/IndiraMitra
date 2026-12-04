# SakhiSetu Testing Strategy & Acceptance Verification

## Test Layers
1. **Financial Math Unit Tests (`apps/api/src/loans/loan-math.spec.ts`):**
   - Verifies exact integer-paise arithmetic, balanced EMI schedule generation, and `Fees -> Interest -> Principal` repayment allocation.
   - Run: `npm run test --workspace=@sakhisetu/api`
2. **Backend E2E Workflow Suite (`apps/api/test/workflows.e2e-spec.ts`):**
   - Executes Workflows A–I against live NestJS + XAMPP MariaDB `sakhi_setu`:
     - Auth, RBAC, Refresh Rotation & Reuse Revocation (Workflow A)
     - SHG Registration, Members, Maker-Checker Verification (Workflow B)
     - Savings Collections, Receipts, Idempotency, Duplicate Prevention & Non-Destructive Reversals (Workflow C)
     - Full Loan Application -> Approval -> Disbursement -> EMI Schedule -> Payoff Auto-Closure (Workflow D)
     - Payments Pending Verification, Webhook Confirmation, Duplicate Rejection & Unmatched Exception (Workflow E)
     - Meetings & Grievances Lifecycle (Workflows F & G)
     - Geographic Scope Isolation across District/Mandal/Cross-Region (Workflow H)
     - Offline Sync Duplicate & Conflict Queue Handling (Workflow I)
   - Run: `npm run test:e2e --workspace=@sakhisetu/api`
3. **Frontend UI Acceptance Tests (`apps/web/tests/ui-workflows.spec.ts`):**
   - Playwright headless Chrome tests across Desktop (`1440x900`) and Mobile (`390x844`) viewports (Workflow J).
   - Run (with API & Web running): `npm run test:e2e --workspace=@sakhisetu/web`
