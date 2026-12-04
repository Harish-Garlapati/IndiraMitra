# SakhiSetu — Evidence-Based Financial Ledger Reconciliation Report

**Audit Target:** Live `sakhi_setu` MariaDB `10.4.32-MariaDB` (**strictly preserved unmodified**) & Disposable Test Database `sakhi_setu_phase4d_test`  
**Audit Engine:** `LedgerReconciliationService` (`GET /api/v1/reconciliation/ledger-audit`)  
**Snapshot Integrity Verification (`sakhi_setu`):** `31` SHGs | `166` Members | `599` Savings Transactions | `22` Loan Accounts | `225` Journal Entries | `446` Audit Logs *(zero records altered)*

---

## Executive Reconciliation Summary on `sakhi_setu`

Running the read-only `LedgerReconciliationService` against live `sakhi_setu` (with zero database modifications) produced:
```json
{
  "journalsBalanced": true,
  "accountClassificationValid": true,
  "subledgerBalancesConsistent": false,
  "financialAccountBalancesSynchronized": false,
  "paymentSettlementConsistent": true,
  "reversalsComplete": true,
  "totalDiscrepancies": 438,
  "byStatus": {
    "MISMATCH": 5,
    "MISSING_JOURNAL": 433
  }
}
```
- **Exact Breakdown of `438` Discrepancies:**
  - `3` `FINANCIAL_ACCOUNT_PARITY` `MISMATCH` rows (`1001-CASH`, `1002-BANK`, `2001-SAVINGS` cached `balance = 0.00` vs GL totals)
  - `2` `SAVINGS_AGGREGATE_PARITY` `MISMATCH` rows (`SAV-CORP-SHG-TS-WGL-001`, `SAV-MEM-TS-00001` `-7,000.00` aggregate variance)
  - `433` `MISSING_JOURNAL` rows (`360` seeded savings deposits + `14` historical reversals + `22` loan disbursements + `37` loan repayments = **`433`**)

---

## Discrepancy 1: `financial_accounts.balance = 0.00` vs Non-Zero Journal Totals

1. **Exact Read-Only SQL Query:**
```sql
SELECT fa.id, fa.code, fa.accountType, fa.balance AS cached_balance,
       COALESCE(SUM(jel.debit), 0.00) AS sum_dr,
       COALESCE(SUM(jel.credit), 0.00) AS sum_cr,
       CASE WHEN fa.accountType IN ('ASSET','EXPENSE')
            THEN COALESCE(SUM(jel.debit) - SUM(jel.credit), 0.00)
            ELSE COALESCE(SUM(jel.credit) - SUM(jel.debit), 0.00)
       END AS expected_gl_balance
FROM financial_accounts fa
LEFT JOIN journal_entry_lines jel ON jel.financialAccountId = fa.id
GROUP BY fa.id, fa.code, fa.accountType, fa.balance
ORDER BY fa.code;
```
2. **Actual SQL Result (`sakhi_setu`):**
```text
id  code          accountType  cached_balance  sum_dr    sum_cr    expected_gl_balance
1   1001-CASH     ASSET        0.00            36950.00  0.00      36950.00
2   1002-BANK     ASSET        0.00            57300.00  0.00      57300.00
4   1101-LOANS    ASSET        0.00            0.00      0.00      0.00
3   2001-SAVINGS  LIABILITY    0.00            0.00      94250.00  94250.00
5   4001-INT      INCOME       0.00            0.00      0.00      0.00
```
3. **Relevant Prisma Models, Columns & Service Methods:**
   - Models: `FinancialAccount` (`financial_accounts.balance`), `JournalEntryLine` (`journal_entry_lines.debit`, `credit`).
   - Methods: `SavingsService.recordCollection`, `SavingsService.createAdjustment`, `LoansService.disburseLoan`, `LoansService.recordRepayment`, and `seedSavings` ([savings.seed.ts](../apps/api/prisma/seeders/savings.seed.ts)).
