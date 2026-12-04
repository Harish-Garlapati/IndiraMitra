# SakhiSetu — Independent Financial Ledger & Double-Entry Accounting Validation

**Audit Scope:** Full inspection of [savings.service.ts](../apps/api/src/savings/savings.service.ts), [loans.service.ts](../apps/api/src/loans/loans.service.ts), [loan-math.ts](../apps/api/src/loans/loan-math.ts), [payments.service.ts](../apps/api/src/payments/payments.service.ts), [reconciliation.service.ts](../apps/api/src/reconciliation/reconciliation.service.ts), [field-operations.service.ts](../apps/api/src/field-operations/field-operations.service.ts), [reports.service.ts](../apps/api/src/reports/reports.service.ts), [organizations.seed.ts](../apps/api/prisma/seeders/organizations.seed.ts), and live read-only inspection of `sakhi_setu`.

> **Core Audit Principle:** A balanced journal (`SUM(debit) = SUM(credit)`) proves arithmetic equality only — it does **not** guarantee correct Chart of Accounts mapping, economic substance, or subledger-to-GL parity.

---

## 1. Current Chart of Accounts Inventory (`financial_accounts`)

Observed directly in `sakhi_setu`:

| Code | Name | Account Type | `shgId` | Cached `balance` Column in DB | Journal Usage Today |
|---|---|---|---|---|---|
| `1001-CASH` | SHG Cash in Hand (Demo) | `ASSET` | `NULL` (Global) | `0.00` (Stale / Never Updated) | Savings CASH deposits, CASH adjustments, `INTERNAL_CASH` loan disbursements, CASH repayments |
| `1002-BANK` | SHG Linked Bank Accounts (Demo) | `ASSET` | `NULL` (Global) | `0.00` (Stale / Never Updated) | Savings UPI/BANK deposits, non-CASH adjustments, `BANK_TRANSFER`/`STREE_NIDHI_TRF` disbursements, digital repayments |
| `1101-LOANS` | Member Loan Receivable (Demo) | `ASSET` | `NULL` (Global) | `0.00` (Stale / Never Updated) | Loan disbursements (DR) & principal repayments (CR) |
| `2001-SAVINGS` | Member Savings Liability (Demo) | `LIABILITY` | `NULL` (Global) | `0.00` (Stale / Never Updated) | Member savings deposits (CR) & savings reversals/debit corrections (DR) |
| `4001-INT` | Loan Interest Income (Demo) | `INCOME` | `NULL` (Global) | `0.00` (Stale / Never Updated) | Loan interest **and** fee portions on repayment (CR) |

### Missing Accounts Required for Complete SHG & Federation Accounting
- `1003-ESCROW-BANK` / `2002-SAVINGS-PENDING`: Uncleared UPI/bank savings clearing/escrow until webhook/bank confirmation.
- `2101-EXT-LOANS`: External Borrowings Payable (for `STREE_NIDHI`, `BANK_LINKED`, `MF_PARTNER` onward-lending funds).
- `4002-FEES`: Penal / Late Fee Income (separate from interest income `4001-INT`).
- `5001-LOAN-WAIVER`: Approved Loan Write-Off / Waiver Expense (for future closure waivers; `LoanClosure.waiverAmount` is currently hardcoded `'0.00'`).

---

## 2. Eight-Point Accounting Matrix Across Every Transaction Type

