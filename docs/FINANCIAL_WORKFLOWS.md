# SakhiSetu Financial Workflows & Accounting Guarantees

1. **Exact Integer-Paise Math:** All monetary parsing, additions, subtractions, EMI splits, and proportional allocations execute via `BigInt` integer paise (`1 INR = 100 paise`). No IEEE-754 floating-point math is used anywhere in currency computations.
2. **Savings Collection (`POST /api/v1/savings/collections`):**
   - Requires `idempotencyKey` checked via SHA-256 request hash in `idempotency_records`.
   - Enforces unique `transactionReference` (`409 Conflict` on duplicate).
   - Acquires optimistic concurrency lock (`version` increment check) on both member `SavingsAccount` and `SHG_CORPUS` `SavingsAccount`.
   - Generates verifiable `Receipt` (HMAC-SHA256 verification code) and balanced `JournalEntry` + `JournalEntryLine` rows.
   - Writes immutable `AuditLog`.
3. **Non-Destructive Reversals (`POST /api/v1/savings/adjustments`):**
   - Original transactions are never deleted or overwritten.
   - Marks original transaction `isReversed = true` and posts a separate `REVERSAL` transaction + `FinancialAdjustment` record after verifying balances cannot drop below zero.
4. **Loans & EMI Lifecycle:**
   - Loan applications capture `groupResolutionRef` and `resolutionDate`.
   - Maker-checker approval enforces `submittedByUserId !== approverUserId`.
   - Disbursement generates `LoanSchedule` and `EmiSchedule` with separated `principalDue`, `interestDue`, and `feeDue`.
   - Repayments allocate chronologically in strict `Fees -> Interest -> Principal` priority and auto-close loans (`LoanClosure`) when all balances reach `0.00`.
5. **Payments & Reconciliation:**
   - User-entered UPI/bank references start as `RECORDED_PENDING_CONFIRMATION` / `UNVERIFIED`.
   - Provider webhooks validate optional HMAC signatures, deduplicate `providerEventId`, flag mismatched amounts, and create `ReconciliationException` items for unmatched credits.
