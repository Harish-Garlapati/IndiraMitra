# SakhiSetu — Chart of Accounts Review & Event Journal Mapping

**Scope:** Double-entry COA definitions, business-event journal mappings, and economic representation fixes verified across [ledger.service.ts](../apps/api/src/common/services/ledger.service.ts), [organizations.seed.ts](../apps/api/prisma/seeders/organizations.seed.ts), [savings.service.ts](../apps/api/src/savings/savings.service.ts), and [loans.service.ts](../apps/api/src/loans/loans.service.ts).

---

## 1. Standard Chart of Accounts (`financial_accounts`)

| Code | Name | Type | Normal Balance | Phase 4D Status | Purpose |
|---|---|---|---|---|---|
| `1001-CASH` | SHG Cash in Hand (Demo) | ASSET | Debit | Active | Physical currency held by SHG/officers |
| `1002-BANK` | SHG Linked Bank Accounts (Demo) | ASSET | Debit | Active | SHG bank balances & digital collections (`UPI`/`BANK_TRANSFER`) |
| `1101-LOANS` | Member Loan Receivable (Demo) | ASSET | Debit | Active | Principal receivable from borrowing SHG members |
| `2001-SAVINGS` | Member Savings Liability (Demo) | LIABILITY | Credit | Active | Cumulative member savings deposits owed by SHG |
| `2101-EXT-LOANS` | External Borrowings Payable (Demo) | LIABILITY | Credit | **NEW (Phase 4D)** | Liability to external lenders (`STREE_NIDHI`, `BANK_LINKED`, `MF_PARTNER`) |
| `4001-INT` | Loan Interest Income (Demo) | INCOME | Credit | Active | Earned interest revenue collected on loan repayments |
| `4002-FEES` | Loan Fee & Penalty Income (Demo) | INCOME | Credit | **NEW (Phase 4D)** | Penalty/fee income strictly separated from `4001-INT` |
| *(Pending Policy B)* `2002-SAVINGS-PENDING` / `1003-CLEARING` | Electronic Savings Escrow / Clearing | LIABILITY / ASSET | Credit / Debit | **DESIGNED ONLY (Unapproved)** | Awaits stakeholder sign-off on **Policy B** ([PENDING_FUNDS_DESIGN.md](./PENDING_FUNDS_DESIGN.md)) |

*(Note: COA accounts currently have `shgId = NULL` globally. Per-SHG general ledger segmentation can be added in Phase 5 if SHG-level standalone balance sheets are required without joins.)*

---

## 2. Complete Event-to-Journal Accounting Matrix

### Savings Events

| Event | Trigger Endpoint / Service | Debit Account | Credit Account | Status / Special Rules |
|---|---|---|---|---|
| **Cash Collection** | `POST /savings/collections` (`CASH`) | `1001-CASH` | `2001-SAVINGS` | `VERIFIED` immediately *(Dual-control pending Policy A sign-off)* |
| **Confirmed UPI Collection** | `POST /savings/collections` (`UPI` + `CONFIRMED` `Payment`) | `1002-BANK` | `2001-SAVINGS` | Exact paise equality against `Payment.amount` enforced (`409` on mismatch) |
| **Confirmed Bank Transfer** | `POST /savings/collections` (`BANK_TRANSFER` + `CONFIRMED` `Payment`) | `1002-BANK` | `2001-SAVINGS` | Exact paise equality enforced (`409` on mismatch or `FAILED`) |
| **Pending Electronic Collection** | `POST /savings/collections` (`UPI`/`BANK_TRANSFER` without `CONFIRMED` `Payment`) | `1002-BANK` *(Current Defect)* | `2001-SAVINGS` *(Current Defect)* | Marked `PENDING` in tx yet credits balance/GL immediately. Flagged `POLICY_PENDING` by audit engine pending **Policy B** approval. |
| **Failed Payment Webhook** | `POST /payments/webhook` (`PAYMENT_FAILED`) | *None (Payment table only)* | *None* | No automatic GL entry in `PaymentsService`; if linked to an already-posted `PENDING` savings collection, `LedgerReconciliationService` flags `MISMATCH`. |
| **Adjustment Credit** | `POST /savings/adjustments` (`CORRECTION_CREDIT`) | `1001-CASH` (`CASH`) / `1002-BANK` (`UPI`/`BANK_TRANSFER`) | `2001-SAVINGS` | Updates `currentBalance` & `totalDeposited`; posts compensating JE (`JE-ADJ-*`) |
| **Adjustment Debit** | `POST /savings/adjustments` (`CORRECTION_DEBIT`) | `2001-SAVINGS` | `1001-CASH` / `1002-BANK` | Updates `currentBalance` & `totalDeposited` (`>= 0` guard); posts compensating JE |
| **Deposit Reversal** | `POST /savings/adjustments` (`REVERSAL`) | `2001-SAVINGS` | `1001-CASH` / `1002-BANK` | Full reversal of `DEPOSIT` only; marks `isReversed=true`, keeps original tx & JE immutable, updates `totalDeposited` |
| **Refund / Withdrawal** | *Not implemented* | *Policy C pending* (`2001-SAVINGS` DR) | *Policy C pending* (`1001-CASH`/`1002-BANK` CR) | Deferred until **Policy C** stakeholder sign-off (quorum, reserve floor, lien locks) |