### A. Savings Collection — `CASH` (`POST /api/v1/savings/collections`)
1. **Business Event:** Member pays monthly/voluntary savings in physical cash to FO/SHG office-bearer; creates `SavingsTransaction` (`DEPOSIT`), updates `MEMBER` & `SHG_CORPUS` `SavingsAccount`, generates `Receipt`, updates `SavingsSchedule` if `YYYY-MM` exists.
2. **Debit Account:** `1001-CASH` (ASSET)
3. **Credit Account:** `2001-SAVINGS` (LIABILITY)
4. **Amount Calculation:** Exact `BigInt` paise parsing of `dto.amount` (`amountPaise > 0n`); `newBal = currentBalance + amountPaise`.
5. **Transaction State:** Immediately `verificationStatus = 'VERIFIED'`, `verifiedByUserId = actor.userId`, `verifiedAt = now()` *(no dual-control confirmation; flagged in Policy Decision A)*.
6. **Reversal Behavior:** Non-destructive `REVERSAL` adjustment creates negative `SavingsTransaction` + `FinancialAdjustment` + reversing JE (`DR 2001-SAVINGS / CR 1001-CASH`).
7. **Audit History:** Writes immutable `AuditLog` (`action: 'SAVINGS_COLLECTION_POSTED'`, `entityType: 'SAVINGS_TRANSACTION'`).
8. **Concurrency Protection:** `IdempotencyService.checkOrExecute` (with atomic in-TX persistence from Phase 4C), unique `transactionReference`, and optimistic `version` `updateMany` lock on both `MEMBER` and `SHG_CORPUS` `SavingsAccount` rows.

### B. Savings Collection — `UPI` / `BANK_TRANSFER` (`POST /api/v1/savings/collections`)
1. **Business Event:** Digital savings contribution recorded directly by user/FO/Finance Admin; checks `payments` by `paymentReference`.
2. **Debit Account:** `1002-BANK` (ASSET)
3. **Credit Account:** `2001-SAVINGS` (LIABILITY)
4. **Amount Calculation:** Exact `BigInt` paise. If a linked `Payment` is already `CONFIRMED`, validates exact paise equality (`linkedPayment.amount === amountPaise`) and fails with `409` on mismatch or `FAILED`/`AMOUNT_MISMATCH` status.
5. **Transaction State:** `'VERIFIED'` **only** if a linked `Payment` is already `'CONFIRMED'`; otherwise `'PENDING'`. **Accounting Anomaly:** Even when `'PENDING'`, both `SavingsAccount.currentBalance` AND the General Ledger (`DR 1002-BANK / CR 2001-SAVINGS`) are credited immediately, and no endpoint implements `savings:verify` to confirm `'PENDING'` savings after later webhook settlement *(flagged in Policy Decision B)*.
6. **Reversal Behavior:** Same non-destructive adjustment via `POST /savings/adjustments` (`REVERSAL`, `CR 1002-BANK / DR 2001-SAVINGS`).
7. **Audit History:** `SAVINGS_COLLECTION_POSTED` `AuditLog`.
8. **Concurrency Protection:** Same as CASH (`IdempotencyService`, `@unique` `transactionReference`, optimistic `version` lock).

### C. Offline Savings Collection Sync (`POST /api/v1/field-operations/sync`)
1. **Business Event:** Field officer uploads queued offline PWA `SAVINGS_COLLECTION` events with `clientEventUuid`.
2. **Debit / Credit Accounts:** Delegates directly to `SavingsService.recordCollection()` using `idempotencyKey: "SYNC-<clientEventUuid>"` -> posts identical JE (`DR 1001-CASH`/`1002-BANK`, `CR 2001-SAVINGS`).
3. **Amount Calculation:** `BigInt` paise in `SavingsService`.
4. **Transaction State:** `OfflineSyncEvent` marks `'SYNCED'` (or `'CONFLICT'` with `SyncConflict` `'OPEN'` if `transactionReference` already exists on server).
5. **Reversal Behavior:** Synced savings transaction can only be reversed via `POST /savings/adjustments` (`savings:reverse`). Conflict resolution (`DISMISSED` / `KEPT_SERVER`) transitions `OfflineSyncEvent.syncStatus` to `'REJECTED'`.
6. **Audit History:** `SAVINGS_COLLECTION_POSTED` (via `SavingsService`) plus `OFFLINE_EVENT_SYNCED` `AuditLog`.
7. **Concurrency Protection:** Per-event error isolation, unique `clientEventUuid`, pre-check against `IdempotencyRecord` (`SYNC-<uuid>`) for post-crash replay safety, plus all locks in `SavingsService`.

