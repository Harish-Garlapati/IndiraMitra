# SakhiSetu — Phase 4E Migration Verification Evidence & Release Decision

**Branch:** `fix/phase-4-critical-security`  
**Phase 4E Checkpoint:** `phase-4e-checkpoint` (`1f54001`)  
**Disposable Verification DBs:** `sakhi_setu_phase4e_test` & `sakhi_setu_p4e_iso_<uuid>` (created fresh, migrated, seeded, tested, and dropped cleanly)  
**Preserved DB (`sakhi_setu`):** **100% Untouched Throughout** (`31` SHGs | `166` Members | `599` Savings Transactions | `228,250.00` net savings | `22` Loan Accounts | `204,666.70` outstanding principal | `225` Journal Entries | `446` Audit Logs)

---

## 1. Automated Verification Matrix (Executed After Final Code Edit)

| Check / Suite | Target Environment | Outcome | Observed Counts / Metrics |
|---|---|---|---|
| `npm run typecheck` | All 5 workspaces (`shared-types`, `validation`, `config`, `api`, `web`) | **PASSED** | `0` TypeScript errors |
| `npm run lint` | `@sakhisetu/api` (`eslint`) + `@sakhisetu/web` (`next lint`) | **PASSED** | `0` ESLint warnings or errors |
| `npm run build` | Workspace packages + `nest build` + `next build` (`15.5.29`) | **PASSED** | Exit code `0` (`8` static/dynamic web routes built cleanly) |
| `npm run test --workspace=@sakhisetu/api` | Jest unit specs (`historical-migration.service.spec.ts`, `ledger-reconciliation.spec.ts`, + 23 suites) | **PASSED** | **`25 passed, 25 total` suites / `80 passed, 80 total` tests** |
| `npm run test --workspace=@sakhisetu/web` | Vitest unit specs | **PASSED** | **`4 passed (4)` files / `15 passed (15)` tests** |
| `npm run test:e2e --workspace=@sakhisetu/api` | Disposable `sakhi_setu_phase4e_test` + isolated `sakhi_setu_p4e_iso_*` | **PASSED** | **`7 passed, 7 total` suites / `29 passed, 29 total` tests** (`49.428 s`) |
| `node scripts/run-ui-e2e.mjs` | Playwright Chromium vs disposable `sakhi_setu_phase4e_test` | **PASSED** | **`4 passed (20.3s)`** (`ui-workflows.spec.ts` + `phase3-regression.spec.ts`) |
| `npx tsx scripts/reconcile-dry-run.ts` (JSON & `--csv`) | Read-only against live `sakhi_setu` | **PASSED** | `ELIGIBLE=433` (`ambiguous=0`, `ineligible=0`, `duplicate=0`), `isBatchBalanced: true`, `totalProposedDebit === totalProposedCredit === 623518.30`, `HASH=6cb4bde22fde1283fc72a4a52ce4ffce58991b52243c1443853f15b2e5526e16` |
| Live `sakhi_setu` Non-Modification Check | `C:\xampp\mysql\bin\mysql.exe` + `SHOW DATABASES` | **PASSED** | Exact counts/sums identical before & after; `0` residual temporary test DBs |

---

## 2. Phase 4E Functional & Adversarial E2E Proof ([migration-phase4e.e2e-spec.ts](../apps/api/test/migration-phase4e.e2e-spec.ts))

1. **RBAC & Environment Execution Guards:**
   - `MEMBER` token receives `403` on `/reconciliation/ledger-audit` and `/reconciliation/historical-dry-run`.
   - `FINANCE_ADMIN` (`payment:reconcile` without `settings:manage`) receives `403` on `/reconciliation/historical-apply`.
   - `SUPER_ADMIN` receives `403` on `/reconciliation/historical-apply` whenever `ALLOW_HISTORICAL_LEDGER_APPLY` is unset (`!='true'`).
   - `GET /reconciliation/historical-dry-run` (`JSON` & `?format=csv`) returns `dryRunOnly: true`, `databaseWriteExecuted: false`, `isBatchBalanced: true` with zero `JournalEntry` rows created.