4. **Original Event Trace (`SAVTX-2026-000001`):**
   - `savings_transactions.id=1` (`SAVTX-2026-000001`, `UPI`, `500.00`) -> `paymentNumber=NULL` -> `journal_entries.id=1` (`JE-2026-000001`) -> `journal_entry_lines` (`1002-BANK` `DR 500.00`, `2001-SAVINGS` `CR 500.00`), while `financial_accounts` rows `id=2` and `id=3` stayed `balance = 0.00`.
5. **Independent Calculation:**
   - `1001-CASH` Expected: `36,950.00 - 0.00 = 36,950.00` | Actual: `0.00` | Diff: `-36,950.00`
   - `1002-BANK` Expected: `57,300.00 - 0.00 = 57,300.00` | Actual: `0.00` | Diff: `-57,300.00`
   - `2001-SAVINGS` Expected: `94,250.00 - 0.00 = 94,250.00` | Actual: `0.00` | Diff: `-94,250.00`
6. **Root Cause Classification:** **Stale cached balances** + **seed data** (neither `savings.seed.ts` nor pre-Phase 4D service methods updated `financial_accounts.balance` upon writing `journal_entry_lines`).
7. **Resolution Status:** **FIXED IN PRODUCTION LOGIC (Phase 4D); PRESERVED HISTORICALLY ON `sakhi_setu`.** New postings flow through `postBalancedJournalEntry()` in [ledger.service.ts](../apps/api/src/common/services/ledger.service.ts), updating `financial_accounts.balance` atomically in the same `$transaction`. Explicit `recalculateAccountBalancesFromJournal()` added for controlled cutovers only; verified in [ledger-reconciliation.spec.ts](../apps/api/src/reconciliation/ledger-reconciliation.spec.ts) & [ledger-phase4d.e2e-spec.ts](../apps/api/test/ledger-phase4d.e2e-spec.ts).

---

## Discrepancy 2: Seeded GL Divergence (`94,250.00` vs `228,250.00` Net Subledger)