### D. Savings Adjustment — `REVERSAL` (`POST /api/v1/savings/adjustments`)
1. **Business Event:** Full cancellation of an erroneous prior `SavingsTransaction`.
2. **Debit Account:** `2001-SAVINGS` (LIABILITY)
3. **Credit Account:** `1001-CASH` (if `origTx.paymentMethod === 'CASH'`) else `1002-BANK` (ASSET) *(Anomaly: if `origTx.paymentMethod === 'ADJUSTMENT'`, defaults to `1002-BANK`)*.
4. **Amount Calculation:** Must equal exact `origTx.amount` in paise (`BadRequestException` otherwise); checks non-negative result on both Member and `SHG_CORPUS` balances (`nextMemBal >= 0 && nextCorpBal >= 0`). Also decrements `SavingsSchedule.collectedTotal` and recalculates schedule status (`COMPLETED` / `PARTIAL` / `PENDING`).
5. **Transaction State:** Original tx atomically marked `isReversed = true`; creates negative `SavingsTransaction` (`REVERSAL`, `paymentMethod: 'ADJUSTMENT'`, `verificationStatus: 'VERIFIED'`) and `FinancialAdjustment` (`status: 'POSTED'`). **Subledger Anomaly:** Updates `currentBalance` without updating `totalDeposited` or `totalWithdrawn`, breaking `currentBalance = totalDeposited - totalWithdrawn`.
6. **Reversal Behavior:** Idempotency + `isReversed = false` atomic claim prevents reversing the same transaction twice.
7. **Audit History:** `SAVINGS_REVERSAL` `AuditLog` capturing `previousValues` and `newValues`.
8. **Concurrency Protection:** `IdempotencyService`, deterministic SHA-256 adjustment number/reference (`P2002`), atomic `isReversed: false` `updateMany`, and optimistic `version` lock on Member & `SHG_CORPUS` accounts.

### E. Savings Adjustment — `CORRECTION_CREDIT` / `CORRECTION_DEBIT` (`POST /api/v1/savings/adjustments`)
1. **Business Event:** Manual compensating credit or debit linked to an original transaction.
2. **Debit / Credit Accounts:**
   - `CORRECTION_CREDIT`: `DR 1001-CASH`/`1002-BANK` (ASSET) | `CR 2001-SAVINGS` (LIABILITY)
   - `CORRECTION_DEBIT`: `DR 2001-SAVINGS` (LIABILITY) | `CR 1001-CASH`/`1002-BANK` (ASSET)
3. **Amount Calculation:** Positive `dto.amount` (`BigInt` paise); prevents negative Member/Corpus balances on `CORRECTION_DEBIT`; updates `SavingsSchedule.collectedTotal`.
4. **Transaction State:** Immediately `'VERIFIED'` / `'POSTED'` (`origTx.isReversed` left unchanged).
5. **Reversal Behavior:** Can only be offset by a subsequent inverse adjustment (`CORRECTION_CREDIT` <-> `CORRECTION_DEBIT`).
6. **Audit History:** `SAVINGS_CORRECTION_CREDIT` / `SAVINGS_CORRECTION_DEBIT` `AuditLog` with mandatory `reason` (`min 10 chars`).
7. **Concurrency Protection:** Phase 4C deterministic `ADJ-<sha256(idempotencyKey)>` & `ADJ-REF-<origTxId>-<sha256(idempotencyKey)>` (`P2002` -> `409`), in-TX idempotency persistence, and `version` lock on Member & Corpus accounts.

