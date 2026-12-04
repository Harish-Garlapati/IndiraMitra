# SakhiSetu — Phase 4D Test Evidence & Financial Release Decision

**Branch:** `fix/phase-4-critical-security`  
**Base Checkpoint:** `phase-4d-checkpoint` (`ebe5217`)  
**Disposable Verification DB:** `sakhi_setu_phase4d_test` (created fresh, migrated, seeded, tested, and dropped cleanly)  
**Preserved DB (`sakhi_setu`):** Untouched throughout (`31` SHGs, `166` members, `599` savings transactions, `22` loan accounts, `225` journal entries, `446` audit logs verified post-run)

---

## 1. Automated Verification Summary (Executed After Final Code Edit)

| Check / Suite | Environment | Outcome | Exact Metrics |
|---|---|---|---|
| `npm run typecheck` | All 5 workspaces (`shared-types`, `validation`, `config`, `api`, `web`) | **PASSED** | `0` TypeScript errors |
| `npm run lint` | `@sakhisetu/api` (`eslint`) + `@sakhisetu/web` (`next lint`) | **PASSED** | `0` warnings, `0` errors |
| `npm run build` | Packages + `nest build` + `next build` (`15.5.29`) | **PASSED** | Exited `0` |
| `npm run test --workspace=@sakhisetu/api` | Jest unit & service specs | **PASSED** | **`24 passed, 24 total` suites / `78 passed, 78 total` tests** |
| `npm run test --workspace=@sakhisetu/web` | Vitest unit specs | **PASSED** | **`4 passed` files / `15 passed` tests** |
| `npm run test:e2e --workspace=@sakhisetu/api` | Disposable `sakhi_setu_phase4d_test` | **PASSED** | **`6 passed, 6 total` suites / `26 passed, 26 total` tests** |
| `node scripts/run-ui-e2e.mjs` | Playwright Chromium vs `sakhi_setu_phase4d_test` | **PASSED** | **`4 passed` (`23.4s`)** |
| Read-only Live Reconciliation Probe | Direct `LedgerReconciliationService.auditLedger()` on `sakhi_setu` | **PASSED** | Detected exact `438` historical gaps (`5` `MISMATCH`, `433` `MISSING_JOURNAL`) without mutating `1` row |

---

## 2. Adversarial Scenario Coverage Matrix (All 11 Required Cases)

| # | Required Adversarial Case | Test File & Assertions | Observed Outcome |
|---|---|---|---|
| 1 | **Duplicate transaction references** | [ledger-phase4d.e2e-spec.ts](../apps/api/test/ledger-phase4d.e2e-spec.ts), [workflows.e2e-spec.ts](../apps/api/test/workflows.e2e-spec.ts) | `409 Conflict`; only `1` `SavingsTransaction` and `1` `JournalEntry` created. |
| 2 | **Concurrent collections** | [ledger-phase4d.e2e-spec.ts](../apps/api/test/ledger-phase4d.e2e-spec.ts), [security-phase4a.e2e-spec.ts](../apps/api/test/security-phase4a.e2e-spec.ts) | Identical `idempotencyKey` race returns `[201, 201]` with single transaction (`[false, true]` replay flag) & exact `1001-CASH` balance increment. |
| 3 | **Concurrent repayments** | [ledger-phase4d.e2e-spec.ts](../apps/api/test/ledger-phase4d.e2e-spec.ts) | Parallel `POST /loans/:id/repayments` with duplicate reference returns `[201, 409]`; exactly `1` `LoanRepayment` & `1` JE persisted. |
| 4 | **Concurrent adjustments** | [ledger-phase4d.e2e-spec.ts](../apps/api/test/ledger-phase4d.e2e-spec.ts) | Parallel `CORRECTION_CREDIT` requests serialize cleanly (`version` optimistic lock) so `currentBalance === totalDeposited === SHG_CORPUS === 1001-CASH` delta. |
| 5 | **Repeated & concurrent reversals** | [ledger-phase4d.e2e-spec.ts](../apps/api/test/ledger-phase4d.e2e-spec.ts), [ledger-reconciliation.spec.ts](../apps/api/src/reconciliation/ledger-reconciliation.spec.ts), [idempotency-concurrency.spec.ts](../apps/api/src/common/services/idempotency-concurrency.spec.ts) | Concurrent reversals return `[201, 409]`; sequential repeat returns `409`; reversing a `REVERSAL` row returns `400`; `totalDeposited` returns to `0.00`; original `JE-SAV-*` stays untouched; clean SHG audit returns `totalDiscrepancies = 0`. |
| 6 | **Failed payment after pending collection** | [ledger-phase4d.e2e-spec.ts](../apps/api/test/ledger-phase4d.e2e-spec.ts), [ledger-reconciliation.spec.ts](../apps/api/src/reconciliation/ledger-reconciliation.spec.ts) | Pending `UPI` collection + subsequent `PAYMENT_FAILED` webhook causes `GET /reconciliation/ledger-audit` to flag `PAYMENT_SETTLEMENT_PARITY` `MISMATCH` without auto-altering balance. |
| 7 | **Incorrect payment amount** | [ledger-phase4d.e2e-spec.ts](../apps/api/test/ledger-phase4d.e2e-spec.ts), [webhook-idempotency-phase4c.e2e-spec.ts](../apps/api/test/webhook-idempotency-phase4c.e2e-spec.ts) | Signed webhook delivering `350.00` against `500.00` expected sets `AMOUNT_MISMATCH` (`DISPUTED`) and opens `AMOUNT_DIFF` exception. |
| 8 | **Reconciliation against missing journal entries** | [ledger-reconciliation.spec.ts](../apps/api/src/reconciliation/ledger-reconciliation.spec.ts), [ledger-phase4d.e2e-spec.ts](../apps/api/test/ledger-phase4d.e2e-spec.ts) | Detects `MISSING_JOURNAL` with expected vs actual `'0.00'` difference for any deposit, adjustment, disbursement, or repayment lacking a `JournalEntry`. |
| 9 | **Journal entries against missing source transactions** | [ledger-reconciliation.spec.ts](../apps/api/src/reconciliation/ledger-reconciliation.spec.ts), [ledger-phase4d.e2e-spec.ts](../apps/api/test/ledger-phase4d.e2e-spec.ts) | Injecting `JE-4D-ORPHAN-*` (`referenceId: 999999`) triggers `ORPHAN_JOURNAL` (`journalsBalanced = false`). |
| 10 | **Incorrect account mappings** | [ledger-reconciliation.spec.ts](../apps/api/src/reconciliation/ledger-reconciliation.spec.ts), [ledger-phase4d.e2e-spec.ts](../apps/api/test/ledger-phase4d.e2e-spec.ts) | Verifies new `STREE_NIDHI` disbursement credits `2101-EXT-LOANS` (leaving `1002-BANK` untouched) and fee collection credits `4002-FEES` (not `4001-INT`); injecting a balanced external-loan JE credited to `1002-BANK` triggers `MISCLASSIFIED_ACCOUNT` (`accountClassificationValid = false`). |
| 11 | **Seeded-data reconciliation** | [ledger-phase4d.e2e-spec.ts](../apps/api/test/ledger-phase4d.e2e-spec.ts) + Live `sakhi_setu` probe | Non-mutating `GET /reconciliation/ledger-audit` cleanly identifies seeded missing JEs (`MISSING_JOURNAL`) and stale `0.00` `financial_accounts.balance` (`FINANCIAL_ACCOUNT_PARITY` `MISMATCH`) while keeping `1001-CASH.balance === 0.00` untouched. |

