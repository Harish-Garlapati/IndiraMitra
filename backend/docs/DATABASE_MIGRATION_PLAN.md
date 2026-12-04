# SakhiSetu — Phase 4B Database Hardening Migration & Validation Plan

**Target Hardening SQL:** [infrastructure/db/phase4b_hardening_proposal.sql](../infrastructure/db/phase4b_hardening_proposal.sql)  
**Target Engine:** MariaDB `10.4.32` (Local Dev/XAMPP) / MariaDB `10.11` (Staging `docker-compose.yml`), InnoDB, `utf8mb4_unicode_ci`  
**Status:** Verified end-to-end (apply + negative guards + app E2E compatibility + FK-safe rollback) on disposable MariaDB databases (`sakhi_setu_phase4c_staging`, `sakhi_setu_p4c_rb`); **NOT APPLIED** to `sakhi_setu` per Phase 4C preservation rules.

---

## 1. Migration Impact Report

| Change Category | Affected Objects | Locking / Online DDL Behaviour in MariaDB 10.4+ | Operational Risk & Notes |
|---|---|---|---|
| **Virtual Generated Columns + Unique Indexes (3 tables)** | `savings_accounts` (`corpusGuardKey`), `shg_leadership` (`activeRoleGuard`), `field_assignments` (`activeShgAssignGuard`) | `ADD COLUMN ... VIRTUAL` is instantaneous metadata-only; `ADD UNIQUE INDEX` scans table (`ALGORITHM=INPLACE` where possible) and **fails if duplicate rows exist**. | Eliminates MariaDB `NULL != NULL` bypass on nullable composite unique constraints (`SHG_CORPUS` per SHG, active designation per SHG, active FO-to-SHG assignment). |
| **Domain `CHECK` Constraints (7 tables)** | `savings_accounts`, `savings_transactions`, `journal_entry_lines`, `loan_accounts`, `loan_repayments`, `payments` | Validates all existing rows during `ALTER TABLE`. Fails immediately if any existing row violates `>= 0`, `> 0`, `amount <> 0`, or single-sided debit/credit rules. | Prevents negative balances or two-sided/zero journal lines from bug or manual SQL error. |
| **Append-Only Immutability Triggers (5 triggers)** | `audit_logs` (before `UPDATE`, `DELETE`), `journal_entries` (before `UPDATE`), `journal_entry_lines` (before `DELETE`), `savings_transactions` (before `DELETE`) | Metadata lock on table during `CREATE TRIGGER`. Requires `TRIGGER` privilege for migration DB user (`root`/admin; app user `sakhisetu_app` does not need `SUPER`). **Note:** Prisma `$executeRawUnsafe` cannot invoke `DELIMITER` blocks; run via `mysql` CLI. | Enforces append-only financial/audit guarantees at DB layer even against direct SQL edits. |
| **Performance Composite Indexes (7 indexes)** | `login_sessions`, `payments` (2), `audit_logs`, `approval_requests`, `loan_repayments`, `idempotency_records` | **Critical InnoDB Discovery:** Because `payments` (`shgId`, `memberId`) and `audit_logs` (`actorUserId`) had implicit InnoDB auto-created FK indexes in `20261203192800_init/migration.sql`, adding composite indexes starting with those FK columns causes MariaDB to bind the FKs to the new composite indexes (`idx_pay_shg_created`, `idx_pay_mem_created`, `idx_audit_actor_created`). Dropping them during rollback raises `ERROR 1553` unless fallback FK indexes are created first! | Significantly speeds up session revocation, reconciliation lookups, approval queue scans, and stale lock cleanup. |
| **Monitoring View (1 view)** | `v_unbalanced_journal_entries` | Instant metadata create (`CREATE OR REPLACE VIEW`). | Enables fast scheduled parity check (`SELECT COUNT(*) FROM v_unbalanced_journal_entries` -> expected `0`). |

---

## 2. Pre-Migration Backup & Snapshot Requirements

Before running `phase4b_hardening_proposal.sql` on any staging or production database:
1. **Pause write traffic / enable maintenance window** (1–5 minutes for small/medium datasets; triggers & `CHECK` constraints acquire table metadata locks).
2. **Capture a verified compressed + SHA-256 + encrypted backup:**
   - Linux/Staging:
     ```bash
     export MYSQL_PWD="<db_pass>"
     export BACKUP_PASSPHRASE="<strong_passphrase>"
     export REQUIRE_ENCRYPTED_BACKUP=true
     ./scripts/backup-db.sh sakhi_setu /var/backups/sakhisetu
     ```
   - Windows XAMPP (local test only; add off-box encryption before real data):
     ```powershell
     powershell -NoProfile -ExecutionPolicy Bypass -File scripts\backup-db.ps1 -Database sakhi_setu -BackupDir .\backups
     ```