### F. Loan Sanction (`POST /api/v1/loans/applications/:id/approve`)
1. **Business Event:** Maker-checker approval/rejection of submitted `LoanApplication`; on `APPROVED`, creates `LoanAccount` (`SANCTIONED`) and `LoanApproval`.
2. **Debit / Credit Accounts:** None (off-balance-sheet commitment until disbursement).
3. **Amount Calculation:** Enforces `0 < sanctionedAmount <= requestedPrincipal` on `APPROVED`; blocks positive `sanctionedAmount` on `REJECTED`.
4. **Transaction State:** `LoanApplication`: `SUBMITTED -> APPROVED | REJECTED`; `LoanAccount`: `SANCTIONED`.
5. **Reversal Behavior:** Immutable once decided; re-approval blocked with `409 Conflict`.
6. **Audit History:** `LOAN_APPLICATION_APPROVED` / `LOAN_APPLICATION_REJECTED` `AuditLog` + `ApprovalAction`.
7. **Concurrency Protection:** Enforces `submittedByUserId !== user.userId`, atomic `updateMany(where: { id, status: 'SUBMITTED' })`, `@unique` `loanApplicationId` on `LoanAccount` (`P2002` -> `409`), and atomic `ApprovalRequest` claim.

### G. Loan Disbursement (`POST /api/v1/loans/:id/disburse`)
1. **Business Event:** Releases sanctioned principal in `INTERNAL_CASH`, `BANK_TRANSFER`, or `STREE_NIDHI_TRF` mode and generates flat-interest `LoanSchedule` + `EmiSchedule` installments.
2. **Debit Account:** `1101-LOANS` (ASSET — full `totalPrincipal`)
3. **Credit Account:** `1001-CASH` (if `INTERNAL_CASH`) else `1002-BANK` (ASSET) *(COA Anomaly for external lenders noted in §3 below)*.
4. **Amount Calculation:** `generateLoanEmiSchedule()` computes flat annual simple interest in `BigInt` (`(principalPaise * rateBps * months) / (12 * 10000)`), adjusting the final installment so `SUM(principalDue) === principal` and `SUM(interestDue) === totalInterest` to the exact paisa.
5. **Transaction State:** `LoanAccount`: `SANCTIONED -> ACTIVE`; `disbursedPrincipal = sanctionedPrincipal`; `outstandingPrincipal = totalPrincipal`; `outstandingInterest = totalInterest`; EMIs created `'PENDING'`.
6. **Reversal Behavior:** **No loan disbursement reversal endpoint exists.**
7. **Audit History:** `LOAN_DISBURSED` `AuditLog`.
8. **Concurrency Protection:** Atomic `updateMany` checking `{ id, status: 'SANCTIONED', version }` -> prevents double-disbursement (`409`). No `IdempotencyService` key parameter on `/disburse`, but state transition is strictly single-shot.

### H. Loan Repayment & Auto-Closure (`POST /api/v1/loans/:id/repayments`)
1. **Business Event:** Member or officer records EMI/payoff repayment; allocates chronologically (`Fees -> Interest -> Principal`); auto-closes loan (`LoanClosure`) if all balances hit `0.00`.
2. **Debit Account:** `1001-CASH` (if `CASH`) else `1002-BANK` (ASSET — full `amountPaise`)
3. **Credit Account(s):**
   - `1101-LOANS` (ASSET reduction — `totalPrincipalPaise`, if `> 0`)
   - `4001-INT` (INCOME — `totalInterestPaise + totalFeePaise`, if `> 0`) *(COA Anomaly: fee revenue mixed into interest income `4001-INT`)*
4. **Amount Calculation:** Validates `0 < amountPaise <= outstandingPrincipal + outstandingInterest + outstandingFees` and `unappliedPaise === 0n` via `allocateRepaymentAcrossEmis()` in strict `Fees -> Interest -> Principal` order.
5. **Transaction State:** Installments transition to `'PARTIAL'` or `'PAID'`; `LoanAccount` transitions to `'CLOSED'` (creating `LoanClosure`) when `nextOutPrin === 0n && nextOutInt === 0n && nextOutFee === 0n`. *(No manual `/loans/:id/close` waiver endpoint despite `loan:close` RBAC permission).*
6. **Reversal Behavior:** **No loan repayment reversal endpoint exists.**
7. **Audit History:** `LOAN_REPAYMENT_POSTED` / `LOAN_REPAID_AND_CLOSED` `AuditLog`.
8. **Concurrency Protection:** `IdempotencyService` (in-TX `201` persistence), `@unique` `paymentReference` (`P2002` -> `409`), and optimistic `version` lock on `LoanAccount`.