2. **Integrity Hash Enforcement, Idempotent Historical Reconstruction & Full GL Equilibrium (Isolated DB):**
   - Submitting mismatched `expectedManifestHash` returns `409 Conflict`.
   - Approved `POST /reconciliation/historical-apply` with valid `manifestHash` reconstructs every missing historical journal entry in a single ACID transaction, rebuilds `financial_accounts.balance`, writes `AuditLog` (`HISTORICAL_JOURNAL_RECONSTRUCTION_APPLIED`), and returns `skippedDuplicates: 0`.
   - Re-running `GET /reconciliation/historical-dry-run` immediately afterward reports `eligibleCount: 0`; re-submitting `POST /reconciliation/historical-apply` reports `appliedCount: 0`.
   - Subsequent `GET /api/v1/reconciliation/ledger-audit` on the reconstructed DB returns **`journalsBalanced: true`**, **`accountClassificationValid: true`**, **`financialAccountBalancesSynchronized: true`**, and **`byStatus.MISSING_JOURNAL === 0`**.
3. **Savings Adjustment Lineage, Pending Collections Reporting & Unsupported Loan Reversals:**
   - Partial `CORRECTION_DEBIT` (`₹150` on `₹400 CASH` deposit) & compensating `CORRECTION_DEBIT` targeting an `ADJTX-*` row trace root `CASH` channel -> `1001-CASH`, preserving net `1001-CASH` parity (`cashAfterAdjRev === cashBeforeAdjRev`).
   - Attempting `adjustmentType: 'REVERSAL'` on a non-`DEPOSIT` adjustment row fails cleanly with `400 Bad Request`.
   - Recording a `₹200` unconfirmed `UPI` collection reflects explicitly in `collectionsBreakdown` (`pendingCollections: 200.00`, `confirmedCollections: 400.00`, `availableFunds: 250.00`) and `GET /reports/summary` (`kpis.collectionsBreakdown`).
   - Unapproved loan reversal endpoints (`/loans/1/disburse/reverse`, `/loans/repayments/1/reverse`) remain strictly absent (`404`).

---

## 3. Live `sakhi_setu` Non-Modification Proof

Observed immediately after completing `verify-phase4e.ps1` and CLI CSV dry-run:
```text
shgs  members  savings_tx  savings_sum  loans  out_prin   journal_entries  audit_logs
31    166      599         228250.00    22     204666.70  225              446
```
`sakhi_setu` remains 100% unmodified (`225` journal entries, `0` writes executed against it during Phase 4E).

---

## 4. Phase 4E Final Release Decision

### **Public-Funds Production Release:** **`NO-GO`** (Held Pending Governance Sign-Off & Approved Cutover)
### **Controlled Staging / UAT / Isolated Migration Drills:** **`GO`**

**Reasons & Preconditions Required Before Production Sign-Off:**
1. **Live/Target `sakhi_setu` Database Migration Remediated in Tooling, Held Behind Approval:** The `433` historical `MISSING_JOURNAL` gaps and stale `financial_accounts.balance` caches on `sakhi_setu` are now deterministically classified, provably reversible in isolated dry-run/apply drills (`6cb4bde...` -> `0` remaining gaps), and ready — **but must only be executed (`POST /reconciliation/historical-apply`) after written governance sign-off and backup**.
2. **Unresolved Stakeholder Accounting Policies (A–D) in [ACCOUNTING_POLICY_DECISIONS.md](./ACCOUNTING_POLICY_DECISIONS.md):**
   - **Policy A:** Cash collection maker-checker dual control (`savings:verify`).
   - **Policy B:** Electronic `UPI`/`BANK_TRANSFER` escrow settlement (`pendingBalance` / `1003-CLEARING` vs payment-first ordering).
   - **Policy C:** Savings withdrawal governance, SHG meeting resolution & loan-lien rules.
   - **Policy D:** Overdue EMI grace period, fee calculation/caps, external lender remittance pass-through, and loan disbursement/repayment reversal rules.
