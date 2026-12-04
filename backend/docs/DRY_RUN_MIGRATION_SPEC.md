# SakhiSetu — Dry-Run & Controlled Migration Execution Specification

**CLI Script:** [reconcile-dry-run.ts](../scripts/reconcile-dry-run.ts)  
**HTTP API Endpoints:**
- `GET /api/v1/reconciliation/historical-dry-run` (`?format=csv` optional) — `@RequirePermissions('payment:reconcile')`
- `POST /api/v1/reconciliation/historical-apply` — `@RequirePermissions('settings:manage')`

---

## 1. CLI & API Dry-Run Interfaces

### 1.1 Read-Only CLI Runner ([reconcile-dry-run.ts](../scripts/reconcile-dry-run.ts))

```bash
# JSON manifest export (strictly zero DB writes)
npx tsx scripts/reconcile-dry-run.ts --out /path/to/dry-run-manifest.json

# Auditor CSV export (strictly zero DB writes)
npx tsx scripts/reconcile-dry-run.ts --csv --out /path/to/dry-run-manifest.csv
```

Observed output against live `sakhi_setu`:
```text
DRY_RUN_MANIFEST_WRITTEN=...\sakhi-setu-dry-run.json HASH=6cb4bde22fde1283fc72a4a52ce4ffce58991b52243c1443853f15b2e5526e16 ELIGIBLE=433
DRY_RUN_MANIFEST_WRITTEN=...\sakhi-setu-dry-run.csv  HASH=6cb4bde22fde1283fc72a4a52ce4ffce58991b52243c1443853f15b2e5526e16 ELIGIBLE=433
```

CSV Columns Emitted:
`DiscrepancyID,Eligibility,SourceType,SourceID,SourceNumber,SourceReference,SHGId,MemberId,ProposedEntryNumber,EntryDate,Amount,DebitAccounts,CreditAccounts,Reason`

### 1.2 Live `sakhi_setu` Read-Only Dry-Run Manifest Summary (`databaseWriteExecuted: false`)

```json
{
  "dryRunOnly": true,
  "databaseWriteExecuted": false,
  "manifestHash": "6cb4bde22fde1283fc72a4a52ce4ffce58991b52243c1443853f15b2e5526e16",
  "summary": {
    "totalMissingRecordsScanned": 433,
    "eligibleCount": 433,
    "ineligibleCount": 0,
    "ambiguousCount": 0,
    "duplicateCount": 0,
    "eligibleByType": {
      "savingsDeposits": { "count": 360, "totalAmount": "141000.00" },
      "savingsAdjustments": { "count": 14, "totalAmount": "7000.00" },
      "loanDisbursements": { "count": 22, "totalAmount": "335000.00" },
      "loanRepayments": { "count": 37, "totalAmount": "140518.30" }
    },
    "totalProposedDebit": "623518.30",
    "totalProposedCredit": "623518.30",
    "isBatchBalanced": true
  }
}
```

### 1.3 Apply Endpoint Schema & Guardrails (`POST /api/v1/reconciliation/historical-apply`)

Defined in [reconciliation.dto.ts](../apps/api/src/reconciliation/dto/reconciliation.dto.ts) (`applyHistoricalMigrationSchema`):
- `approved`: literal `true` (`400 BadRequest` otherwise)
- `approvalReference`: trimmed string >= `10` characters (`400 BadRequest` otherwise)
- `expectedManifestHash`: 64-character SHA-256 hex digest matching fresh in-DB `generateDryRunManifest().manifestHash` (`409 Conflict` if any underlying record changed since dry-run review)
- Environment variable gate: `ALLOW_HISTORICAL_LEDGER_APPLY=true` must be explicitly enabled for the maintenance window (`403 Forbidden` otherwise)
- Permission gate: caller must hold `'settings:manage'` (`403 Forbidden` for `FINANCE_ADMIN` / `MEMBER` / `FIELD_OFFICER`)

---

## 2. Controlled Cutover Runbook (Future Authorized Execution Only)

> **CRITICAL GATE:** Do **NOT** execute Steps 3–5 on any production or shared database until stakeholders approve archival vs reconstruction disposition and take a verified physical backup.

1. **Pre-Migration Backup & Hash Freeze:**
   - Capture logical dump (`mysqldump --single-transaction --routines --triggers sakhi_setu > sakhi_setu_pre_p4e.sql`) and record baseline row counts (`31` SHGs, `166` members, `599` savings_tx, `22` loans, `225` journal_entries, `446` audit_logs).
2. **Dry-Run Sign-Off:**
   - Run `npx tsx scripts/reconcile-dry-run.ts --csv --out review.csv` and `GET /api/v1/reconciliation/historical-dry-run`.
   - Confirm `eligibleCount`, `ambiguousCount === 0`, `isBatchBalanced === true`, and archive `manifestHash` alongside written Governance Approval ID (`approvalReference`).
3. **Controlled Staging Drill (Verified Already in Phase 4E):**
   - Execute full dry-run -> apply -> idempotency -> `GET /api/v1/reconciliation/ledger-audit` pipeline on an isolated clone before touching target DB.
4. **Authorized Apply Window:**
   - Put application in maintenance / read-only traffic window, set `ALLOW_HISTORICAL_LEDGER_APPLY=true`, invoke `POST /api/v1/reconciliation/historical-apply` with signed `approvalReference` and exact `expectedManifestHash`, and immediately unset `ALLOW_HISTORICAL_LEDGER_APPLY`.
5. **Post-Apply Verification & Rollback Criterion:**
   - Run `GET /api/v1/reconciliation/ledger-audit` -> verify `journalsBalanced: true`, `accountClassificationValid: true`, `financialAccountBalancesSynchronized: true`, and `byStatus.MISSING_JOURNAL === 0`.
   - Re-run `GET /api/v1/reconciliation/historical-dry-run` -> verify `eligibleCount === 0`.
   - If any unexpected post-check failure occurs during maintenance window, restore `sakhi_setu_pre_p4e.sql` (do not delete append-only `JE-HIST-*` rows manually due to DB immutability triggers).