### I. Payments & Provider Webhooks (`POST /api/v1/payments`, `POST /api/v1/payments/webhook`)
1. **Business Event:** Records payment intent (`CASH_RECORDED` or `RECORDED_PENDING_CONFIRMATION`) and processes signed gateway capture/failure webhooks (`PaymentProviderEvent`).
2. **Debit / Credit Accounts:** **NONE.** `PaymentsService` writes zero `JournalEntry` rows; GL entries occur only when `SavingsService` or `LoansService` is called.
3. **Amount Calculation:** Webhook checks exact `expectedPaise === receivedPaise` (`BigInt`); mismatches transition payment to `'AMOUNT_MISMATCH'` (`verificationStatus: 'DISPUTED'`) and open `AMOUNT_DIFF` exception.
4. **Transaction State:** Only `'RECORDED_PENDING_CONFIRMATION'` can mutate via external webhook (`'CONFIRMED'`, `'FAILED'`, `'AMOUNT_MISMATCH'`). `'CASH_RECORDED'` and finalized payments reject webhook mutation with `409`.
5. **Reversal Behavior:** None (`REFUND` / chargeback webhook event types not implemented).
6. **Audit History:** `PAYMENT_RECORDED`, `WEBHOOK_PAYMENT_CONFIRMED`, `WEBHOOK_PAYMENT_FAILED`, `WEBHOOK_AMOUNT_MISMATCH`, `WEBHOOK_UNMATCHED_EXCEPTION`, `WEBHOOK_CONFLICT_REJECTED` `AuditLog` entries.
7. **Concurrency Protection:** `IdempotencyService`, `@unique` `paymentReference`, `@unique` `providerEventId` (`P2002` -> `409`), atomic `updateMany` state-transition locks (`transitionLock` / `mismatchLock`).

### J. Reconciliation (`POST /api/v1/reconciliation/run`, `POST /api/v1/reconciliation/exceptions/:id/resolve`)
1. **Business Event:** Compares recorded `Payment` expectations against `PaymentProviderEvent` confirmations over a period, generating `ReconciliationItem` & `ReconciliationException` rows.
2. **Debit / Credit Accounts:** None (control & exception tracking only; resolution does not emit GL adjusting entries).
3. **Amount Calculation:** Sums `expectedPaise`, `recordedPaise`, and `confirmedPaise` (`CONFIRMED` payments + matched `AMOUNT_MISMATCH` captured inflows + orphan `PAYMENT_CAPTURED` events; excludes `'CASH_RECORDED'` and `'PAYMENT_FAILED'` from confirmed funds). `variance = expectedPaise - confirmedPaise`.
4. **Transaction State:** Exceptions open in `'OPEN'`; transition atomically (`updateMany WHERE status IN ('OPEN', 'ESCALATED')`) to `'ESCALATED'` or immutable `'RESOLVED'`.
5. **Reversal Behavior:** `'RESOLVED'` is immutable (`409` on further modification).
6. **Audit History:** `RECONCILIATION_RUN_EXECUTED`, `RECONCILIATION_EXCEPTION_RESOLVED` / `ESCALATED` with `previousValues`, `newValues`, `reason` (`min 10 chars`), optional `evidenceRef`.
7. **Concurrency Protection:** Atomic `updateMany` claim on exception status transition.

---

## 3. Chart of Accounts & Economic Representation Gaps

Verified against `sakhi_setu` (`10.4.32-MariaDB`) and service source code:

