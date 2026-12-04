# SakhiSetu — Phase 4C Staging Readiness, Accounting Policy Finalization & Release Validation Report

**Date:** 2026-12-04  
**Repository:** `C:\Users\haree\Downloads\New_app\sakhi-setu`  
**Branch:** `fix/phase-4-critical-security`  
**Baselines:**
- `750706b` (`tag: phase-4a-checkpoint`, `refactor/modular-architecture`) — Phase 3 modularization baseline
- `be619e4` — Pre-Phase 4A audit regression suite baseline
- `59203e5` (`tag: phase-4b-checkpoint`) — Phase 4A P0 security remediation baseline
- `161011c` (`tag: phase-4c-checkpoint`) — Phase 4B independent verification, financial integrity, offline sync & operational hardening baseline
- **Target Integration Mode:** `MOCK_SANDBOX` (`INTEGRATION_MODE=mock`; all 8 external adapters inactive)

---

## 1. Final Release Decision

### **Decision: `CONDITIONAL GO — controlled UAT`**  
*(Internal staging deployment and controlled UAT with synthetic data and `MOCK_SANDBOX` adapters is APPROVED. **`NO-GO`** for unsupervised live public-funds or real-PII production.)*

#### Blocking Conditions Before Any Live Public-Funds Production Decision
1. **Four Unresolved Financial & Governance Policies Not Yet Approved:** Cash dual-control verification, pending electronic (`UPI` / `BANK_TRANSFER`) savings escrow, savings withdrawal governance/quorum/reserves, and overdue EMI/late-fee accrual schedules remain unapproved and unimplemented (see [ACCOUNTING_POLICY_DECISIONS.md](./ACCOUNTING_POLICY_DECISIONS.md)).
2. **Database Hardening DDL Held Pending Change Window:** [phase4b_hardening_proposal.sql](../infrastructure/db/phase4b_hardening_proposal.sql) has been verified on a disposable staging database (`sakhi_setu_phase4c_staging`) but intentionally **not applied** to `sakhi_setu` (`10.4.32-MariaDB`), pending DBA snapshot and stakeholder change-window approval (see [DATABASE_MIGRATION_PLAN.md](./DATABASE_MIGRATION_PLAN.md)).
3. **Accounting General Ledger Parity & Seed Divergence:** Balanced journal entries currently omit historical seeded savings (`94,250.00` GL vs `228,250.00` net subledger) and seeded loans, leave `financial_accounts.balance` at `0.00`, map all lender categories identically to `CR 1001-CASH`/`1002-BANK`, lump fee income into `4001-INT`, and lack standalone `PaymentsService` GL postings (see [FINANCIAL_LEDGER_VALIDATION.md](./FINANCIAL_LEDGER_VALIDATION.md)).
4. **Docker / Linux Host Staging Runtime Checks `NOT EXECUTED`:** Docker CLI is unavailable (`DOCKER_UNAVAILABLE`) on the Windows build workstation, and WSL2 Ubuntu lacks `mysql`/`mysqldump` clients. Container builds, `docker-compose.yml` health/migration ordering, Nginx TLS/rate limiting, and Linux live encrypted backups remain **NOT EXECUTED** at container runtime (see [STAGING_DEPLOYMENT_RUNBOOK.md](./STAGING_DEPLOYMENT_RUNBOOK.md)).
5. **14 Production High/Moderate Advisories Requiring Coordinated Semver-Major Upgrades:** `0` critical vulnerabilities remain, while `9` production high advisories (`@nestjs/*` v12, `next` v16, `zod` v4) require phased major upgrades (see [DEPENDENCY_UPGRADE_PLAN.md](./DEPENDENCY_UPGRADE_PLAN.md)).

---

## 2. Summary of Phase 4C Verification & Code Hardening

During Phase 4C adversarial validation of webhook crash-recovery (`Process crash after business transaction before response persistence`), an actual crash-window gap was identified and closed without adding new features or inventing business policies:

