# SakhiSetu — Pending Electronic Savings Escrow & Settlement Design

**Status:** **DESIGN SPECIFICATION ONLY — NO UNAPPROVED POLICY IMPLEMENTED IN CODE**  
**Relevant Files:** [savings.service.ts](../apps/api/src/savings/savings.service.ts), [payments.service.ts](../apps/api/src/payments/payments.service.ts), [SavingsSection.tsx](../apps/web/features/member/sections/SavingsSection.tsx), [RecordSavingsModal.tsx](../apps/web/features/member/components/RecordSavingsModal.tsx), [ledger-reconciliation.service.ts](../apps/api/src/reconciliation/ledger-reconciliation.service.ts)

---

## 1. Current Behaviour Analysis (Reproduced Problem)

When a member or officer submits `POST /api/v1/savings/collections` with `paymentMethod = 'UPI' | 'BANK_TRANSFER'`:
1. [savings.service.ts](../apps/api/src/savings/savings.service.ts#L222-L244) checks `payments` for a matching `paymentReference`:
   - If a linked `Payment` exists and is `FAILED` or `AMOUNT_MISMATCH`, it throws `409 Conflict`.
   - If a linked `Payment` exists and is `CONFIRMED` with matching paise amount, `savTx.verificationStatus` becomes `'VERIFIED'`.
   - **Defect when Payment is `RECORDED_PENDING_CONFIRMATION` (or absent):** `savTx.verificationStatus` becomes `'PENDING'`, **yet**:
     - `SavingsAccount.currentBalance` & `totalDeposited` (both `MEMBER` and `SHG_CORPUS`) **immediately increase**;
     - `JournalEntry` **immediately debits `1002-BANK` and credits `2001-SAVINGS`**;
     - [SavingsSection.tsx](../apps/web/features/member/sections/SavingsSection.tsx#L88-L90) shows only a single `Current Balance` metric, making uncollected/unverified digital references indistinguishable from settled cash;
     - If a signed webhook later marks the linked `Payment` as `PAYMENT_FAILED`, `SavingsTransaction` stays credited in `currentBalance` unless manually reversed (`LedgerReconciliationService` flags this `MISMATCH`, as proven in `ledger-phase4d.e2e-spec.ts`).

---

## 2. Clear State & Balance Distinctions Required

| Concept | Definition | Included in Available Funds? | GL Representation (Escrow Model) |
|---|---|---|---|
| **Pending Funds (`PENDING`)** | Electronic `UPI`/`BANK_TRANSFER` collection recorded before signed webhook or bank-reconciliation confirmation | **No** | `DR 1003-CLEARING` / `CR 2002-SAVINGS-PENDING` |
| **Confirmed / Available Funds (`VERIFIED`)** | Gateway webhook `PAYMENT_CAPTURED` verified (matching exact amount) or supervisor-verified bank receipt | **Yes** | Moves to `currentBalance` (`DR 1002-BANK / CR 2001-SAVINGS`, clears escrow) |
| **Failed Funds (`REJECTED`)** | Signed webhook `PAYMENT_FAILED` or expired payment timeout | **No (`0.00`)** | Reverses clearing `DR 2002-SAVINGS-PENDING / CR 1003-CLEARING` cleanly |
| **Amount Mismatch (`DISPUTED`)** | Webhook `amount !== Payment.amount` -> `AMOUNT_MISMATCH` | **Frozen in Escrow** | Held in `pendingBalance` + `OPEN` `ReconciliationException` until `FINANCE_ADMIN` resolves |
| **Reversed Funds (`REVERSAL`)** | Non-destructive cancellation of an already-settled `DEPOSIT` | **No** | `DR 2001-SAVINGS / CR 1002-BANK` (`isReversed = true`) |

---

## 3. Candidate Implementation Models (Awaiting Stakeholder Policy Decision B)

### Option 1: True Pending Escrow Model (Recommended for Asynchronous Field + Gateway Flows)
- **Mechanism:** Collecting unconfirmed `UPI`/`BANK_TRANSFER` leaves `availableBalance` (`currentBalance`) unchanged, increments `SavingsAccount.pendingBalance`, posts `PENDING` tx + escrow GL (`DR 1003-CLEARING / CR 2002-SAVINGS-PENDING`).
- **Webhook Capture (`PAYMENT_CAPTURED`):** Atomically transitions linked `PENDING` `SavingsTransaction -> VERIFIED`, decrements `pendingBalance`, increments `currentBalance` & `totalDeposited`, updates `SavingsSchedule.collectedTotal`, and posts settlement GL (`DR 1002-BANK / CR 2001-SAVINGS` + reverse `1003/2002` clearing).
- **Webhook Failure (`PAYMENT_FAILED`):** Transitions `PENDING -> REJECTED`, decrements `pendingBalance` to `0.00`, reverses `1003/2002` clearing, leaving **available funds & member credit completely untouched** (`0` fictitious balances).
- **Webhook Mismatch / Refund:** `AMOUNT_MISMATCH` keeps escrow frozen and opens `AMOUNT_DIFF` exception. Gateway refunds/chargebacks emit `PAYMENT_REFUNDED` -> creates non-destructive `REVERSAL` adjustment if settled or voids escrow if pending.

### Option 2: Strict Post-Confirmation Model (Payment-First Ordering)
- **Mechanism:** `POST /savings/collections` rejects `UPI`/`BANK_TRANSFER` unless `linkedPayment?.paymentStatus === 'CONFIRMED'` with exact paise equality (requires no `pendingBalance` escrow column on `savings_accounts`).
- **Workflow Impact:** Member or officer initiates `POST /payments` -> waits for gateway `PAYMENT_CAPTURED` confirmation -> only then posts `SavingsTransaction` (`VERIFIED`).
- **Trade-Off:** Simpler accounting (`1002-BANK` / `2001-SAVINGS` only), **but** blocks Field Officers from queueing offline UPI collection entries when connectivity is intermittent unless offline queue submits `Payment` intent first.

---

## 4. Concrete Database, API & UI Changes Needed After Approval

1. **Database (`Prisma` + Migration):**
   - Option 1 only: Add `pendingBalance Decimal @default(0.00) @db.Decimal(14, 2)` and `CHECK (pendingBalance >= 0)` on `savings_accounts`; add `1003-CLEARING` (`ASSET`) and `2002-SAVINGS-PENDING` (`LIABILITY`) to `financial_accounts`; add `linkedPaymentId` foreign key on `savings_transactions`.
2. **Backend API (`SavingsService`, `PaymentsService`):**
   - Implement `POST /api/v1/savings/transactions/:id/verify` enforcing RBAC permission `'savings:verify'`.
   - Extend `PaymentsService.handleSignedWebhook()` so confirmed/failed payment webhooks atomically settle or reject linked `'PENDING'` `SavingsTransaction`s inside the webhook `$transaction`.
3. **Frontend UI ([SavingsSection.tsx](../apps/web/features/member/sections/SavingsSection.tsx), [RecordSavingsModal.tsx](../apps/web/features/member/components/RecordSavingsModal.tsx)):**
   - Replace single `Current Balance` header card with clear 2-card display: **Available (Verified) Balance** vs **Pending Clearance (Escrow)**, plus transaction badges differentiating `PENDING`, `VERIFIED`, `REJECTED`, and `REVERSED`.
   - Update `RecordSavingsModal.tsx` to inform users when selecting `UPI` / `Bank Transfer` that funds enter pending clearance until gateway confirmation.
