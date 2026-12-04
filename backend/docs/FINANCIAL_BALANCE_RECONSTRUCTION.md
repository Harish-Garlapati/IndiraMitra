# SakhiSetu — Financial Balance Reconstruction & Trial Balance Report

**Target System:** `sakhi_setu` (`10.4.32-MariaDB`, untouched pre-migration snapshot) & Reconstructed Post-Migration Projection / Verified Isolated Drill  
**Service Source:** `HistoricalMigrationService.generateDryRunManifest()` & `LedgerService.recalculateAccountBalancesFromJournal()`

---

## 1. Pre- vs Post-Migration Chart of Accounts Balance Reconstruction (`sakhi_setu`)

All 7 standard COA accounts evaluated deterministically from `sakhi_setu` (`manifestHash: 6cb4bde22fde1283fc72a4a52ce4ffce58991b52243c1443853f15b2e5526e16`):

| Account Code | Account Name | Type (Normal Side) | Cached `financial_accounts.balance` (Current) | Current GL Net (`225` JEs) | Migration Delta (`433` JEs) | Projected Post-Migration Balance | Subledger Derived Balance | Variance Before Migration | **Variance After Migration** |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| `1001-CASH` | SHG Cash in Hand | `ASSET` (`DR`) | `0.00` | `36,950.00` | `-7,350.00` | **`29,600.00`** | N/A (physical cash pooled) | — | — |
| `1002-BANK` | SHG Linked Bank Accounts | `ASSET` (`DR`) | `0.00` | `57,300.00` | `+192,868.30` | **`250,168.30`** | N/A (bank channel pooled) | — | — |
| `1101-LOANS` | Member Loan Receivable | `ASSET` (`DR`) | `0.00` | `0.00` | `+204,666.70` | **`204,666.70`** | `204,666.70` (`SUM(outstandingPrincipal)`) | `-204,666.70` | **`0.00`** |
| `2001-SAVINGS` | Member Savings Liability | `LIABILITY` (`CR`) | `0.00` | `94,250.00` | `+134,000.00` | **`228,250.00`** | `228,250.00` (net `VERIFIED` savings) | `-134,000.00` | **`0.00`** |
| `2101-EXT-LOANS` | External Borrowings Payable | `LIABILITY` (`CR`) | `0.00` *(created on apply)* | `0.00` | `+246,000.00` | **`246,000.00`** | `246,000.00` (`STREE_NIDHI` `86k` + `BANK_LINKED` `160k`) | `-246,000.00` | **`0.00`** |
| `4001-INT` | Loan Interest Income | `INCOME` (`CR`) | `0.00` | `0.00` | `+10,185.00` | **`10,185.00`** | `10,185.00` (`SUM(interestAllocated)`) | `-10,185.00` | **`0.00`** |
| `4002-FEES` | Penalty & Loan Fee Income | `INCOME` (`CR`) | `0.00` *(created on apply)* | `0.00` | `0.00` | **`0.00`** | `0.00` (`SUM(feeAllocated)`) | `0.00` | **`0.00`** |

---

## 2. Independent Double-Entry Trial Balance Proof

- **Current Live `sakhi_setu` Trial Balance (`225` JEs / `450` lines):**
  - Debit Balances: `36,950.00` (`1001-CASH`) + `57,300.00` (`1002-BANK`) = **`94,250.00`**
  - Credit Balances: `94,250.00` (`2001-SAVINGS`) = **`94,250.00`** *(Difference: `0.00`, but missing `433` operational events & `financial_accounts.balance = 0.00`)*
