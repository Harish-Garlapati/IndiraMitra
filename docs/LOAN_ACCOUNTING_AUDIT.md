# SakhiSetu — Loan Accounting & Subledger Parity Audit

**Audited Modules:** [loans.service.ts](../apps/api/src/loans/loans.service.ts), [loan-math.ts](../apps/api/src/loans/loan-math.ts), [ledger.service.ts](../apps/api/src/common/services/ledger.service.ts)  
**Regression Suites:** [loan-math.spec.ts](../apps/api/src/loans/loan-math.spec.ts), [financial-invariants.spec.ts](../apps/api/src/loans/financial-invariants.spec.ts), [ledger-phase4d.e2e-spec.ts](../apps/api/test/ledger-phase4d.e2e-spec.ts)

---

## 1. Loan Lifecycle Accounting & Controls Matrix

| Lifecycle Stage | Subledger / Balance Mutation | General Ledger Posting (Phase 4D Fixed) | Validation & Concurrency Controls |
|---|---|---|---|
| **Sanction (`POST /loans/applications/:id/approve`)** | `LoanApplication`: `SUBMITTED -> APPROVED \| REJECTED`; creates `LoanAccount` (`SANCTIONED`) | None (off-balance-sheet sanction commitment) | Maker-checker (`submittedByUserId !== user.userId`), `0 < sanctionedAmount <= requestedPrincipal`, rejects positive `sanctionedAmount` on `REJECTED`, atomic `status: 'SUBMITTED'` claim + `@unique loanApplicationId`. |
| **Disbursement — Internal SHG Corpus (`INTERNAL_SHG`)** | `LoanAccount`: `SANCTIONED -> ACTIVE`; sets `disbursedPrincipal`, `outstandingPrincipal`, `outstandingInterest`; creates `LoanSchedule` + `EmiSchedule` | `DR 1101-LOANS` (Loan Receivable) / `CR 1001-CASH` (`INTERNAL_CASH`) or `1002-BANK` (`BANK_TRANSFER`) | Atomic `updateMany(where: { id, status: 'SANCTIONED', version })` (`409` on concurrent double disbursement). |
| **Disbursement — External Lender (`STREE_NIDHI`, `BANK_LINKED`, `MF_PARTNER`)** | Same loan subledger & EMI schedule initialization | **`DR 1101-LOANS` / `CR 2101-EXT-LOANS`** (`External Borrowings Payable`, **Phase 4D Fix**) | Does **not** debit/drain SHG's `1002-BANK` member savings asset; external obligation tracked in `2101-EXT-LOANS`. |
| **Repayment (`POST /loans/:id/repayments`)** | `LoanRepayment` + `RepaymentAllocation`; updates `EmiSchedule` (`PAID`/`PARTIAL`), `outstandingPrincipal/Interest/Fees`, `totalRepaidPrincipal/Interest`; auto-creates `LoanClosure` at `0.00` | `DR 1001-CASH \| 1002-BANK` = Total; `CR 1101-LOANS` = Principal; `CR 4001-INT` = Interest; **`CR 4002-FEES` = Fees** (**Phase 4D Fix**) | `BigInt` paise `Fees -> Interest -> Principal` priority; rejects overpayment (`unappliedPaise > 0`); `IdempotencyService` (in-TX `201`), `@unique paymentReference`, optimistic `version` lock. |

---

## 2. Seeded `sakhi_setu` Findings vs Runtime Fixes

### Read-Only Subledger Verification on `sakhi_setu` (`22` Loan Accounts)
- `BANK_LINKED` (`2` loans, `160,000.00` disbursed, `31,666.66` prin repaid, `3,475.00` int repaid) -> `disb_je = NULL`, `repay_je = 0`
- `STREE_NIDHI` (`2` loans, `86,000.00` disbursed, `31,666.64` prin repaid, `3,800.00` int repaid) -> `disb_je = NULL`, `repay_je = 0`
- `INTERNAL_SHG` (`18` loans, `89,000.00` disbursed, `67,000.00` prin repaid, `2,910.00` int repaid) -> `disb_je = NULL`, `repay_je = 0`
- `outstanding_fees = 0.00` & `total_fee_allocated = 0.00` across all `37` repayments.
- **Loan Principal Subledger Parity (`LedgerReconciliationService` Check #2):** All `22` loan accounts satisfy `disbursedPrincipal - SUM(principalAllocated) === outstandingPrincipal` (`0` loan subledger principal mismatches on `sakhi_setu`), while all `22` disbursements and `37` repayments are flagged as `MISSING_JOURNAL` because [loans.seed.ts](../apps/api/prisma/seeders/loans.seed.ts) never generated GL entries.

### Phase 4D Technical Fixes Proven in [ledger-phase4d.e2e-spec.ts](../apps/api/test/ledger-phase4d.e2e-spec.ts)
1. **External vs Internal Loan Credit Segregation:** Disbursing `₹3,000.00` `STREE_NIDHI` loan via `STREE_NIDHI_TRF` credited `2101-EXT-LOANS` (`3,000.00`) and left `1002-BANK` delta at `0.00`.
2. **Fee vs Interest Income Segregation:** Repaying an EMI with `₹25.00` `feeDue` + `₹30.00` `interestDue` + `₹1,000.00` `principalDue` posted exact 4-line GL credits (`1101-LOANS: 1000.00`, `4001-INT: 30.00`, **`4002-FEES: 25.00`**).
3. **Adversarial Classification Enforcement:** Injecting a simulated external disbursement credited to `1002-BANK` into disposable `sakhi_setu_phase4d_test` caused `GET /api/v1/reconciliation/ledger-audit` to flag `MISCLASSIFIED_ACCOUNT` (`accountClassificationValid: false`) despite `SUM(DR) === SUM(CR)`.

---

## 3. Deferred Policy Items Requiring Stakeholder Sign-Off

1. **Automated Overdue EMI Detection & Late-Fee Schedule (Policy Decision D):** No scheduler accrues `feeDue`; grace period, rate/cap, waiver roles, and cash vs accrual GL recognition await stakeholder approval in [ACCOUNTING_POLICY_DECISIONS.md](./ACCOUNTING_POLICY_DECISIONS.md).
2. **External Federation Principal Pass-Through Settlement Workflow:** Tracking periodic bulk SHG bank transfers (`DR 2101-EXT-LOANS / CR 1002-BANK`) back to `STREE_NIDHI` or commercial banks.
3. **Loan Disbursement / Repayment Reversal & Waiver Write-Off (`5001-LOAN-WAIVER`):** Not yet implemented pending lending governance authorization.
