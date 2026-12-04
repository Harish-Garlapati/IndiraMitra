# SakhiSetu — Unresolved Accounting & Governance Policy Decisions

**Status:** **PENDING STAKEHOLDER APPROVAL (NONE IMPLEMENTED IN CODE)**  
**Purpose:** Formal decision register for four unresolved financial rules identified during Phase 4B and validated in Phase 4C. Engineering teams are **prohibited from guessing** these rules in application code until written sign-off is recorded below.

---

## Decision A: CASH Collection Dual Control

### Current Behaviour Observed in Code
- In [savings.service.ts](../apps/api/src/savings/savings.service.ts), `recordCollection()` marks `paymentMethod === 'CASH'` **immediately `VERIFIED`** (`verifiedByUserId = user.userId`, `verifiedAt = now()`), immediately increments `SavingsAccount.currentBalance`, and posts `DR 1001-CASH / CR 2001-SAVINGS`.
- Meanwhile, `ROLE_PERMISSION_MATRIX` in [packages/config/src/index.ts](../packages/config/src/index.ts) defines `savings:collect` (for `SUPER_ADMIN`, `VILLAGE_COORDINATOR`, `FINANCE_ADMIN`, `FIELD_OFFICER`, `CRP`, `SHG_PRESIDENT`, `SHG_TREASURER`) and `savings:verify` (for `SUPER_ADMIN`, `FINANCE_ADMIN`), **but no controller endpoint implements `savings:verify`**.
- [reconciliation.service.ts](../apps/api/src/reconciliation/reconciliation.service.ts) treats `CASH_RECORDED` payments as `UNVERIFIED_CASH` (`verificationStatus: 'PENDING_SUPERVISOR'`), creating an inconsistency between `Payment` (`PENDING_SUPERVISOR`) and `SavingsTransaction` (`VERIFIED`).

### Policy Questions Requiring Decision
1. Which roles may record cash collections (`FIELD_OFFICER`, `CRP`, `SHG_TREASURER`, `SHG_PRESIDENT`, `FINANCE_ADMIN`)?
2. Who independently confirms physical cash custody / deposit slip (`SHG_TREASURER`, `SHG_SUPERVISOR`, `MANDAL_ADMIN`, `FINANCE_ADMIN`)?
3. Must maker-checker prohibit the recorder (`recordedByUserId`) from confirming their own cash collection (`recordedByUserId !== verifiedByUserId`)?
4. When should member `SavingsAccount.currentBalance` become available — at cash receipt, or only after independent verification / cash-to-bank deposit slip reconciliation?

### Decision Options

| Option | Operational Workflow | Accounting & Schema Impact | Risk & Trade-Off |
|---|---|---|---|
| **Option A1 (Strict Maker-Checker Dual Control — Recommended for Public Funds)** | Recorder posts cash -> status `PENDING_VERIFICATION` / `CashCustodyBatch`. Supervisor/Finance Admin (different `userId`) verifies physical cash/bank pay-in slip via new `savings:verify` endpoint before final ledger availability. | Requires separate `pendingBalance` or pre-verification clearing account (`1003-CASH-IN-TRANSIT`), transitioning `DR 1001-CASH / CR 2001-SAVINGS` on confirmation (or `DR 1003 / CR 2002` at receipt). | **Safest** against cash-skimming/fictitious receipts. Requires timely supervisor sign-off SLA so member passbooks do not appear delayed in rural areas. |
| **Option A2 (Immediate Field Receipt + Thresholded Dual Control)** | Collections below a defined threshold (e.g., `<= Rs 2,000` per member/day) posted at meeting with quorum count as `VERIFIED`; cash above threshold or outside meeting requires `SHG_TREASURER`/`FINANCE_ADMIN` verification. | Conditional workflow + configurable `system_settings` threshold + audit flags on self-verified small entries. | Balances operational speed in villages with higher-value fraud protection, but leaves micro-collusion gap below threshold. |
| **Option A3 (Status Quo — Single-Actor Self-Verification)** | Field officer/treasurer collection becomes final `VERIFIED` immediately (`Payments` cash verification ignored). | Zero code change to `SavingsService`; remove unused `savings:verify` expectation or mark cash auto-verified in reconciliation. | **Unacceptable for public/grant funds:** single officer can fabricate or pocket cash collections without checker trail. |

