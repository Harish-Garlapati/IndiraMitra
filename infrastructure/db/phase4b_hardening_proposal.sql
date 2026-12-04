-- ============================================================================
-- SakhiSetu Phase 4B — Proposed Database Integrity & Hardening Migration
-- Target Engine: MariaDB 10.4+ (InnoDB, utf8mb4_unicode_ci)
-- IMPORTANT: Review pre-flight duplicate checks on target DB before applying!
-- Do NOT execute automatically on populated databases without a verified backup.
-- ============================================================================

-- 1. Fix Nullable Composite Uniqueness on SHG_CORPUS savings_accounts
--    (MariaDB treats NULL != NULL in UNIQUE indexes, allowing duplicate SHG_CORPUS rows)
ALTER TABLE `savings_accounts`
  ADD COLUMN `corpusGuardKey` INT AS (CASE WHEN `accountScope` = 'SHG_CORPUS' THEN `shgId` ELSE NULL END) VIRTUAL,
  ADD UNIQUE INDEX `uq_savacc_single_corpus_per_shg` (`corpusGuardKey`);

-- 2. Enforce Single Active Office-Bearer per SHG & Designation
ALTER TABLE `shg_leadership`
  ADD COLUMN `activeRoleGuard` VARCHAR(64) AS (CASE WHEN `isCurrent` = 1 THEN CONCAT(`shgId`, ':', `designation`) ELSE NULL END) VIRTUAL,
  ADD UNIQUE INDEX `uq_lead_single_active_designation` (`activeRoleGuard`);

-- 3. Enforce Single Active SHG Assignment per Field Officer
ALTER TABLE `field_assignments`
  ADD COLUMN `activeShgAssignGuard` VARCHAR(64) AS (CASE WHEN `isActive` = 1 AND `shgId` IS NOT NULL THEN CONCAT(`fieldOfficerId`, ':', `shgId`) ELSE NULL END) VIRTUAL,
  ADD UNIQUE INDEX `uq_fa_single_active_shg` (`activeShgAssignGuard`);

-- 4. Financial & Amount CHECK Constraints
ALTER TABLE `savings_accounts`
  ADD CONSTRAINT `chk_savacc_non_negative_balance` CHECK (`currentBalance` >= 0),
  ADD CONSTRAINT `chk_savacc_non_negative_deposited` CHECK (`totalDeposited` >= 0),
  ADD CONSTRAINT `chk_savacc_non_negative_withdrawn` CHECK (`totalWithdrawn` >= 0);

ALTER TABLE `savings_transactions`
  ADD CONSTRAINT `chk_savtx_nonzero_amount` CHECK (`amount` <> 0),
  ADD CONSTRAINT `chk_savtx_non_negative_balance_after` CHECK (`balanceAfter` >= 0);

ALTER TABLE `journal_entry_lines`
  ADD CONSTRAINT `chk_jel_non_negative` CHECK (`debit` >= 0 AND `credit` >= 0),
  ADD CONSTRAINT `chk_jel_single_sided_positive` CHECK ((`debit` > 0 AND `credit` = 0) OR (`credit` > 0 AND `debit` = 0));

ALTER TABLE `loan_accounts`
  ADD CONSTRAINT `chk_lacc_non_negative_balances` CHECK (
    `sanctionedPrincipal` > 0
    AND `outstandingPrincipal` >= 0
    AND `outstandingInterest` >= 0
    AND `outstandingFees` >= 0
  );

ALTER TABLE `loan_repayments`
  ADD CONSTRAINT `chk_lrep_positive_total` CHECK (`totalAmount` > 0);

ALTER TABLE `payments`
  ADD CONSTRAINT `chk_pay_positive_amount` CHECK (`amount` > 0);

-- 5. Append-Only DB Protection Triggers (Audit Logs, Journal Entries, Savings Ledger)
DELIMITER $$
CREATE TRIGGER `trg_audit_logs_no_update` BEFORE UPDATE ON `audit_logs`
FOR EACH ROW BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'audit_logs is append-only; UPDATE prohibited';
END$$

CREATE TRIGGER `trg_audit_logs_no_delete` BEFORE DELETE ON `audit_logs`
FOR EACH ROW BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'audit_logs is append-only; DELETE prohibited';
END$$

CREATE TRIGGER `trg_journal_entries_no_update` BEFORE UPDATE ON `journal_entries`
FOR EACH ROW BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'journal_entries is immutable; use reversing entries';
END$$

CREATE TRIGGER `trg_journal_lines_no_delete` BEFORE DELETE ON `journal_entry_lines`
FOR EACH ROW BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'journal_entry_lines is immutable; DELETE prohibited';
END$$

CREATE TRIGGER `trg_savings_tx_no_delete` BEFORE DELETE ON `savings_transactions`
FOR EACH ROW BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'savings_transactions is append-only; DELETE prohibited';
END$$
DELIMITER ;

-- 6. Missing Performance & Query Indexes (Additive / Safe)
CREATE INDEX `idx_sess_user_fam_end` ON `login_sessions` (`userId`, `familyId`, `endedAt`);
CREATE INDEX `idx_pay_shg_created` ON `payments` (`shgId`, `createdAt`);
CREATE INDEX `idx_pay_mem_created` ON `payments` (`memberId`, `createdAt`);
CREATE INDEX `idx_audit_actor_created` ON `audit_logs` (`actorUserId`, `createdAt`);
CREATE INDEX `idx_areq_status_created` ON `approval_requests` (`status`, `createdAt`);
CREATE INDEX `idx_lrep_recorded_date` ON `loan_repayments` (`recordedByUserId`, `repaymentDate`);
CREATE INDEX `idx_idem_code_created` ON `idempotency_records` (`responseCode`, `createdAt`);

-- 7. Balanced Journal Audit View & Operational Maintenance Queries
CREATE OR REPLACE VIEW `v_unbalanced_journal_entries` AS
SELECT je.id, je.entryNumber, SUM(jel.debit) AS totalDebit, SUM(jel.credit) AS totalCredit
FROM journal_entries je
JOIN journal_entry_lines jel ON jel.journalEntryId = je.id
GROUP BY je.id, je.entryNumber
HAVING ABS(SUM(jel.debit) - SUM(jel.credit)) > 0.001;

-- Scheduled operational cleanup (run via cron / MariaDB Event Scheduler):
-- DELETE FROM `idempotency_records` WHERE `expiresAt` < NOW();
-- DELETE FROM `refresh_tokens` WHERE (`revokedAt` IS NOT NULL OR `expiresAt` < NOW()) AND `createdAt` < DATE_SUB(NOW(), INTERVAL 30 DAY);
-- DELETE FROM `login_sessions` WHERE `endedAt` IS NOT NULL AND `endedAt` < DATE_SUB(NOW(), INTERVAL 90 DAY);