| Hardening Change | File | Details & Verification |
|---|---|---|
| Atomic In-TX Idempotency Persistence | [idempotency.service.ts](../apps/api/src/common/services/idempotency.service.ts) | `checkOrExecute` now provides a `persistInTx(tx, responseBody)` hook executed inside the business `$transaction` (`idempotencyRecord.updateMany` from `102 -> 201`) across payments, savings collections, savings adjustments, and loan repayments, eliminating the split-brain crash window between financial commit and `idempotency_records` update. |
| Deterministic Adjustment References | [savings.service.ts](../apps/api/src/savings/savings.service.ts) | `createAdjustment()` now derives deterministic `ADJ-<sha256(idempotencyKey)>` and `ADJ-REF-<origId>-<sha256(idempotencyKey)>` identifiers and maps Prisma `P2002` to `409 Conflict`, ensuring even `CORRECTION_CREDIT` / `CORRECTION_DEBIT` cannot double-post after stale `102` lock cleanup. |
| Live-Mode Webhook Secret Fail-Fast | [env.validation.ts](../apps/api/src/config/env.validation.ts) | Added Zod `.superRefine` check failing API bootstrap at startup if `INTEGRATION_MODE=authorized_live` without `PAYMENT_WEBHOOK_SECRET`. |
| Phase 4C Crash & Webhook E2E Suite | [webhook-idempotency-phase4c.e2e-spec.ts](../apps/api/test/webhook-idempotency-phase4c.e2e-spec.ts) | Added end-to-end MariaDB adversarial tests covering sequential replay, concurrent duplicate webhooks (identical and distinct `providerEventId`), modified signed body, invalid secret, orphan out-of-order webhook, expired `102` lock recovery, and simulated post-commit `102` crash on both `CORRECTION_CREDIT` and loan repayments. |

---

## 3. Empirical Test & Runtime Verification Evidence

All tests below executed cleanly against the final hardened codebase using dedicated disposable MariaDB databases (`sakhi_setu_phase4c_staging`, `sakhi_setu_phase4c_restore`, `sakhi_setu_p4c_rb`); **no destructive mutations were run against `sakhi_setu`**.

| Verification Suite | Scope / Environment | Outcome | Exact Metrics |
|---|---|---|---|
| TypeScript Check (`npm run typecheck`) | All 5 monorepo workspaces | **PASSED** | `0` type errors |
| Linter (`npm run lint`) | `@sakhisetu/api` + `@sakhisetu/web` (`next lint`) | **PASSED** | `0` warnings, `0` errors |
| Production Build (`npm run build`) | Shared packages, NestJS API, Next.js `15.5.29` | **PASSED** | `0` build failures |
| Backend Unit Tests (`npm run test --workspace=@sakhisetu/api`) | Jest suite (incl. `idempotency-concurrency.spec.ts`, `env.validation.spec.ts`) | **PASSED** | `23 passed, 23 total` suites / `72 passed, 72 total` tests |
| Frontend Unit Tests (`npm run test --workspace=@sakhisetu/web`) | Vitest suite (incl. `offline-queue.test.ts`) | **PASSED** | `4 passed` files / `15 passed` tests |
| Backend E2E Tests (`npm run test:e2e --workspace=@sakhisetu/api`) | Disposable MariaDB `sakhi_setu_phase4c_staging` | **PASSED** | `5 passed, 5 total` suites / `23 passed, 23 total` tests |
| Playwright UI E2E (`node scripts/run-ui-e2e.mjs`) | Chrome UI workflows vs `sakhi_setu_phase4c_staging` | **PASSED** | `4 passed` (`21.2s`) |
| MariaDB Hardening DDL + App E2E Re-Run | `phase4b_hardening_proposal.sql` on `sakhi_setu_phase4c_staging` | **PASSED** | Applied cleanly; `v_unbalanced_journal_entries = 0`; re-ran `security-phase4b` & `webhook-idempotency-phase4c` (`2 passed / 7 passed`) |
| DB Negative Guards & Rollback DDL Drill | Disposable `sakhi_setu_phase4c_staging` & `sakhi_setu_p4c_rb` | **PASSED** | Rejected dup `SHG_CORPUS` (`1062`), dup `PRESIDENT` (`1062`), negative balance (`4025`), `audit_logs` / `journal_entries` / `savings_transactions` mutation (`1644`); verified FK-safe `ROLLBACK_DDL_VERIFIED_OK` |
| API Prod Mode & Restart Recovery | `NODE_ENV=production`, `ENABLE_SWAGGER=false` on port `4011` | **PASSED** | `/health -> ok`, `/health/ready -> ready`, `/api/docs -> 404`; restarted API process & authenticated `superadmin` cleanly |
| Windows Backup + SHA-256 + Clean Restore | `backup-db.ps1` + `restore-db.ps1` (`sakhi_setu_phase4c_staging` -> `sakhi_setu_phase4c_restore`) | **PASSED** | SHA-256 verified (`470D993ADDEE...094A1CF`), `restored_shgs=21`, `restored_unbalanced=0` |
| WSL2 Bash Syntax & OpenSSL AES-256 Encryption | WSL2 Ubuntu (`/usr/bin/bash`, `/usr/bin/openssl`) | **PASSED** | `BASH_SYNTAX_OK`, `WSL_OPENSSL_ROUNDTRIP_OK` (`-aes-256-cbc -pbkdf2 -iter 100000` + `sha256sum`) |
| Live DB Preservation Verification (`sakhi_setu`) | Read-only verification after all drills | **PASSED** | `shgs=31, members=166, savings_tx=599, loans=22, journal_entries=225, audit_logs=446`; `0` guard violations |
| Docker / Compose / Nginx / Linux MariaDB Backup Live Run | Container runtime unavailable (`DOCKER_UNAVAILABLE`) | **NOT EXECUTED** | Static inspection & WSL OpenSSL/bash checks completed; live Docker/Linux runtime execution required on staging host before UAT sign-off |