- **Required Approvers:** State SERP/Finance Comptroller, Internal Audit Admin (`AUDIT_ADMIN`), District Operations Lead.
- **Decision Selected:** `[ ] Option A1` `[ ] Option A2 (Threshold: _______)` `[ ] Option A3 (Explicit Waiver Required)`
- **Signed / Date:** `_________________________`

---

## Decision B: Electronic Savings Escrow (`UPI` & `BANK_TRANSFER`)

### Current Behaviour Observed in Code
- When a `Payment` is **not** confirmed beforehand, `SavingsService.recordCollection()` with `UPI` or `BANK_TRANSFER` sets `SavingsTransaction.verificationStatus = 'PENDING'`, **yet immediately increments `SavingsAccount.currentBalance` and posts `DR 1002-BANK / CR 2001-SAVINGS`**.
- Conversely, if webhook confirmation (`POST /payments/webhook` -> `CONFIRMED`) arrives **after** `recordCollection()`, nothing promotes `SavingsTransaction.verificationStatus` from `'PENDING'` to `'VERIFIED'`.

### Policy Questions Requiring Decision
1. Should electronic (`UPI` / `BANK_TRANSFER`) savings become available in `currentBalance` only after signed webhook or bank-statement confirmation?
2. Should pending funds be isolated in a separate escrow balance (`pendingBalance` / clearing GL account `2002-SAVINGS-PENDING`) until settled?
3. How should gateway `PAYMENT_FAILED`, webhook timeout expiry, bank chargebacks/reversals, and `AMOUNT_MISMATCH` differences be settled against `SavingsTransaction`?

### Decision Options

| Option | Operational Workflow | Accounting & Schema Impact | Risk & Trade-Off |
|---|---|---|---|
| **Option B1 (Two-Phase Escrow Until Webhook Confirmation — Recommended)** | Collection submission logs `PENDING` payment/collection (`pendingBalance += amount`). `DR 1003-CLEARING / CR 2002-SAVINGS-PENDING`. Webhook `PAYMENT_CAPTURED` moves `pendingBalance -> currentBalance` (`DR 1002-BANK / CR 2001-SAVINGS` + reverses clearing) and sets `VERIFIED`. `PAYMENT_FAILED` auto-cancels pending escrow cleanly (`REJECTED`). | New migration adding `pendingBalance` (`Decimal(14,2)`) on `savings_accounts` + `1003-CLEARING`/`2002-SAVINGS-PENDING` COA + webhook-to-savings settlement handler. `AMOUNT_MISMATCH` freezes escrow pending Finance resolution (`POST /reconciliation/exceptions/:id/resolve`). | **Eliminates unbacked balances** from fake UTR entries or failed UPI mandates. Slightly delays passbook availability when webhooks lag. |
| **Option B2 (Payment-First Mandatory Ordering)** | Prohibit `POST /savings/collections` for `UPI`/`BANK_TRANSFER` unless a pre-existing `Payment` in status `'CONFIRMED'` (with matching reference & amount) already exists. | Minimal code change in `SavingsService.recordCollection` (reject if `!linkedPayment \|\| linkedPayment.paymentStatus !== 'CONFIRMED'`), plus UI flow generating payment intent before collection entry. | Very clean state machine, zero escrow accounts needed; breaks offline UPI reference recording unless queued as `Payment` intent first. |
| **Option B3 (Immediate Credit with Post-Facto Reversal)** | Keep immediate crediting; Finance manually reverses failed UPI entries from Reconciliation Exceptions screen. | No schema change; adds operational alert binding failed webhooks to mandatory adjustment queue. | Allows fraudulent withdrawal or loan eligibility inflation against uncollected fake UTRs before Finance notices failure. |

