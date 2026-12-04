# SakhiSetu — Controlled UAT Test Plan

**Scope:** Controlled User Acceptance Testing in staging (`INTEGRATION_MODE=mock` / `MOCK_SANDBOX`, synthetic Telangana SHG dataset)  
**Prerequisite:** Complete Linux Staging Host Verification Checklist in [STAGING_DEPLOYMENT_RUNBOOK.md](./STAGING_DEPLOYMENT_RUNBOOK.md) before inviting UAT participants.  
**Important Guardrail:** UAT is **strictly limited to synthetic data** until Policy Decisions A–D ([ACCOUNTING_POLICY_DECISIONS.md](./ACCOUNTING_POLICY_DECISIONS.md)) are signed off and implemented.

---

## 1. Test Personas & Role Coverage

Password for seeded staging UAT demo accounts: `SakhiDemo@2026!` *(force password change/disable demo accounts before any non-UAT environment).*

| Persona | Username | Portal | Geographic Scope | Primary UAT Focus |
|---|---|---|---|---|
| Super Admin | `superadmin` | `/admin` | Statewide (All 3 Demo Districts) | User provisioning governance, Reports, Audit logs, Reconciliation, Approvals |
| Warangal District Admin | `dist_warangal` | `/admin` | Warangal District Only | Cross-district isolation check (denied Nalgonda), SHG/Member Maker-Checker verification, Restricted user provisioning |
| Mandal Admin | `mandal_narsampet` | `/admin` | Narsampet Mandal Only | Mandal-level SHG approvals & scope isolation |
| Finance Admin | `finance_admin` | `/admin` | Statewide Finance | Savings collections, Non-destructive `REVERSAL` / `CORRECTION_*`, Sandbox webhook simulation, Reconciliation exception resolution |
| Loan Admin | `loan_admin` | `/admin` | Statewide Lending | Loan sanction bounds (`<= requestedPrincipal`), Maker-Checker rejection/approval, Disbursement, EMI repayment & auto-closure |
| Audit Admin | `audit_admin` | `/admin` | Statewide Audit (Read-Only) | Immutable audit log verification, CSV export check, confirmation audit admin cannot mutate ledger |
| Field Officer | `field_officer1` | `/field` | Assigned Warangal SHGs | Mobile offline PWA collection queue, Duplicate detection, Partial batch sync, Sync Conflict review |
| SHG President | `member_lakshmi` | `/member` | `Sneha Mahila Sangham` (`shgId=1`) | Member portal passbook, SHG roster view without peer PII/financials, Loan application |
| Ordinary SHG Member | `member_kavitha` | `/member` | `Kiranmai Mahila Sangham` (`shgId=2`) | Self-only savings/loan visibility, Denied access to peer passbooks & officer tools |

---

## 2. Functional, Security & Accounting UAT Test Cases

### Track A — Authentication, Session & Privacy Controls
- **UAT-A1 (Login UX & Credential Protection):** Load `/login` on desktop (`1440px`) and mobile (`360px`). Confirm no seeded passwords appear in page source or UI. Verify show/hide toggle and accessible inline alert on wrong password.
- **UAT-A2 (Account Brute-Force Lockout):** Attempt 10 consecutive wrong-password logins on a dedicated throwaway UAT account; verify 11th attempt (even with correct password within 15 minutes) returns `403` lockout and creates `ACCOUNT_LOGIN_LOCKED` `SecurityEvent`.
- **UAT-A3 (Immediate Logout & Token Reuse Detection):** Log out via UI (`POST /auth/logout`); confirm immediate `401` when reusing the prior JWT. Replay a previously rotated refresh token; confirm entire session family revokes (`403`) while sibling browser sessions stay active.
- **UAT-A4 (Peer Isolation & Geographic Boundaries):** As `member_lakshmi` (`SHG_PRESIDENT`), open `/shgs/1` and verify peer members' `phoneMasked`, `savingsAccounts`, and `loanAccounts` are excluded. As `dist_warangal`, verify Nalgonda SHG/Member URLs return `404` and creating a `SUPER_ADMIN` user returns `403`.

### Track B — Savings, Adjustments & Ledger Verification
- **UAT-B1 (Savings Collection & Duplicate Idempotency):** Record a `Rs 500` CASH savings collection twice using the same `idempotencyKey` -> verify `receiptNumber` is identical and Member + `SHG_CORPUS` balances increment only once. Verify balanced JE (`DR 1001-CASH 500.00 / CR 2001-SAVINGS 500.00`).
- **UAT-B2 (Full Reversal & Schedule Sync):** Reverse UAT-B1 via `POST /savings/adjustments` (`REVERSAL`, 10+ char reason) -> verify `isReversed=true`, Member & Corpus revert, `SavingsSchedule.collectedTotal` decrements, and reversing JE (`DR 2001-SAVINGS / CR 1001-CASH`) posts. Verify second reversal returns `409 Conflict`.
- **UAT-B3 (Electronic UPI Cross-Check):** Submit `UPI` payment intent (`POST /payments`) -> verify status is `RECORDED_PENDING_CONFIRMATION`. Attempt premature `UNVERIFIED` vs `FAILED` cross-check behavior and note UI indicator for UAT feedback on Policy B (Escrow).

