# SakhiSetu — Savings Reversal & Aggregate Correctness Audit

**Audited Code:** `SavingsService.createAdjustment()` in [savings.service.ts](../apps/api/src/savings/savings.service.ts)  
**Verified Regression Suites:** [ledger-reconciliation.spec.ts](../apps/api/src/reconciliation/ledger-reconciliation.spec.ts), [idempotency-concurrency.spec.ts](../apps/api/src/common/services/idempotency-concurrency.spec.ts), [ledger-phase4d.e2e-spec.ts](../apps/api/test/ledger-phase4d.e2e-spec.ts)

---

## 1. Seven-Point Reversal Verification Matrix

| Control Requirement | Pre-Phase 4D Status | Phase 4D Verified Implementation & Proof |
|---|---|---|
| 1. **Original journal entries remain immutable** | Partially met (`isReversed` mutated only original `SavingsTransaction`) | Verified: original `SAVINGS_TRANSACTION` JE (`JE-SAV-*`) & `DEPOSIT` tx amounts are never modified or deleted. Enforced at DB layer via triggers `trg_journal_entries_no_update`, `trg_journal_lines_no_delete`, `trg_savings_tx_no_delete`. |
| 2. **Reversals create separate compensating entries** | Phase 4B added `JE-ADJ-*` (`DR 2001-SAVINGS / CR 1001-CASH\|1002-BANK`) | Phase 4D routes compensating entries through `postBalancedJournalEntry()`, atomically updating `FinancialAccount.balance` alongside creating separate `ADJTX-*` & `JE-ADJ-*` records. |
| 3. **Savings account balances return to exact amount** | Working (`currentBalance` restored on `MEMBER` & `SHG_CORPUS`) | Verified on `MEMBER`, `SHG_CORPUS`, `SavingsSchedule.collectedTotal`, **and** `FinancialAccount.balance` (`1001-CASH` & `2001-SAVINGS`). |
| 4. **`totalDeposited` and aggregates stay consistent** | **BROKEN** (`-7,000.00` variance on `SAV-CORP-SHG-TS-WGL-001` & `SAV-MEM-TS-00001`) | **FIXED in Phase 4D:** `REVERSAL`, `CORRECTION_DEBIT`, and `CORRECTION_CREDIT` synchronize `totalDeposited` alongside `currentBalance`, preserving `currentBalance === totalDeposited - totalWithdrawn` without removing raw transaction history. |
| 5. **Reversal does not double-count or erase historical collections** | Missing guard allowed reversing a `REVERSAL` row (`transactionType` unchecked) | **FIXED in Phase 4D:** Added guard `if (dto.adjustmentType === 'REVERSAL' && origTx.transactionType !== 'DEPOSIT') throw new BadRequestException(...)`. Original `DEPOSIT` remains queryable (`isReversed = true`). |
| 6. **Duplicate & concurrent reversals rejected** | Atomic `isReversed=false` claim existed | Tested adversarially in Phase 4D: concurrent `Promise.all` reversals return `[201, 409]`; sequential repeat returns `409`; crash recovery with deterministic `ADJ-<sha256(idempotencyKey)>` blocks replay with `409`. |
| 7. **Reversal history is fully auditable** | Logged `AuditLog` & `FinancialAdjustment` | Verified `SAVINGS_REVERSAL` audit record carries `previousValues`, `newValues`, mandatory 10+ char `reason`, and `requestId`. |

---

## 2. Historical `sakhi_setu` Findings vs Disposable DB Regression Proof

- **Historical `sakhi_setu` (Untouched):** `14` `REVERSAL` rows (`-7,000.00`, e.g., `ADJTX-1796327389439-571` reversing `SAVTX-1796327389378-165`) predated Phase 4B/4D fixes, leaving `adj_je_count = 0` and `-7,000.00` `totalDeposited` aggregate variance on `SAV-CORP-SHG-TS-WGL-001` and `SAV-MEM-TS-00001`. Preserved intact and flagged automatically by `LedgerReconciliationService`.
- **Phase 4D Disposable MariaDB Proof (`ledger-phase4d.e2e-spec.ts`):**
  1. Deposit `₹400 CASH` -> Member balance `400.00`, `totalDeposited = 400.00`, `1001-CASH` +400.00.
  2. Concurrent reversal race (`Promise.all`) -> exact outcomes `[201, 409]`.
  3. Subsequent repeated reversal attempt -> `409 Conflict`.
  4. Final verified state: Member & `SHG_CORPUS` `currentBalance = 0.00`, `totalDeposited = 0.00`, `1001-CASH` delta = `0.00`, original JE untouched (`2` lines), `GET /reconciliation/ledger-audit?shgId=<id>` returns **`totalDiscrepancies = 0`**, `reversalsComplete = true`.