### Loan Events

| Event | Trigger Endpoint / Service | Debit Account | Credit Account | Status / Special Rules |
|---|---|---|---|---|
| **Loan Sanction** | `POST /loans/applications/:id/approve` | *None (Off-balance-sheet)* | *None* | `SUBMITTED -> APPROVED -> SANCTIONED`; no funds moved yet |
| **Disbursement — Internal SHG Corpus** | `POST /loans/:id/disburse` (`lenderCategory = 'INTERNAL_SHG'`) | `1101-LOANS` | `1001-CASH` (`INTERNAL_CASH`) or `1002-BANK` (`BANK_TRANSFER`) | Consumes SHG's own cash/bank asset to originate member loan |
| **Disbursement — External Lender (`STREE_NIDHI`, `BANK_LINKED`, `MF_PARTNER`)** | `POST /loans/:id/disburse` (**Phase 4D Fixed**) | `1101-LOANS` | **`2101-EXT-LOANS`** | **Fixed in Phase 4D:** Recognizes external borrowing liability instead of draining SHG's `1002-BANK` |
| **Repayment — Principal Portion** | `POST /loans/:id/repayments` | `1001-CASH` / `1002-BANK` | `1101-LOANS` | Strictly derived via `allocateRepaymentAcrossEmis()` |
| **Repayment — Interest Portion** | `POST /loans/:id/repayments` | `1001-CASH` / `1002-BANK` | `4001-INT` | Cash-basis interest income recognized on collection |
| **Repayment — Fee Portion** | `POST /loans/:id/repayments` (**Phase 4D Fixed**) | `1001-CASH` / `1002-BANK` | **`4002-FEES`** | **Fixed in Phase 4D:** Separated from `4001-INT` into dedicated fee income account |
| **Loan Refund / Disbursement Reversal / Write-Off** | *Not implemented* | *Planned (`5001-LOAN-WAIVER` DR)* | *Planned (`1101-LOANS` CR)* | `LoanClosure.waiverAmount` is fixed at `'0.00'`; write-off policy deferred to stakeholders |

---

## 3. Why `1002-BANK` Was Wrong for External Loans

When a `STREE_NIDHI` or `BANK_LINKED` federation loan of `Rs 50,000` is sanctioned to a member, the funds originate from Stree Nidhi or the commercial bank — **not** from the SHG's own accumulated member savings sitting in `1002-BANK`.
- **Prior Bug:** Posting `DR 1101-LOANS 50,000 / CR 1002-BANK 50,000` falsely subtracted `50,000` from the SHG's bank cash asset (making SHG bank cash look artificially negative once external loans exceed savings!) and omitted the `50,000` liability owed to Stree Nidhi / the bank.
- **Phase 4D Correction:** External-lender disbursements now credit **`2101-EXT-LOANS` (`External Borrowings Payable`)** (`DR 1101-LOANS / CR 2101-EXT-LOANS`), keeping `1002-BANK` strictly accurate for SHG cash custody while preparing for future SHG-to-Bank principal pass-through settlement entries.
