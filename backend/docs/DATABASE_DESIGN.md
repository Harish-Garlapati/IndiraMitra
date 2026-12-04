# SakhiSetu Database Design & Indexing Strategy

- **Database Name:** `sakhi_setu`
- **Engine Verified Locally:** XAMPP `10.4.32-MariaDB` (InnoDB, `utf8mb4`, port `3306`)
- **Total Normalized Models:** 93 relational tables mapped via Prisma (`apps/api/prisma/schema.prisma`)

## Design Principles
1. **Dual Identifier Strategy:** Internal auto-increment integer primary keys (`id`) optimize joins and index density, while exposed API references use non-guessable UUIDv4 `publicId` fields (`@db.VarChar(36)`). Separate nullable `externalGovId` and `legacyCode` columns allow future LokOS/SERP mapping without polluting demo records.
2. **Monetary Precision:** All monetary columns use `DECIMAL(14,2)` paired with exact integer-paise `BigInt` arithmetic in TypeScript.
3. **Append-Only Financial Integrity:** `savings_transactions`, `journal_entries`, `journal_entry_lines`, `financial_adjustments`, `loan_repayments`, `repayment_allocations`, `receipts`, and `audit_logs` are never destructively updated or deleted. Corrections use `FinancialAdjustment` + reversal `SavingsTransaction` rows.
4. **Optimistic Concurrency Control:** `savings_accounts` and `loan_accounts` carry integer `version` columns verified atomically inside `$transaction(...)` blocks to prevent race-condition double posting.
5. **Key Composite & Query Indexes:**
   - Geographic filtering: `shgs(districtId, mandalId, villageId)`, `user_geographic_scopes(userId, scopeLevel)`
   - Financial date range queries: `savings_transactions(shgId, transactionDate)`, `loan_repayments(loanAccountId, repaymentDate)`, `emi_schedule(dueDate, status)`
   - Status & operations: `shgs(verificationStatus, operationalStatus)`, `grievances(status, priority)`, `reconciliation_exceptions(status)`, `offline_sync_events(fieldOfficerId, syncStatus)`
   - Unique idempotency & deduplication: `idempotency_records(idempotencyKey)`, `savings_transactions(transactionReference)`, `loan_repayments(paymentReference)`, `payment_provider_events(providerEventId)`, `offline_sync_events(clientEventUuid)`