1. **Exact Read-Only SQL Queries:**
```sql
SELECT
  (SELECT SUM(amount) FROM savings_transactions WHERE transactionType='DEPOSIT') AS gross_deposits,
  (SELECT SUM(amount) FROM savings_transactions WHERE transactionType='REVERSAL') AS reversals_net,
  (SELECT SUM(amount) FROM savings_transactions) AS net_subledger_savings,
  (SELECT SUM(st.amount) FROM savings_transactions st JOIN journal_entries je ON je.referenceType='SAVINGS_TRANSACTION' AND je.referenceId=st.id WHERE st.transactionType='DEPOSIT') AS deposits_with_je,
  (SELECT SUM(st.amount) FROM savings_transactions st LEFT JOIN journal_entries je ON je.referenceType='SAVINGS_TRANSACTION' AND je.referenceId=st.id WHERE st.transactionType='DEPOSIT' AND je.id IS NULL) AS deposits_missing_je,
  (SELECT COALESCE(SUM(jel.credit),0.00) FROM journal_entry_lines jel JOIN financial_accounts fa ON fa.id=jel.financialAccountId WHERE fa.code='2001-SAVINGS') AS gl_2001_savings_credit;

SELECT st.transactionType, st.shgId <= 3 AS shg_le_3, DATE_FORMAT(st.transactionDate, '%Y-%m') AS ym,
       COUNT(*) AS tx_cnt, SUM(st.amount) AS tx_sum, COUNT(je.id) AS je_cnt
FROM savings_transactions st
LEFT JOIN journal_entries je ON je.referenceType = 'SAVINGS_TRANSACTION' AND je.referenceId = st.id
GROUP BY st.transactionType, st.shgId <= 3, DATE_FORMAT(st.transactionDate, '%Y-%m');
```
2. **Actual SQL Results (`sakhi_setu`):**
```text
gross_deposits  reversals_net  net_subledger_savings  deposits_with_je  deposits_missing_je  gl_2001_savings_credit
235250.00       -7000.00       228250.00              94250.00          141000.00            94250.00

transactionType  shg_le_3  ym       tx_cnt  tx_sum    je_cnt
DEPOSIT          0         2026-09  120     47000.00  0
DEPOSIT          0         2026-10  120     47000.00  0
DEPOSIT          0         2026-11  120     47000.00  0
DEPOSIT          0         2026-12  97      37850.00  97
DEPOSIT          1         2026-09  30      13000.00  30
DEPOSIT          1         2026-10  30      13000.00  30
DEPOSIT          1         2026-11  30      13000.00  30
DEPOSIT          1         2026-12  38      17400.00  38
REVERSAL         1         2026-12  14      -7000.00  0
```
3. **Relevant Models & Methods:** `SavingsTransaction`, `SavingsAccount`, `LoanAccount`, `LoanDisbursement`, `LoanRepayment`, `JournalEntry`; `seedSavings()` ([savings.seed.ts](../apps/api/prisma/seeders/savings.seed.ts#L95)), `seedLoans()` ([loans.seed.ts](../apps/api/prisma/seeders/loans.seed.ts)).
4. **Original Event Trace (`SAVTX-2026-000115` vs `SAVTX-2026-000001`):**
   - `SAVTX-2026-000001` (`shgId=1`, `2026-09`, `500.00`) has `JE-2026-000001`.
   - `SAVTX-2026-000115` (`shgId=4`, `memberId=31`, `UPI`, `REF-202609-4-31`, `300.00`, `balanceAfter=300.00`) updated `SavingsAccount` but skipped `JournalEntry` creation (`entryNumber=NULL`) because of `if (shg.id <= 3 || mIdx === 3)`.
   - All `14` `REVERSAL` rows (`-7,000.00`) were created prior to Phase 4B JE support, and all `22` loans (`335,000.00` disbursed, `165,333.30` principal repaid, `10,185.00` interest repaid) lack GL entries.
5. **Independent Calculation:**
   - Savings subledger net: `235,250.00 - 7,000.00 = 228,250.00`
   - Posted GL savings: `235,250.00 - 141,000.00 (unposted 360 SHG>3 deposits) = 94,250.00`
   - Net Savings GL Variance: `94,250.00 - 228,250.00 = -134,000.00` (`141,000.00` unposted deposits minus `7,000.00` unposted reversals).
6. **Root Cause Classification:** **Missing records** + **seed data** + **incompatible reporting bases** (`ReportsService` reads `SavingsAccount`/`LoanAccount`, bypassing `JournalEntry`).
7. **Resolution Status:** **PRESERVED ON `sakhi_setu`; DETECTED BY `LedgerReconciliationService`; PRODUCTION CODE FIXED.** Runtime code posts 100% of collections, adjustments, disbursements, and repayments to GL. Seeded historical gaps intentionally left intact and flagged as `MISSING_JOURNAL` in `ledger-phase4d.e2e-spec.ts`.

---

## Discrepancy 3: External vs Internal Loan Credit Representation in `1002-BANK`

1. **Exact Read-Only SQL Query:**
```sql
SELECT la.id AS loanId, la.loanNumber, la.lenderCategory, ld.disbursementRef, ld.mode, ld.amount AS disb_amount,
       je.entryNumber AS disb_je
FROM loan_accounts la
LEFT JOIN loan_disbursements ld ON ld.loanAccountId = la.id
LEFT JOIN journal_entries je ON je.referenceType='LOAN_DISBURSEMENT' AND je.referenceId=ld.id
WHERE la.id IN (1, 2, 3);
```
2. **Actual SQL Result (`sakhi_setu`):**
```text
loanId  loanNumber     lenderCategory  disbursementRef  mode           disb_amount  disb_je
1       LN-2026-00001  STREE_NIDHI     DISB-2026-0001   BANK_TRANSFER  50000.00     NULL
2       LN-2026-00002  BANK_LINKED     DISB-2026-0002   BANK_TRANSFER  60000.00     NULL
3       LN-2026-00003  INTERNAL_SHG    DISB-2026-0003   INTERNAL_CASH  24000.00     NULL
```
3. **Relevant Models & Methods:** `LoanAccount` (`lenderCategory`), `LoanDisbursement` (`mode`, `amount`), `FinancialAccount`, `JournalEntryLine`; `LoansService.disburseLoan()` ([loans.service.ts](../apps/api/src/loans/loans.service.ts)).
4. **Original Event Trace:** Prior to Phase 4D, `LoansService.disburseLoan()` hardcoded `disbFundingCode = mode === 'INTERNAL_CASH' ? '1001-CASH' : '1002-BANK'`, ignoring `loan.lenderCategory`. For `STREE_NIDHI` (`LN-2026-00001`) or `BANK_LINKED` (`LN-2026-00002`), disbursing under runtime logic falsely credited `1002-BANK` (SHG cash) instead of recognizing an external borrowing liability (`2101-EXT-LOANS`).
5. **Independent Calculation:** External loans disbursed in `sakhi_setu` total `160,000.00` (`BANK_LINKED`) + `86,000.00` (`STREE_NIDHI`) = `246,000.00` (all unposted in seed data -> `disb_je = NULL`). Under old production logic, disbursing them would have created `-246,000.00` fictitious credit on `1002-BANK` instead of `+246,000.00` credit on `2101-EXT-LOANS`.
6. **Root Cause Classification:** **Incorrect accounting** (in production logic) + **missing records** (in `loans.seed.ts`).
7. **Resolution Status:** **FIXED IN PRODUCTION CODE & TESTED (Phase 4D).** `LoansService.disburseLoan()` now credits `2101-EXT-LOANS` whenever `lenderCategory !== 'INTERNAL_SHG'`, keeping `1002-BANK` untouched; verified in [ledger-phase4d.e2e-spec.ts](../apps/api/test/ledger-phase4d.e2e-spec.ts), and detected by `LedgerReconciliationService` (`MISCLASSIFIED_ACCOUNT`) if violated.

---

## Discrepancy 4: Interest and Fee Mixing in `4001-INT`

1. **Exact Read-Only SQL Query:**
```sql
SELECT la.lenderCategory, COUNT(lr.id) AS rep_cnt,
       COALESCE(SUM(lr.principalAllocated),0.00) AS sum_prin,
       COALESCE(SUM(lr.interestAllocated),0.00) AS sum_int,
       COALESCE(SUM(lr.feeAllocated),0.00) AS sum_fee
FROM loan_accounts la
LEFT JOIN loan_repayments lr ON lr.loanAccountId = la.id
GROUP BY la.lenderCategory;
```
2. **Actual SQL Result (`sakhi_setu`):** *(Combined across all categories: `37` repayments, `total_fee_allocated = 0.00`, `repaid_interest = 10,185.00` across active/closed books, `0` `LOAN_REPAYMENT` JEs).*
3. **Relevant Models & Methods:** `LoanRepayment` (`feeAllocated`, `interestAllocated`), `EmiSchedule` (`feeDue`, `feePaid`), `FinancialAccount` (`4001-INT`, `4002-FEES`); `LoansService.recordRepayment()`.
4. **Original Event Trace:** Pre-Phase 4D `recordRepayment()` computed `incomeAndFeePaise = totalInterestPaise + totalFeePaise` and credited everything to `4001-INT`. Because seeded EMIs had `feeDue = 0.00` (late-fee accrual awaiting Policy D), `sakhi_setu` shows `0.00` fees, masking the production COA flaw.
5. **Independent Calculation:** On any installment carrying `feeDue = 25.00` + `interestDue = 30.00`, old code credited `4001-INT: 55.00` instead of `4001-INT: 30.00` + `4002-FEES: 25.00` (`25.00` classification distortion).
6. **Root Cause Classification:** **Incorrect accounting** (in production COA mapping) + **missing records** (seeded JEs).
7. **Resolution Status:** **FIXED IN PRODUCTION CODE & TESTED (Phase 4D); Policy D Triggers Pending.** `LoansService.recordRepayment()` now routes `totalFeePaise` strictly to **`4002-FEES`** (`Loan Fee & Penalty Income`), verified with `feeDue=25.00` in [ledger-phase4d.e2e-spec.ts](../apps/api/test/ledger-phase4d.e2e-spec.ts). Automated overdue fee creation awaits Policy D sign-off.

---

## Discrepancy 5: `totalDeposited` Divergence After Reversals

1. **Exact Read-Only SQL Queries:**
```sql
SELECT sa.id, sa.accountNumber, sa.accountScope, sa.currentBalance, sa.totalDeposited, sa.totalWithdrawn,
       (sa.totalDeposited - sa.totalWithdrawn) AS aggregate_computed,
       (sa.currentBalance - (sa.totalDeposited - sa.totalWithdrawn)) AS aggregate_variance
FROM savings_accounts sa WHERE sa.currentBalance <> (sa.totalDeposited - sa.totalWithdrawn);

SELECT id, transactionNumber, savingsAccountId, transactionType, paymentMethod, transactionReference, amount, balanceAfter, isReversed
FROM savings_transactions WHERE id IN (571, 572);
```
2. **Actual SQL Result (`sakhi_setu`):**
```text
id  accountNumber            accountScope  currentBalance  totalDeposited  totalWithdrawn  aggregate_computed  aggregate_variance
1   SAV-CORP-SHG-TS-WGL-001  SHG_CORPUS    19000.00        26000.00        0.00            26000.00            -7000.00
2   SAV-MEM-TS-00001         MEMBER        2000.00         9000.00         0.00            9000.00             -7000.00

id   transactionNumber         savingsAccountId  transactionType  paymentMethod  transactionReference  amount   balanceAfter  isReversed
571  SAVTX-1796327389378-165   2                 DEPOSIT          CASH           SAV-E2E-389338        500.00   2500.00       1
572  ADJTX-1796327389439-571   2                 REVERSAL         ADJUSTMENT     ADJ-REF-571-1796327... -500.00 2000.00       0
```
3. **Relevant Models & Methods:** `SavingsAccount` (`currentBalance`, `totalDeposited`, `totalWithdrawn`), `SavingsTransaction`, `FinancialAdjustment`; `SavingsService.createAdjustment()`.
4. **Original Event Trace:** Earlier pre-Phase 4B E2E tests posted `14` deposits of `500.00` (e.g., `SAVTX-1796327389378-165`, `JE-SAV-571-1796327389389`) and reversed all `14` (`ADJTX-1796327389439-571`, `ADJ-1796327389440`, `adj_je = NULL`). `createAdjustment()` subtracted `500.00` from `currentBalance` (`2,500 -> 2,000`), leaving `totalDeposited = 9,000.00` (`totalWithdrawn = 0.00`).
5. **Independent Calculation:**
   - Net valid transactions on `savings_account:2` (`SAV-MEM-TS-00001`): `2,000.00`.
   - `totalDeposited - totalWithdrawn = 9,000.00 - 0.00 = 9,000.00`.
   - Variance: `2,000.00 - 9,000.00 = -7,000.00` (`14 * -500.00`).
6. **Root Cause Classification:** **Incorrect accounting** (aggregate update omission in `createAdjustment`) + **missing records** (`14` pre-Phase 4B adjustments lacked GL entries).
7. **Resolution Status:** **FIXED IN PRODUCTION CODE & TESTED (Phase 4D); HISTORICAL `sakhi_setu` ROWS PRESERVED.** `createAdjustment()` now updates `totalDeposited` cleanly on `REVERSAL`, `CORRECTION_DEBIT`, and `CORRECTION_CREDIT` while preserving immutable transaction rows; verified in [ledger-phase4d.e2e-spec.ts](../apps/api/test/ledger-phase4d.e2e-spec.ts). Historical `-7,000.00` variance on accounts `#1` and `#2` is intentionally left untouched and reported by `LedgerReconciliationService`.

---

## Discrepancy 6: Pending Electronic Savings Credited Before Payment Confirmation

1. **Exact Read-Only SQL Queries:**
```sql
SELECT st.paymentMethod, st.verificationStatus, p.paymentStatus AS linked_payment_status, COUNT(*) AS cnt, SUM(st.amount) AS total_amt
FROM savings_transactions st
LEFT JOIN payments p ON p.paymentReference = st.transactionReference
GROUP BY st.paymentMethod, st.verificationStatus, p.paymentStatus;

SELECT p.id, p.paymentNumber, p.paymentMethod, p.paymentReference, p.amount, p.paymentStatus, p.verificationStatus,
       st.transactionNumber, st.verificationStatus AS sav_verif_status
FROM payments p
LEFT JOIN savings_transactions st ON st.transactionReference = p.paymentReference
WHERE p.id IN (1, 2);
```
2. **Actual SQL Result (`sakhi_setu`):**
```text
paymentMethod  verificationStatus  linked_payment_status  cnt  total_amt
ADJUSTMENT     VERIFIED            NULL                   14   -7000.00
BANK_TRANSFER  VERIFIED            NULL                   165  66000.00
CASH           VERIFIED            NULL                   195  79250.00
UPI            VERIFIED            NULL                   225  90000.00

id  paymentNumber    paymentMethod  paymentReference    amount   paymentStatus                  verificationStatus  transactionNumber  sav_verif_status
1   PAY-2026-00001   UPI            UPI-SANDBOX-990011  4666.66  CONFIRMED                      VERIFIED            NULL               NULL
2   PAY-2026-00002   UPI            UPI-SANDBOX-990012  500.00   RECORDED_PENDING_CONFIRMATION  UNVERIFIED          NULL               NULL
```
3. **Relevant Models & Methods:** `SavingsTransaction.verificationStatus`, `SavingsAccount.currentBalance`, `Payment.paymentStatus`, `JournalEntry`; `SavingsService.recordCollection()` ([savings.service.ts](../apps/api/src/savings/savings.service.ts#L187-L244)).
4. **Original Event Trace:**
   - In `sakhi_setu`, seeded electronic savings (`BANK_TRANSFER` `66,000.00`, `UPI` `90,000.00`) have no `Payment` rows because seeders bypassed `payments`, while `PAY-2026-00002` (`500.00`, `RECORDED_PENDING_CONFIRMATION`) is standalone.
   - Under runtime code (`SavingsService.recordCollection`), if an officer or member records a `UPI`/`BANK_TRANSFER` deposit *while* `PAY-2026-00002` is still `RECORDED_PENDING_CONFIRMATION`, `savTx.verificationStatus` is set to `'PENDING'`, **yet `SavingsAccount.currentBalance` immediately increases by `500.00` AND `JE-SAV-*` immediately debits `1002-BANK` / credits `2001-SAVINGS`**. If a subsequent webhook sends `PAYMENT_FAILED`, `SavingsAccount` remains falsely credited (`MISMATCH`).
5. **Independent Calculation:** Runtime fault reproduced in `ledger-phase4d.e2e-spec.ts`: posting `UPI` savings (`500.00`, `PENDING`) followed by `PAYMENT_FAILED` webhook creates `+500.00` member savings vs `0.00` settled bank cash (`+500.00` variance).
6. **Root Cause Classification:** **Incorrect accounting (policy-dependent premature revenue/liability recognition)** + **unresolved stakeholder policy** (Policy B).
7. **Resolution Status:** **UNRESOLVED / REQUIRES STAKEHOLDER APPROVAL (Policy Decision B).** Runtime cross-check rejects already-`FAILED` payments (`409`) and `LedgerReconciliationService` flags `PENDING` or failed-payment savings entries as `POLICY_PENDING` / `MISMATCH`, while the escrow vs post-confirmation fix is fully specified in [PENDING_FUNDS_DESIGN.md](./PENDING_FUNDS_DESIGN.md) awaiting formal sign-off.