---

## 3. Live `sakhi_setu` Non-Modification Verification

Executed via `C:\xampp\mysql\bin\mysql.exe` immediately after test runs:
```text
shgs  members  savings_tx  loans  journal_entries  audit_logs
31    166      599         22     225              446
```
No rows in `sakhi_setu` were inserted, updated, deleted, reset, or force-balanced.

---

## 4. Phase 4D Release Decision & Dimensional Assessment

### Production Release Decision: **`NO-GO` (Live Public-Funds Production Prohibited)**
*(Controlled Staging / UAT with synthetic data & `MOCK_SANDBOX` remains **`CONDITIONAL GO`** per Phase 4C criteria.)*

| Verification Dimension | Production Code Status (Phase 4D) | Historical Seeded `sakhi_setu` DB Status | Reason / Assessment |
|---|---|---|---|
| 1. **Mathematically Balanced Journals (`DR === CR`)** | **VERIFIED** | **PASS (`225/225` JEs balanced)** | `postBalancedJournalEntry()` asserts paise balance pre-insert; `v_unbalanced_journal_entries = 0`. |
| 2. **Correct Account Classification** | **FIXED IN CODE (Phase 4D)** | **CLEAN BY OMISSION** *(historical loans lack JEs)* | Fixed `2101-EXT-LOANS` for external lenders and `4002-FEES` for penalty/fee income; audited by `LedgerReconciliationService`. |
| 3. **Correct Subledger Balances** | **FIXED IN CODE (Phase 4D)** | **PARTIAL (`2` historical `totalDeposited` drifts)** | Fixed `totalDeposited` adjustment sync & disallowed reversing `REVERSAL` rows; `sakhi_setu` accounts #1 and #2 keep historical `-7,000.00` aggregate drift. |
| 4. **Correct Financial Account Cached Balances** | **FIXED IN CODE (Phase 4D)** | **FAILED (`0.00` cache vs `94,250.00` GL)** | Runtime code atomically updates `financial_accounts.balance`; historical seeded rows remain `0.00` until clean cutover / authorized recalculation. |
| 5. **Correct Payment Settlement Integration** | **UNRESOLVED (Requires Policy B)** | **DECOUPLED / INCOMPLETE** | `UPI`/`BANK_TRANSFER` collections without prior `CONFIRMED` payment still credit `currentBalance` & GL while `'PENDING'`; awaiting stakeholder approval of [PENDING_FUNDS_DESIGN.md](./PENDING_FUNDS_DESIGN.md). |
| 6. **Complete Reversal Handling** | **FIXED FOR SAVINGS; MISSING FOR LOANS** | **HISTORICAL ADJUSTMENTS UNPOSTED TO GL** | Savings deposit reversals are fully consistent, idempotent, and GL-posted; loan disbursement/repayment reversal flows and **Policy A/C/D** rules are pending stakeholder approval. |