3. Verify backup integrity with `sha256sum -c <file>.sha256` (or `restore-db.ps1` checksum block) **before** executing DDL.

---

## 3. Pre-Migration Data Validation & Duplicate Detection Queries

Run this read-only diagnostic query first. Every single count **must equal `0`** before applying `phase4b_hardening_proposal.sql`:

```sql
SELECT
  (SELECT COUNT(*) FROM (SELECT shgId FROM savings_accounts WHERE accountScope='SHG_CORPUS' GROUP BY shgId HAVING COUNT(*) > 1) a) AS dup_corpus,
  (SELECT COUNT(*) FROM (SELECT shgId, designation FROM shg_leadership WHERE isCurrent=1 GROUP BY shgId, designation HAVING COUNT(*) > 1) b) AS dup_lead,
  (SELECT COUNT(*) FROM (SELECT fieldOfficerId, shgId FROM field_assignments WHERE isActive=1 AND shgId IS NOT NULL GROUP BY fieldOfficerId, shgId HAVING COUNT(*) > 1) c) AS dup_fa,
  (SELECT COUNT(*) FROM savings_accounts WHERE currentBalance < 0 OR totalDeposited < 0 OR totalWithdrawn < 0) AS bad_savacc,
  (SELECT COUNT(*) FROM savings_transactions WHERE amount = 0 OR balanceAfter < 0) AS bad_savtx,
  (SELECT COUNT(*) FROM journal_entry_lines WHERE NOT ((debit > 0 AND credit = 0) OR (credit > 0 AND debit = 0))) AS bad_jel,
  (SELECT COUNT(*) FROM loan_accounts WHERE sanctionedPrincipal <= 0 OR outstandingPrincipal < 0 OR outstandingInterest < 0 OR outstandingFees < 0) AS bad_loans,
  (SELECT COUNT(*) FROM loan_repayments WHERE totalAmount <= 0) AS bad_repay,
  (SELECT COUNT(*) FROM payments WHERE amount <= 0) AS bad_pay,
  (SELECT COUNT(*) FROM (SELECT je.id FROM journal_entries je JOIN journal_entry_lines jel ON jel.journalEntryId = je.id GROUP BY je.id HAVING ABS(SUM(jel.debit) - SUM(jel.credit)) > 0.001) u) AS unbalanced_journals;
```

### Actual Pre-Flight Results Observed on Live `sakhi_setu` (2026-12-04)
- `dup_corpus = 0`, `dup_lead = 0`, `dup_fa = 0`, `bad_savacc = 0`, `bad_savtx = 0`, `bad_jel = 0`, `bad_loans = 0`, `bad_repay = 0`, `bad_pay = 0`, `unbalanced_journals = 0` (**CLEAN — zero blocking violations**).
- Expired operational cleanup backlog observed as `0` (`expired_idem = 0`, `stale_rt = 0`, `stale_sess = 0`).

*(Note: If any duplicate `dup_lead` or `dup_fa` were found in a future populated DB, deactivate stale historical rows by setting `isCurrent = 0, endDate = NOW()` / `isActive = 0` on superseded records before migration.)*

---

## 4. Migration Execution Procedure (Target Staging / Future Prod)

```bash
# Execute using native mysql client (NOT Prisma $executeRaw, due to DELIMITER $$ triggers)
mysql -h "$DB_HOST" -P "${DB_PORT:-3306}" -u "$DB_ADMIN_USER" "$DB_NAME" < infrastructure/db/phase4b_hardening_proposal.sql
```

*(Note on `apps/api/prisma/schema.prisma`: Once applied permanently to staging/production via Prisma-tracked custom migration, align Prisma schema or mark migration applied cleanly via `prisma migrate resolve` so future `prisma migrate dev` shadow checks remain in sync.)*

---

## 5. Empirically Verified Post-Migration Validation Queries

Executed directly against `sakhi_setu_phase4c_staging` and `sakhi_setu_p4c_rb`:

1. **Journal Parity View:**
   ```sql
   SELECT COUNT(*) AS unbalanced_je_count FROM v_unbalanced_journal_entries;
   -- Expected & Observed: 0
   ```
