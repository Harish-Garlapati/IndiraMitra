# SakhiSetu — Financial Source of Truth & Data Authority Architecture

**Scope:** Relational authority, subledger-to-GL hierarchy, and cached-balance synchronization rules across [schema.prisma](../apps/api/prisma/schema.prisma), [ledger.service.ts](../apps/api/src/common/services/ledger.service.ts), and [ledger-reconciliation.service.ts](../apps/api/src/reconciliation/ledger-reconciliation.service.ts).

---

## 1. Entity Relationship & Accounting Flow

```
Savings/Loan/Payment Event (Immutable)
  ├──► Subledger Transaction Rows:
  │      - SavingsTransaction / FinancialAdjustment (append-only)
  │      - LoanDisbursement / LoanRepayment / RepaymentAllocation (append-only)
  │      - Payment / PaymentProviderEvent (gateway intent & confirmation)
  │
  ├──► General Ledger (Double-Entry Core):
  │      - JournalEntry (immutable header: referenceType + referenceId)
  │      - JournalEntryLine (immutable debit/credit lines against FinancialAccount)
  │
  └──► Account State & Cached Aggregates:
         - SavingsAccount (currentBalance, totalDeposited, totalWithdrawn, version)
         - LoanAccount (outstandingPrincipal, outstandingInterest, outstandingFees, version)
         - FinancialAccount (balance = synchronized GL cache in postBalancedJournalEntry)
```

---

## 2. Classification Matrix: Authoritative vs Derived vs Cached vs Informational

| Table / Model | Fields | Classification | Governing Rule & Consistency Guard |
|---|---|---|---|
| **`SavingsTransaction`** | `amount`, `balanceAfter`, `transactionType`, `paymentMethod`, `isReversed` | **Authoritative (Savings Subledger)** | Append-only event stream (trigger `trg_savings_tx_no_delete` in hardening DDL). `SUM(amount)` per account = authoritative net savings balance. |
| **`FinancialAdjustment`** | `adjustmentType`, `amount`, `originalTransactionId`, `status` | **Authoritative (Adjustment Event)** | Immutable compensating adjustment record linked to `SavingsTransaction`. Never edits original rows. |
| **`LoanDisbursement` & `LoanRepayment` & `RepaymentAllocation`** | `amount`, `totalAmount`, `principalAllocated`, `interestAllocated`, `feeAllocated` | **Authoritative (Loan Subledger)** | Immutable credit origination & repayment allocation history (`Fees -> Interest -> Principal`). |
| **`JournalEntry` & `JournalEntryLine`** | `referenceType`, `referenceId`, `debit`, `credit`, `financialAccountId` | **Authoritative (General Ledger)** | Append-only double-entry books (`trg_journal_entries_no_update`, `trg_journal_lines_no_delete`). Every line is single-sided positive (`debit > 0 XOR credit > 0`), and `SUM(debit) === SUM(credit)` per entry. |
| **`Payment` & `PaymentProviderEvent`** | `paymentStatus`, `verificationStatus`, `providerEventId`, `amount`, `processed` | **Authoritative (Settlement / Gateway State)** | `PaymentProviderEvent` deduplicated by `@unique providerEventId`; `Payment` reflects gateway capture/failure state, not yet GL-coupled until Policy B escrow approval. |
| **`SavingsAccount`** | `currentBalance`, `totalDeposited`, `totalWithdrawn` | **Derived / Materialized Subledger State** | Optimistically locked (`version`). Must strictly satisfy `currentBalance === SUM(SavingsTransaction.amount)` and `currentBalance === totalDeposited - totalWithdrawn`. Never manually editable outside service transactions. |
| **`LoanAccount`** | `disbursedPrincipal`, `outstandingPrincipal`, `outstandingInterest`, `outstandingFees`, `totalRepaidPrincipal`, `totalRepaidInterest` | **Derived / Materialized Subledger State** | Optimistically locked (`version`). Must satisfy `outstandingPrincipal === disbursedPrincipal - SUM(LoanRepayment.principalAllocated)`. |
| **`SavingsSchedule` & `EmiSchedule`** | `collectedTotal`, `principalPaid`, `interestPaid`, `feePaid` | **Derived Schedule Trackers** | Synchronized transactionally on collections, reversals/adjustments, and repayments. |
| **`FinancialAccount.balance`** | `balance` | **Cached / Recomputable Aggregate** | Updated atomically via `postBalancedJournalEntry()` on new postings; **authoritative value is always `SUM(journal_entry_lines)`** by account normal sign (`DR - CR` for ASSET/EXPENSE, `CR - DR` for LIABILITY/INCOME/EQUITY). Audited via `GET /reconciliation/ledger-audit` and rebuildable only via explicit `LedgerService.recalculateAccountBalancesFromJournal()`. |
| **`PaymentReconciliationRun`, `ReconciliationItem`, `ReconciliationException`** | `expectedTotal`, `confirmedTotal`, `varianceAmount`, `status` | **Informational / Exception Control** | Control snapshot comparing recorded vs provider-confirmed payments; never mutates cash/ledger balances. |
| **`ReportsService` KPIs** | `totalSavings`, `totalLoanPortfolio`, `outstandingLoans` | **Read-Only Informational Aggregation** | Computed directly from `SavingsAccount (SHG_CORPUS)` and `LoanAccount` tables rather than GL `FinancialAccount`. |

---

## 3. Anti-Divergence Guardrails Implemented

1. **No Independently Editable Financial Balances:** All API mutation routes update `SavingsAccount`, `LoanAccount`, `JournalEntryLine`, and `FinancialAccount.balance` inside single ACID `prisma.$transaction` blocks protected by optimistic `version` locks and idempotency keys.
2. **Unified Ledger Posting Entrypoint ([ledger.service.ts](../apps/api/src/common/services/ledger.service.ts)):** Replaces ad-hoc duplicate `journalEntry.create` snippets in `SavingsService` and `LoansService`, asserting paise balance (`SUM(DR) === SUM(CR)`) *before* persistence and atomically maintaining `financial_accounts.balance`.
3. **Read-Only Reconciliation Guarantee ([ledger-reconciliation.service.ts](../apps/api/src/reconciliation/ledger-reconciliation.service.ts)):** Independently recomputes expected balances from source rows and **never auto-repairs** broken historical balances silently.
4. **Explicit Cache Rebuild Utility (`LedgerService.recalculateAccountBalancesFromJournal`):** Available solely for controlled cutover/DBA operations with explicit audit governance, separated strictly from reconciliation inspection.