- **Required Approvers:** Finance Comptroller, Payment Gateway Integration Lead, Chief Compliance Officer.
- **Decision Selected:** `[ ] Option B1` `[ ] Option B2` `[ ] Option B3`
- **Signed / Date:** `_________________________`

---

## Decision C: Savings Withdrawals Governance & Accounting

### Current Behaviour Observed in Code
- `SavingsAccount` has a `totalWithdrawn` column (`Decimal(14,2)`), and [phase4b_hardening_proposal.sql](../infrastructure/db/phase4b_hardening_proposal.sql) enforces `totalWithdrawn >= 0`.
- **No withdrawal request, approval, or payout endpoint or UI exists.**

### Policy Questions Requiring Decision
1. Who can initiate a withdrawal request (only self `SHG_MEMBER`, or `SHG_PRESIDENT`/`SHG_TREASURER`/`FIELD_OFFICER` on behalf of member)? What exit scenarios exist (partial withdrawal vs full member exit/closure)?
2. What approvals & SHG meeting quorum rules apply (e.g., mandatory `MeetingResolution` reference + quorum %, dual SHG office-bearer approval + `FINANCE_ADMIN` checker)?
3. What minimum savings floor or loan-lien/guarantor lock must remain locked (`currentBalance - lockedCollateral >= withdrawalAmount`)?
4. Should withdrawal journal entries debit `2001-SAVINGS` and credit `1001-CASH`/`1002-BANK`, update `totalWithdrawn`, and prohibit withdrawing against unverified/pending balances?

### Decision Options

| Option | Operational Workflow | Accounting & Schema Impact | Risk & Trade-Off |
|---|---|---|---|
| **Option C1 (Resolution-Gated Withdrawal Workflow — Recommended)** | Member submits request -> SHG Meeting Resolution (`resolutionRef`) + Treasurer/Finance Maker-Checker verification -> enforces active-loan lien hold (e.g. `100%` of outstanding `INTERNAL_SHG` principal or configurable reserve floor) -> payout posts `SavingsTransaction` (`WITHDRAWAL`), increments `totalWithdrawn`, decrements `currentBalance`, posts `DR 2001-SAVINGS / CR 1001-CASH\|1002-BANK`. | New `SavingsWithdrawalRequest` model + ApprovalWorkflow `WF_SAVINGS_WITHDRAWAL` + RBAC permission `savings:withdraw` + pessimistic/optimistic `version` lock. | Protects SHG liquidity & prevents defaulting borrowers from draining savings before loan recovery. Higher governance friction for urgent needs. |
| **Option C2 (Emergency Partial Withdrawal Sub-Limit + Full Exit Path)** | Partial withdrawals up to `X%` of verified savings allowed via FO + Treasurer without full meeting; full withdrawal requires exit resolution & zero open loans. | Configurable `system_settings` cap + lien check. | Balances urgency and corpus protection; requires clear policy percentages. |

- **Required Approvers:** SHG Federation Policy Board, Legal/Compliance Lead, Finance Comptroller.
- **Decision Selected:** `[ ] Option C1` `[ ] Option C2` *(Reserve Floor / Lien Rule: `_________________`, Quorum Rule: `_______________`)*
- **Signed / Date:** `_________________________`

---

## Decision D: Overdue EMI Detection & Late-Fee Accrual

### Current Behaviour Observed in Code
- [loan-math.ts](../apps/api/src/loans/loan-math.ts) initializes every EMI `feeDue = '0.00'` and prioritizes repayments `Fees -> Interest -> Principal`.
- No scheduled job detects overdue EMIs (`dueDate < today` and `status IN ('PENDING', 'PARTIAL')`), flips `LoanAccount.status` to `'OVERDUE'`, or accrues late fees.
- `LoansService.recordRepayment()` currently credits `totalFeePaise` into **`4001-INT` (`Loan Interest Income`)** instead of a dedicated penalty/fee income account.