### Track C — Loan Origination, Disbursement & Repayment
- **UAT-C1 (Maker-Checker & Sanction Bounds):** Submit loan application as `member_lakshmi` (`Rs 10,000`). Confirm `member_lakshmi` (or same maker `superadmin` if maker) cannot self-approve (`403`). As `loan_admin`, confirm `APPROVED` with `sanctionedAmount = 12,000` is rejected (`400`), `REJECTED` with `5,000` is rejected (`400`), and `APPROVED` with `10,000` succeeds once (`201`, repeat `409`).
- **UAT-C2 (Disbursement & Exact Paise EMI Schedule):** Disburse once (`INTERNAL_CASH`), verify `JE-DISB-*` (`DR 1101-LOANS / CR 1001-CASH`) and confirm `SUM(principalDue) === 10,000.00`. Confirm concurrent second disbursement fails `409`.
- **UAT-C3 (Repayment Allocation & Auto-Closure):** Pay exact full balance -> verify `Fees -> Interest -> Principal` allocation, balanced JE (`DR 1001-CASH / CR 1101-LOANS + CR 4001-INT`), `LoanAccount.status === 'CLOSED'`, and `LoanClosure` creation.

### Track D — Webhooks & Reconciliation
- **UAT-D1 (Signed Sandbox Webhook vs Tamper):** Trigger `/payments/sandbox/simulate-webhook` as `finance_admin` -> confirms `PAYMENT_CAPTURED` (`201`), replay rejected (`409`). Via curl against `/payments/webhook`, verify missing signature (`401`), modified payload body with original signature (`401`), and expired timestamp (`401`).
- **UAT-D2 (Reconciliation Exceptions & Immutable Resolution):** Run `/reconciliation/run`; verify `CASH_RECORDED` entries are flagged `UNVERIFIED_CASH` (not counted in `confirmedTotal`) and unmatched webhooks open `UNMATCHED_PAYMENT`. Resolve exception with `<10` char notes -> blocked (`400`). Resolve with >=10 char notes + `evidenceRef` -> `RESOLVED`; verify subsequent re-edit returns `409`.

### Track E — Offline Field PWA & MIS Reporting
- **UAT-E1 (Multi-User Shared Device Isolation):** Queue an offline collection as `field_officer1` (`localStorage` key partitioned by `user.publicId`); switch login to another officer on same browser without syncing; confirm officer #2 never sees officer #1's pending queue.
- **UAT-E2 (Partial Batch Sync & Conflict Resolution):** Submit sync batch containing 1 valid `FIELD_VISIT` + 1 out-of-scope SHG `FIELD_VISIT` -> verify result `['SYNCED', 'FAILED']` without rolling back valid event. Trigger duplicate reference `SAVINGS_COLLECTION` conflict -> confirm `CONFLICT`; resolve as `DISMISSED` and verify status transitions to `REJECTED` (never `SYNCED`).
- **UAT-E3 (Bilingual UI, Responsive Layout & CSV Injection Guard):** Register test SHG named `=1+1-CMD` -> download `/reports/export?type=shg-performance` -> confirm cell exports safely escaped (`"'=1+1-CMD"`). Toggle English/Telugu header switch across `1440px`, `768px`, and `360px` mobile without horizontal overflow (`scrollWidth <= innerWidth + 2`).

---

## 3. UAT Exit Criteria & Defect Triage

| Exit Gate | Threshold | Verification Method |
|---|---|---|
| Critical / High Security or Data Loss Defects | `0` open | E2E security suites + manual penetration re-test |
| Ledger Journal Imbalance (`v_unbalanced_journal_entries`) | `0` rows | SQL post-UAT audit query |
| Unaccounted Duplicate Financial Effect Under Retries | `0` occurrences | Automated crash-recovery + concurrency suite + manual double-click test |
| Bilingual Desktop/Mobile Layout Regressions | `0` overflow errors | Playwright + visual spot checks (`en`/`te`) |
| Stakeholder Policy Sign-Off (`A, B, C, D`) Completed | 4/4 signed in [ACCOUNTING_POLICY_DECISIONS.md](./ACCOUNTING_POLICY_DECISIONS.md) | Required **before Phase 5 production sprint**, optional for mock-only UAT kickoff |

- **P0 (Blocker — Financial Corruption / Auth Bypass):** Freeze UAT immediately; fix + regression E2E test within 4 hours.
- **P1 (High — Workflow Blocked / Role Scope Defect):** Fix before UAT sign-off (24h SLA).
- **P2 (Medium/UI Copy/Layout):** Log and schedule before production readiness review.

---

## 4. UAT Sign-Off Matrix

| Role | Participant Name | Environment Tested | Outcome (`PASS`/`FAIL`) | Date & Signature |
|---|---|---|---|---|
| QA Automation Lead | `________________` | Staging `MOCK_SANDBOX` | `[ ] PASS  [ ] FAIL` | `____________` |
| Finance Comptroller / SERP SME | `________________` | Staging Accounting Checks | `[ ] PASS  [ ] FAIL` | `____________` |
| Field Operations Coordinator | `________________` | Android/Chrome Mobile PWA | `[ ] PASS  [ ] FAIL` | `____________` |
| Application Security Reviewer | `________________` | Nginx + API Auth/Webhook Checks | `[ ] PASS  [ ] FAIL` | `____________` |
