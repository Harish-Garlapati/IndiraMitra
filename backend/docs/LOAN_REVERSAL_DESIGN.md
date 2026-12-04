# SakhiSetu — Reversal & Pending-Settlement Governance Specification

**Scope:** Implemented Savings Reversal Lineage + Design-Only Specifications for Loan Disbursement/Repayment Reversals & Electronic Pending Escrow  
**Policy Alignment:** Strictly preserves deferred stakeholder rules in [ACCOUNTING_POLICY_DECISIONS.md](./ACCOUNTING_POLICY_DECISIONS.md) (Decisions A–D) and [PENDING_FUNDS_DESIGN.md](./PENDING_FUNDS_DESIGN.md). **No unapproved accounting rule is guessed or enabled in production code.**

---

## 1. Savings Adjustments & Reversals — Verified Implemented Controls

**Code:** `SavingsService.createAdjustment()` in [savings.service.ts](../apps/api/src/savings/savings.service.ts)

| Scenario | Enforced Rule & Lineage Behaviour | Verification Reference |
|---|---|---|
| **Full `REVERSAL` of `DEPOSIT`** | Atomic `isReversed: false` claim; creates separate `ADJTX-*` `REVERSAL` row + `FinancialAdjustment`; posts `DR 2001-SAVINGS / CR 1001-CASH\|1002-BANK`; syncs `MEMBER`, `SHG_CORPUS`, `SavingsSchedule.collectedTotal`, `FinancialAccount.balance`. | [ledger-phase4d.e2e-spec.ts](../apps/api/test/ledger-phase4d.e2e-spec.ts) |
| **Partial `CORRECTION_DEBIT` / `CORRECTION_CREDIT`** | Partial reductions or credits on a verified deposit leave `isReversed = false`, synchronize `totalDeposited` alongside `currentBalance`, and update `FinancialAccount.balance`. | [migration-phase4e.e2e-spec.ts](../apps/api/test/migration-phase4e.e2e-spec.ts) |
| **Compensating Adjustment on an Existing `ADJTX-*` Row (Phase 4E Fix)** | When `origTx.paymentMethod === 'ADJUSTMENT'`, `createAdjustment()` walks ancestor `financialAdjustment.originalTransaction` records until locating root `CASH` vs `BANK` channel so GL credits/debits route cleanly to `1001-CASH` or `1002-BANK` instead of misrouting cash adjustments to bank. | `ancestor` lookup in [savings.service.ts](../apps/api/src/savings/savings.service.ts) + [migration-phase4e.e2e-spec.ts](../apps/api/test/migration-phase4e.e2e-spec.ts) |
| **Reversing a `REVERSAL` or `ADJUSTMENT` with `type='REVERSAL'`** | Blocked with `400 Bad Request` (`origTx.transactionType !== 'DEPOSIT'`), preventing cascading double-reversal corruption. | [migration-phase4e.e2e-spec.ts](../apps/api/test/migration-phase4e.e2e-spec.ts) |
| **Historical Savings Reversals (`ADJ-1..ADJ-14`)** | All `14` legacy `CASH` reversals on `shgId=1` trace cleanly to `1001-CASH` (`DR 2001-SAVINGS / CR 1001-CASH`) in `HistoricalMigrationService`. | [HISTORICAL_DISCREPANCY_REGISTER.md](./HISTORICAL_DISCREPANCY_REGISTER.md) |

---

## 2. Loan Reversals — Governance-Gated Design Specification (NOT Implemented Without Sign-Off)

As verified in [migration-phase4e.e2e-spec.ts](../apps/api/test/migration-phase4e.e2e-spec.ts), unapproved loan reversal endpoints (`POST /api/v1/loans/:id/disburse/reverse` and `POST /api/v1/loans/repayments/:id/reverse`) **remain absent (`404 Not Found`)** because loan reversal policies directly depend on stakeholder sign-off of lending rules (Decision D, external federation pass-through liability settlement, and interest/fee reversal permissions).