### Policy Questions Requiring Decision
1. **Grace Period:** How many calendar days after `EmiSchedule.dueDate` before an EMI becomes `OVERDUE` and/or triggers penalties (e.g., `0`, `5`, `7`, or `15` days)?
2. **Fee Calculation Method:** Fixed flat fee per overdue EMI vs percentage of overdue installment/principal (simple daily/monthly vs one-time)?
3. **Fee Cap:** Maximum cap per installment and/or percentage cap of sanctioned principal (critical for SHG microfinance social-lending norms)?
4. **Waiver Authority:** Which roles (`LOAN_ADMIN`, `DISTRICT_ADMIN`, `SUPER_ADMIN`, or SHG resolution-backed committee) can waive overdue fees (`LoanClosure.waiverAmount` or mid-term fee waiver)?
5. **Accrual Frequency:** Daily batch job vs monthly billing-cycle cron vs manual officer trigger?
6. **Journal Account Mapping:** Accrual basis (`DR 1103-FEE-REC / CR 4002-FEES` on assessment, then `DR Cash/Bank / CR 1103-FEE-REC` on payment) vs Cash basis (`DR Cash/Bank / CR 4002-FEES` only on receipt)?

### Decision Options

| Option | Policy Mechanics | Accounting & Technical Impact | Regulatory / Social Risk |
|---|---|---|---|
| **Option D1 (Cash-Basis Fee Assessment with Grace Period & Hard Cap — Recommended)** | Daily idempotent job checks `dueDate + graceDays < today`; transitions EMI `PENDING/PARTIAL -> OVERDUE` and assesses flat or `%` fee up to configured cap (`feeDue += fee`, `loan.outstandingFees += fee`). Separate COA `4002-FEES` credited on payment; authorized `LOAN_ADMIN` checker can waive with `reason`. | Add `gracePeriodDays`, `lateFeeRate`, `maxFeeCap` config (`system_settings` / loan product), new COA `4002-FEES` & `5001-FEE-WAIVER`, idempotent `EmiPenaltyLog` table preventing double daily runs. | Avoids recognizing uncollectible penalty income upfront (cash basis); respects SHG borrower protections via cap and grace days. |
| **Option D2 (Status-Only Overdue Tracking Without Financial Penalty)** | Automated job flips overdue EMIs & loans to `'OVERDUE'` after grace period, triggering SMS/Field Officer follow-up tasks without charging monetary penalties (`feeDue` stays `'0.00'`). | Job + status update only; no `4002-FEES` or fee-waiver accounting needed unless external lender passes through fees. | Lowest regulatory risk for zero-penalty government SHG schemes (`SERP`/`Stree Nidhi` subsidized tiers); zero deterrence for chronic wilful default. |
| **Option D3 (Accrual-Basis Daily Compounding Penalty)** | Daily compounding accrual recognizing income immediately (`DR 1103-FEE-REC / CR 4002-FEES`). | Requires fee receivable reversal entries on waivers/write-offs. | **Not recommended for SHG microfinance:** overstates income on distressed loans and risks predatory compounding complaints. |

- **Required Approvers:** Lending Operations Head (`LOAN_ADMIN` Sponsor), Finance Comptroller, Legal/Regulatory Officer.
- **Decision Selected:** `[ ] Option D1` `[ ] Option D2` `[ ] Option D3`  
  - Grace Days: `____` | Formula: `____________` | Cap: `__________` | Accrual Frequency: `________` | Waiver Roles: `______________` | GL Basis: `[ ] Cash` `[ ] Accrual`
- **Signed / Date:** `_________________________`
