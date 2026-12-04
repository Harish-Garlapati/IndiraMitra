# SakhiSetu — Historical Double-Entry Journal Reconstruction Plan

**Status:** **DRY-RUN VERIFIED ON LIVE `sakhi_setu` (`0` MUTATIONS) / END-TO-END EXECUTED ON DISPOSABLE DATABASES ONLY**  
**Implementation:** `HistoricalMigrationService` in [historical-migration.service.ts](../apps/api/src/reconciliation/historical-migration.service.ts)  
**Controller Endpoints:** [reconciliation.controller.ts](../apps/api/src/reconciliation/reconciliation.controller.ts) (`GET /api/v1/reconciliation/historical-dry-run`, `POST /api/v1/reconciliation/historical-apply`)

---

## 1. Core Architectural & Safety Principles

1. **Zero Silent Writes:** `generateDryRunManifest()` executes strictly read-only Prisma queries (`dryRunOnly: true`, `databaseWriteExecuted: false`), making it safe for live `sakhi_setu` inspection.
2. **Non-Destructive Additive Reconstruction:** Original `savings_transactions`, `financial_adjustments`, `loan_accounts`, `loan_disbursements`, `loan_repayments`, `payments`, and `225` existing `journal_entries` are **never** deleted, truncated, or mutated. All reconstructed entries use reserved `JE-HIST-*` entry numbers linked to exact original `referenceType` and `referenceId`.
3. **No Balancing Plugs:** Every reconstructed entry follows the exact Chart of Accounts and paise-level transaction decomposition defined in [ledger.service.ts](../apps/api/src/common/services/ledger.service.ts) (`STANDARD_COA`). No synthetic "plug" journals are generated.
4. **Triple Execution Guardrail (`applyApprovedMigration`):**
   - Environment gate: requires `ALLOW_HISTORICAL_LEDGER_APPLY=true` (`ForbiddenException` `403` otherwise, unless explicit internal `allowInLiveEnv` flag is supplied programmatically).
   - RBAC barrier: restricted strictly to `@RequirePermissions('settings:manage')` (`SUPER_ADMIN`).
   - Integrity & human sign-off lock: requires `approved: true`, `approvalReference.trim().length >= 10`, exact SHA-256 `expectedManifestHash === manifest.manifestHash` (`ConflictException` `409` on mismatch), `ambiguousCount === 0`, and `isBatchBalanced === true`.
5. **Strict Idempotency:** Inside a single ACID `prisma.$transaction({ timeout: 60000 })`, each eligible item checks both `entryNumber` AND `(referenceType, referenceId)` before calling `postBalancedJournalEntry()`. Re-running yields `appliedCount: 0` and zero duplicate GL postings.

---

## 2. Deterministic Journal Mapping Rules by Record Category

| Source Record Category | Qty (`sakhi_setu`) | Entry Number Pattern | Debit Account(s) & Paise Rule | Credit Account(s) & Paise Rule | Eligibility Guardrails |
|---|---:|---|---|---|---|
| **`SAVINGS_TRANSACTION`** (`DEPOSIT`) | **360** (`141,000.00`) | `JE-HIST-SAV-<id>` | `1001-CASH` (`paymentMethod === 'CASH'`) else `1002-BANK` = `st.amount` | `2001-SAVINGS` = `st.amount` | Must be `VERIFIED`; if linked `Payment` exists, must have `paymentStatus IN ('CONFIRMED','CASH_RECORDED')` else marked `INELIGIBLE_PENDING_OR_FAILED`. Checks `narration` & `entryNumber` for `DUPLICATE_ALREADY_POSTED`. |
| **`FINANCIAL_ADJUSTMENT`** (`REVERSAL` / `CORRECTION_*`) | **14** (`7,000.00`) | `JE-HIST-ADJ-<id>` | For `REVERSAL` / `CORRECTION_DEBIT`: `2001-SAVINGS` = `adj.amount` (inverted for `CORRECTION_CREDIT`) | For `REVERSAL` / `CORRECTION_DEBIT`: `1001-CASH` if root `orig.paymentMethod === 'CASH'` else `1002-BANK` | Marked `AMBIGUOUS_RECORD` if `orig.paymentMethod === 'ADJUSTMENT'` without clear root channel, or if `REVERSAL` lacks `orig.isReversed === true` and compensating `SavingsTransaction`. |
| **`LOAN_DISBURSEMENT`** (`INTERNAL_SHG` / External) | **22** (`335,000.00`) | `JE-HIST-DISB-<id>` | `1101-LOANS` = `disb.amount` | `1001-CASH` (`INTERNAL_SHG` + `INTERNAL_CASH`), `1002-BANK` (`INTERNAL_SHG` non-cash), or **`2101-EXT-LOANS`** (`STREE_NIDHI`, `BANK_LINKED`, `MF_PARTNER`) | Marked `AMBIGUOUS_RECORD` if `loan.status` is not in `['ACTIVE', 'OVERDUE', 'CLOSED']` or `amount <= 0`. |
| **`LOAN_REPAYMENT`** | **37** (`140,518.30`) | `JE-HIST-REP-<id>` | `1001-CASH` (`paymentMethod === 'CASH'`) else `1002-BANK` = `rep.totalAmount` | `1101-LOANS` = `principalAllocated`; `4001-INT` = `interestAllocated`; `4002-FEES` = `feeAllocated` | Marked `AMBIGUOUS_RECORD` if `totalAmount <= 0` or `totalAmount !== principal + interest + fee` (exact paise check). Marked `INELIGIBLE_PENDING_OR_FAILED` if linked `Payment` is unsettled. |