2. **Negative Guard Smoke Checks (Execute ONLY on Disposable Staging/Test DBs!):**
   - Duplicate `SHG_CORPUS`: fails with `ERROR 1062 (23000): Duplicate entry '1' for key 'uq_savacc_single_corpus_per_shg'` (**Observed Pass**)
   - Duplicate active `shg_leadership` (`PRESIDENT`): fails with `ERROR 1062 (23000): Duplicate entry '1:PRESIDENT' for key 'uq_lead_single_active_designation'` (**Observed Pass**)
   - Negative `savings_accounts.currentBalance`: fails with `ERROR 4025 (23000): CONSTRAINT chk_savacc_non_negative_balance failed` (**Observed Pass**)
   - Mutation triggers (`UPDATE`/`DELETE` on `audit_logs`, `UPDATE` on `journal_entries`, `DELETE` on `journal_entry_lines`, `DELETE` on `savings_transactions`): fail with `ERROR 1644 (45000)` (**Observed Pass across all 5 triggers**)
3. **Application E2E Compatibility Under Hardened Schema:** Re-running `security-phase4b.e2e-spec.ts` & `webhook-idempotency-phase4c.e2e-spec.ts` passed **7/7 E2E tests** with all triggers, constraints, and virtual unique keys active.

---

## 6. Empirically Tested FK-Safe Rollback Strategy

Initial rollback testing on MariaDB 10.4.32 caught `ERROR 1553 (HY000): Cannot drop index 'idx_pay_shg_created': needed in a foreign key constraint`. Creating explicit standalone FK support indexes **before** dropping the composite indexes resolves this completely:

```sql
-- Verified cleanly against disposable MariaDB (ROLLBACK_DDL_VERIFIED_OK)
DROP VIEW IF EXISTS v_unbalanced_journal_entries;

DROP TRIGGER IF EXISTS trg_audit_logs_no_update;
DROP TRIGGER IF EXISTS trg_audit_logs_no_delete;
DROP TRIGGER IF EXISTS trg_journal_entries_no_update;
DROP TRIGGER IF EXISTS trg_journal_lines_no_delete;
DROP TRIGGER IF EXISTS trg_savings_tx_no_delete;

-- Recreate standalone FK support indexes BEFORE dropping FK-prefixed composite indexes
CREATE INDEX fk_pay_shg ON payments (shgId);
CREATE INDEX fk_pay_mem ON payments (memberId);
DROP INDEX idx_pay_shg_created ON payments;
DROP INDEX idx_pay_mem_created ON payments;

CREATE INDEX fk_audit_user ON audit_logs (actorUserId);
DROP INDEX idx_audit_actor_created ON audit_logs;

-- login_sessions already retains idx_sess_user(userId) from initial migration
DROP INDEX idx_sess_user_fam_end ON login_sessions;
DROP INDEX idx_areq_status_created ON approval_requests;
DROP INDEX idx_lrep_recorded_date ON loan_repayments;
DROP INDEX idx_idem_code_created ON idempotency_records;

ALTER TABLE savings_accounts
  DROP INDEX uq_savacc_single_corpus_per_shg,
  DROP COLUMN corpusGuardKey,
  DROP CONSTRAINT chk_savacc_non_negative_balance,
  DROP CONSTRAINT chk_savacc_non_negative_deposited,
  DROP CONSTRAINT chk_savacc_non_negative_withdrawn;

ALTER TABLE shg_leadership
  DROP INDEX uq_lead_single_active_designation,
  DROP COLUMN activeRoleGuard;

ALTER TABLE field_assignments
  DROP INDEX uq_fa_single_active_shg,
  DROP COLUMN activeShgAssignGuard;

ALTER TABLE savings_transactions
  DROP CONSTRAINT chk_savtx_nonzero_amount,
  DROP CONSTRAINT chk_savtx_non_negative_balance_after;

ALTER TABLE journal_entry_lines
  DROP CONSTRAINT chk_jel_non_negative,
  DROP CONSTRAINT chk_jel_single_sided_positive;

ALTER TABLE loan_accounts
  DROP CONSTRAINT chk_lacc_non_negative_balances;

ALTER TABLE loan_repayments
  DROP CONSTRAINT chk_lrep_positive_total;

ALTER TABLE payments
  DROP CONSTRAINT chk_pay_positive_amount;
```