### 2.1 Future Loan Disbursement Reversal Design (Mistaken / Returned Disbursement)
1. **Eligibility Preconditions (Mandatory Reject Otherwise):**
   - `loan.status === 'ACTIVE'` AND `totalRepaidPrincipal === 0.00` AND `totalRepaidInterest === 0.00` AND `repayments.length === 0`. (Loans with posted repayments must first reverse/settle repayments cleanly.)
   - Maker-checker required (`actor.userId !== originalDisbursement.disbursedByUserId`) + `settings:manage` or `loan:reverse` permission + non-empty `reason` (>= 15 chars).
2. **Subledger & Status Transitions (Non-Destructive):**
   - Preserve original `LoanDisbursement` and `JE-DISB-*` untouched.
   - Update `LoanAccount`: `disbursedPrincipal = 0.00`, `outstandingPrincipal = 0.00`, `outstandingInterest = 0.00`, `status = 'DISBURSEMENT_REVERSED'` (or return to `'SANCTIONED'` per stakeholder choice), soft-cancel `LoanSchedule` / `EmiSchedule` rows (`status = 'CANCELLED'`).
   - Record compensating `FinancialAdjustment` (`entityType = 'LOAN_DISBURSEMENT'`).
3. **Double-Entry Journal Compensation:**
   - **Internal SHG Loan (`INTERNAL_SHG`):** `DR 1001-CASH | 1002-BANK` / `CR 1101-LOANS` (restores SHG liquidity).
   - **External Loan (`STREE_NIDHI`, `BANK_LINKED`, `MF_PARTNER`):** `DR 2101-EXT-LOANS` / `CR 1101-LOANS` (extinguishes external lender payable alongside receivable without distorting `1002-BANK`).

### 2.2 Future Loan Repayment Reversal Design (Bounced Cheque / Wrong Borrower / Gateway Chargeback)
1. **Preconditions:**
   - Target `LoanRepayment` must not already carry a `FinancialAdjustment` (`REVERSAL`); optimistic `LoanAccount.version` claim mandatory; `LoanClosure` records must be marked `REOPENED` if the loan had transitioned `ACTIVE -> CLOSED`.
2. **Subledger Reversal Rules:**
   - Replay stored `RepaymentAllocation` rows in reverse chronological order: increment `EmiSchedule.principalPaid / interestPaid / feePaid` downwards (`-=`), transitioning `EmiSchedule.status` (`PAID -> PARTIAL | PENDING | OVERDUE` based on `dueDate < today`).
   - Restore `LoanAccount.outstandingPrincipal += rep.principalAllocated`, `outstandingInterest += rep.interestAllocated`, `outstandingFees += rep.feeAllocated`, and decrement `totalRepaidPrincipal / totalRepaidInterest`.
3. **Exact Multi-Leg Compensating Journal Entry:**
   - `DR 1101-LOANS` = `rep.principalAllocated`
   - `DR 4001-INT` = `rep.interestAllocated` (or prior-period interest adjustment account if closed fiscal year — **requires Policy approval**)
   - `DR 4002-FEES` = `rep.feeAllocated`
   - `CR 1001-CASH | 1002-BANK` = `rep.totalAmount`

### 2.3 Pending Electronic Collections & Escrow Separation (Policy B Dependencies)

Until stakeholders select **Option B1 (Two-Phase Escrow `1003-CLEARING / 2002-SAVINGS-PENDING`)** or **Option B2 (Payment-First Mandatory Ordering)** in [ACCOUNTING_POLICY_DECISIONS.md](./ACCOUNTING_POLICY_DECISIONS.md):
- Runtime `LedgerReconciliationService` & `ReportsService` now clearly split `pendingCollections`, `confirmedCollections`, `failedCollections`, `reversedCollections`, and `availableFunds` for reporting clarity without silently modifying existing savings accounting behavior.
- In `HistoricalMigrationService`, any unverified (`PENDING`) or failed electronic deposit with a `Payment` not in `('CONFIRMED','CASH_RECORDED')` is deterministically excluded (`INELIGIBLE_PENDING_OR_FAILED`) so unconfirmed digital promises are never backfilled into settled cash/bank GL.