---

## 3. Aggregate Decomposition Verified on `sakhi_setu` (`433 / 433` Eligible)

| Category | Count | Debit Leg(s) | Credit Leg(s) | Total DR (INR) | Total CR (INR) |
|---|---:|---|---|---:|---:|
| Savings Deposits | `360` | `1001-CASH`: `42,300.00`, `1002-BANK`: `98,700.00` | `2001-SAVINGS`: `141,000.00` | `141,000.00` | `141,000.00` |
| Savings Reversals | `14` | `2001-SAVINGS`: `7,000.00` | `1001-CASH`: `7,000.00` | `7,000.00` | `7,000.00` |
| Loan Disbursements | `22` | `1101-LOANS`: `335,000.00` | `1001-CASH`: `89,000.00`, `2101-EXT-LOANS`: `246,000.00` | `335,000.00` | `335,000.00` |
| Loan Repayments | `37` | `1001-CASH`: `46,350.00`, `1002-BANK`: `94,168.30` | `1101-LOANS`: `130,333.30`, `4001-INT`: `10,185.00`, `4002-FEES`: `0.00` | `140,518.30` | `140,518.30` |
| **Migration Batch Total** | **`433`** | **`623,518.30`** | **`623,518.30`** | **`623,518.30`** | **`623,518.30`** |

---

## 4. Duplicate, Pending, and Ambiguous Edge-Case Protections

- **Narration & EntryNumber Cross-Reference:** Before classifying any missing `(referenceType, referenceId)` pair as `ELIGIBLE`, `findCrossRefDuplicate()` scans existing `journal_entries.entryNumber` and `journal_entries.narration` for the historical `sourceNumber` (`SAVTX-*`, `ADJ-*`, `DISB-*`, `REP-*`) so pre-existing JEs posted under alternate reference keys are flagged `DUPLICATE_ALREADY_POSTED` instead of double-posted.
- **COA Auto-Provisioning on Apply Only:** Accounts `2101-EXT-LOANS` (`LIABILITY`) and `4002-FEES` (`INCOME`) do not yet exist in `sakhi_setu.financial_accounts`. During read-only dry-runs they are simulated strictly in-memory via `STANDARD_COA`; during `applyApprovedMigration()`, `postBalancedJournalEntry()` creates them cleanly inside the migration transaction.
- **Full Auditability & Post-Apply Recalculation:** Immediately after inserting all missing journal entries inside the transaction, `applyApprovedMigration()` executes `this.ledger.recalculateAccountBalancesFromJournal(tx)` and records an immutable `AuditLog` (`action: 'HISTORICAL_JOURNAL_RECONSTRUCTION_APPLIED'`, `entityType: 'LEDGER_MIGRATION'`) storing `approvalReference`, `manifestHash`, `appliedCount`, `skippedDuplicates`, and recalculated account balances.