---

## 4. Deliverable Register & Ownership

| # | Document | Purpose | Primary Owner | Required Sign-Off Before Next Gate |
|---|---|---|---|---|
| 1 | [PHASE_4C_STAGING_READINESS_REPORT.md](./PHASE_4C_STAGING_READINESS_REPORT.md) | Overall validation evidence & go/no-go gate | Principal Architect / Security Lead | Release Manager (Staging Gate) |
| 2 | [FINANCIAL_LEDGER_VALIDATION.md](./FINANCIAL_LEDGER_VALIDATION.md) | 8-point accounting audit & COA/GL gap analysis | Financial Systems Architect | Chief Finance Officer / Comptroller |
| 3 | [ACCOUNTING_POLICY_DECISIONS.md](./ACCOUNTING_POLICY_DECISIONS.md) | Decision framework for 4 unresolved financial policies | Product / SERP Governance Lead | Finance + Audit + Governance Sign-off |
| 4 | [DATABASE_MIGRATION_PLAN.md](./DATABASE_MIGRATION_PLAN.md) | Hardening DDL pre-flight, execution, FK-safe rollback | Database Reliability Engineer (DBA) | DBA + Release Lead |
| 5 | [DEPENDENCY_UPGRADE_PLAN.md](./DEPENDENCY_UPGRADE_PLAN.md) | CVE exposure audit & phased NestJS 12 / Next 16 / Zod 4 plans | Application Security / Platform Lead | Engineering Lead |
| 6 | [STAGING_DEPLOYMENT_RUNBOOK.md](./STAGING_DEPLOYMENT_RUNBOOK.md) | Reproducible Compose/Nginx/TLS/backup staging SOP | DevSecOps Engineer | Infrastructure Lead |
| 7 | [UAT_TEST_PLAN.md](./UAT_TEST_PLAN.md) | Role-based manual & automated UAT validation script | QA Automation Lead | UAT Coordinator + Governance Lead |

---

## 5. Unresolved Risks Requiring Controlled Tracking

1. **High Operational Risk — Unapproved Financial Policies:** Allowing UAT testers to execute `CASH` or `UPI` flows does not validate cash-handover dual-control or electronic escrow rules until Policy Decisions A–D are ratified.
2. **Medium Infrastructure Risk — Unexecuted Docker/Nginx Runtime:** Container networking, MariaDB 10.11 healthcheck timing, Nginx `limit_req_zone`, and live TLS certificate termination cannot be certified until executed on the target Linux staging host.
3. **Medium Accounting Risk — Historical Demo Data GL Divergence:** Reporting dashboards aggregate subledger tables (`savings_accounts`, `loan_accounts`) rather than `journal_entry_lines` / `financial_accounts.balance`. Production cutover must start from a clean schema (`prisma migrate deploy` without demo seeders) plus verified opening GL balances.
4. **Low/Medium Supply-Chain Risk — Delayed Major Upgrades:** `body-parser`, `multer`, `lodash`, `js-yaml`, `postcss`, and `zod` high advisories have low/no direct code exposure today (except `body-parser` JSON parsing bounded by Nginx `5M` cap and Zod collections bounded by explicit schemas) but remain compliance findings until NestJS 12, Next.js 16, and Zod 4 upgrades are completed.