| ID | Gap | Observed Empirical Evidence | Financial / Reporting Impact | Remediation Owner |
|---|---|---|---|---|
| **GL-1** | **Seeded Subledger vs GL Divergence in `sakhi_setu`** | `savings_transactions` (`DEPOSIT`) totals `235,250.00` gross / `228,250.00` net after `7,000.00` reversals; `journal_entries` holds `225` `SAVINGS_TRANSACTION` rows (`94,250.00` CR `2001-SAVINGS`) and `0` seeded loan JEs (`savings.seed.ts` only seeded JEs for `shg.id <= 3 \|\| mIdx === 3`). | GL Trial Balance from `journal_entry_lines` does **not** equal subledger savings or loans in `sakhi_setu`. Production must initialize from clean migrations without demo seed data. | DBA / Finance Systems Architect |
| **GL-2** | **Stale `financial_accounts.balance` Column (`0.00`)** | All 5 rows in `financial_accounts` show `balance = 0.00`; services insert `JournalEntryLine`s without updating cached account balances, and `ReportsService` skips GL tables. | Any future report or API querying `financial_accounts.balance` directly will read zero balances. Either deprecate `balance` (derive from GL view) or maintain atomically. | Backend / Finance Architect |
| **GL-3** | **External Lender Loans Mis-Credited to `1002-BANK`** | `LoansService.disburseLoan()` posts `DR 1101-LOANS / CR 1002-BANK` even when `lenderCategory` is `STREE_NIDHI`, `BANK_LINKED`, or `MF_PARTNER`. | Understates SHG bank cash if an external lender credits the member/federation directly, and fails to recognize federation borrowing liability (`2101-EXT-LOANS`). | Finance Systems Architect |
| **GL-4** | **`totalDeposited` vs `currentBalance` Invariant Broken on Adjustments** | `sakhi_setu` shows `sav_acc_mismatch = 2` (`SAV-CORP-SHG-TS-WGL-001`: `19000.00` balance vs `26000.00` deposited; `SAV-MEM-TS-00001`: `2000.00` vs `9000.00`) from `14` `500.00` reversals (`SavingsService.createAdjustment` updates `currentBalance` only). | Breaks accounting identity `currentBalance = totalDeposited - totalWithdrawn`. Needs a `totalReversed` / `totalAdjusted` column or adjustment to `totalDeposited`. *(Member sums vs `SHG_CORPUS` remain balanced: `0` mismatches.)* | Backend / DBA |
| **GL-5** | **Pending Electronic Savings Credited & Posted Immediately** | `SavingsService.recordCollection` with unconfirmed `UPI`/`BANK_TRANSFER` creates `PENDING` transaction yet immediately credits `currentBalance` and `DR 1002-BANK / CR 2001-SAVINGS`. | Inflates available member savings before bank/gateway settlement (addressed in **Policy Decision B**). | Finance / Product Stakeholders |
| **GL-6** | **Fee Revenue Combined Into `4001-INT`** | `LoansService.recordRepayment` posts `totalInterestPaise + totalFeePaise` into `4001-INT` (`Loan Interest Income`). | Conflates interest income and penalty fee income; requires `4002-FEES` once **Policy Decision D** is approved. | Finance Systems Architect |
| **GL-7** | **Payment Gateway / Reconciliation Decoupled from GL** | `PaymentsService` creates zero `JournalEntry` rows; if webhook confirms *after* `SavingsService.recordCollection`, `SavingsTransaction.verificationStatus` stays `'PENDING'`. | Requires unified settlement orchestration after Policy B approval. | Finance / Backend Architect |
| **GL-8** | **Missing Loan Disbursement/Repayment Reversal & Global-Only COA** | No reversal endpoints for loans; all 5 COA accounts have `shgId = NULL`, preventing direct per-SHG Trial Balance queries without entity joins. | Cannot reverse mis-posted loan EMIs non-destructively or generate standalone per-SHG GL trial balances without multi-table joins. | Finance Systems Architect |

---

## 4. Recommended GL Verification SQL Query (Post-Cutover Standard)

```sql
-- Verify zero unbalanced journals and inspect Trial Balance derived strictly from immutable lines
SELECT fa.code, fa.name, fa.accountType,
       SUM(jel.debit) AS total_debit,
       SUM(jel.credit) AS total_credit,
       SUM(jel.debit) - SUM(jel.credit) AS net_dr_minus_cr
FROM financial_accounts fa
LEFT JOIN journal_entry_lines jel ON jel.financialAccountId = fa.id
GROUP BY fa.id, fa.code, fa.name, fa.accountType
ORDER BY fa.code;
```