- **Projected Post-Reconstruction Trial Balance (`225 + 433 = 658` JEs):**
  - **Total Debit Balances (`ASSET`):** `29,600.00` (`1001-CASH`) + `250,168.30` (`1002-BANK`) + `204,666.70` (`1101-LOANS`) = **`484,435.00`**
  - **Total Credit Balances (`LIABILITY + INCOME`):** `228,250.00` (`2001-SAVINGS`) + `246,000.00` (`2101-EXT-LOANS`) + `10,185.00` (`4001-INT`) + `0.00` (`4002-FEES`) = **`484,435.00`**
  - **Trial Balance Spread (`Assets - Liabilities - Income`):** **`0.00` (`484,435.00 === 484,435.00`)**

---

## 3. Channel Decomposition (`1001-CASH` & `1002-BANK`) Verification

- **`1001-CASH` (`36,950.00` -> `29,600.00`, Delta `-7,350.00`):**
  - `+42,300.00` (`360` historical `CASH` savings deposits in SHGs `4..15`)
  - `-7,000.00` (`14` historical `CASH` savings reversals on `shgId=1`)
  - `-89,000.00` (`18` `INTERNAL_SHG` cash loan disbursements)
  - `+46,350.00` (`15` E2E `CASH` loan repayments `id 23..37`)
  - Sum of deltas = `42,300.00 - 7,000.00 - 89,000.00 + 46,350.00` = **`-7,350.00`** -> `36,950.00 - 7,350.00` = **`29,600.00`**.
- **`1002-BANK` (`57,300.00` -> `250,168.30`, Delta `+192,868.30`):**
  - `+98,700.00` (`360` historical `UPI`/`BANK_TRANSFER` savings deposits in SHGs `4..15`)
  - `+0.00` (`2` `STREE_NIDHI` & `2` `BANK_LINKED` external loans funded via `2101-EXT-LOANS`, not draining member bank corpus)
  - `+94,168.30` (`22` seeded `UPI`/`BANK_TRANSFER` loan repayments `id 1..22`)
  - Sum of deltas = `98,700.00 + 94,168.30` = **`+192,868.30`** -> `57,300.00 + 192,868.30` = **`250,168.30`**.

---

## 4. Subledger & Cached Aggregate Notes

1. **Savings Liability Parity:** `SUM(savings_accounts.currentBalance)` across all `166` `MEMBER` accounts = `228,250.00`; across all `31` `SHG_CORPUS` accounts = `228,250.00`; across all `599` `savings_transactions` (`585 DEPOSIT` `235,250.00` minus `14 REVERSAL` `7,000.00`) = `228,250.00`. Post-migration `2001-SAVINGS` matches at **`228,250.00`** (`0.00` variance).
2. **Legacy `totalDeposited` Aggregate Drift (`2` Rows Untouched):** On `sakhi_setu`, accounts `id=1` (`SAV-CORP-SHG-TS-WGL-001`: `currentBalance 19,000.00`, `totalDeposited 26,000.00`) and `id=2` (`SAV-MEM-TS-00001`: `currentBalance 2,000.00`, `totalDeposited 9,000.00`) carry a pre-Phase 4D `-7,000.00` metadata drift in `totalDeposited` (already fixed for all runtime transactions in `SavingsService.createAdjustment()`). Rebuilding GL balances leaves this non-posting summary column unchanged unless stakeholders separately authorize backfilling `totalDeposited`.
3. **Loan Subledger Parity:** All `22` `loan_accounts` satisfy `disbursedPrincipal (335,000.00) - totalRepaidPrincipal (130,333.30) = outstandingPrincipal (204,666.70)` matching `emi_schedule` (`67 PAID: 130,333.30`, `1 OVERDUE: 2,000.00`, `46 PENDING: 202,666.70`).
4. **Pending vs Confirmed Collections Visibility (Non-Mutating Reporting):**
   - `LedgerReconciliationService.auditLedger()` (`collectionsBreakdown`) and `ReportsService.getSummary()` (`kpis.collectionsBreakdown`) now expose `pendingCollections`, `confirmedCollections`, `failedCollections`, `reversedCollections`, and `availableFunds` without prematurely altering Policy B escrow accounting rules.
