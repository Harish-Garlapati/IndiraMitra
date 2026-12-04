# SakhiSetu — Dependency Security & Phased Major Upgrade Plan

**Audit Baseline:** `npm audit --json` & `npm audit --omit=dev --json` on commit `161011c` (`fix/phase-4-critical-security`)  
**Policy:** Zero `npm audit fix --force` usage; zero critical advisories remain. Do **not** combine NestJS 12, Next.js 16, and Zod 4 in a single PR.

---

## 1. Current Vulnerability Inventory Summary

| Audit Scope | Critical | High | Moderate | Low | Info | Total |
|---|---|---|---|---|---|---|
| **Full Monorepo (`npm audit`)** | **`0`** | `13` | `12` | `3` | `0` | `28` |
| **Production Runtime Only (`npm audit --omit=dev`)** | **`0`** | `9` | `5` | `0` | `0` | `14` |

Every remaining **High** advisory requires a **semver-major** upgrade (`@nestjs/*` v12, `next` v16, `zod` v4, `@nestjs/cli` v12 dev-only).

---

## 2. Detailed Exposure Analysis of All 13 High-Severity Advisories

| Package & Installed Version | Advisory & Range | Vulnerable Code Path | Direct Code Path Exposure in SakhiSetu | Patched Target |
|---|---|---|---|---|
| **`body-parser`** (`1.20.4` / `1.20.9` / `2.4.0` via `@nestjs/platform-express@10.4.22`) | `GHSA-v422-hmwv-36x6` (invalid limit value DoS); `GHSA-27r3-jxmh-p828` (trailing bytes after compressed body DoS, `<1.20.9`) | `body-parser` inflation / `limit` option parsing on HTTP request bodies | **Low / Partially Exposed (Mitigated at Edge):** API registers `rawBody: true` JSON parsing in [main.ts](../apps/api/src/main.ts) without passing dynamic user-supplied `limit` options (`GHSA-v422` not reachable). `GHSA-27r3` affects compressed HTTP request bodies handled by `1.20.4`; bounded by Nginx `client_max_body_size 5M` and `30s` proxy timeout in [sakhisetu.conf](../infrastructure/nginx/sakhisetu.conf). | `@nestjs/platform-express@^12.6.3` |
| **`multer`** (`2.0.2` via `@nestjs/platform-express@10.4.22`) | `GHSA-xf7r-hgr6-v32p`, `GHSA-v52c-386h-88mc`, `GHSA-5528-5vmv-3xc2`, `GHSA-72gw-mp4g-v24j`, `GHSA-3p4h-7m6x-2hcm`, `GHSA-wc9g-mqfw-jrwm`, `GHSA-qvfw-j98x-7q72`, `GHSA-535w-7cp7-47q4`, `GHSA-q7qp-rjg7-q26m` | Multipart `FileInterceptor` / `FilesInterceptor` / `multer()` upload handlers | **NOT EXPOSED:** Repository search verified zero usages of `multer`, `FileInterceptor`, or `FilesInterceptor` in `apps/api/src` or `apps/web`. Only JSON metadata references are stored. | `@nestjs/platform-express@^12.6.3` (or `multer >=2.5.0`) |
| **`lodash`** (`4.17.21` via `@nestjs/swagger@7.4.2`, `@nestjs/config@3.3.0`) | `GHSA-r5fr-rjxr-66jc` (`_.template` imports code injection); `GHSA-xxjr-mmjv-4gpg` (Prototype Pollution in `_.unset`, `_.omit`, `_.pullAt`) | Invoking `_.template`, `_.unset`, `_.omit`, or `_.pullAt` on untrusted keys/templates | **NOT EXPOSED:** Repository search verified zero `lodash` imports or `_.template`/`_.omit`/`_.unset` calls across `apps/*` and `packages/*`. Only used internally by Swagger/Config schema generation at API startup/static inputs. | `@nestjs/swagger@^12.1.3`, `@nestjs/config@^12.1.1` |
| **`js-yaml`** (`4.1.0` via `@nestjs/swagger@7.4.2`) | `GHSA-mh29-5h37-fv8m`, `GHSA-h67p-54hq-rp68`, `GHSA-52cp-r559-cp3m`, `GHSA-5p4m-2wfm-xmqj`, `GHSA-2883-xcg3-v3hh` | Parsing untrusted YAML documents (`yaml.load`) with merge keys `<<` / `!!omap` | **NOT EXPOSED:** API does not parse untrusted user YAML uploads; Swagger OpenAPI spec is generated from TypeScript decorators only (`SwaggerModule.setup` disabled in `production`). | `@nestjs/swagger@^12.1.3` |
| **`postcss`** (`8.5.34` / `8.4.31` via `next@15.5.29` & Tailwind build toolchain) | `GHSA-qx2v-qp2m-jg93`, `GHSA-6g55-p6wh-862q`, `GHSA-fxqj-rqcc-2cmp`, `GHSA-r28c-9q8g-f849` | Parsing attacker-controlled CSS or `sourceMappingURL` at runtime or stringify output | **NOT EXPOSED IN RUNTIME:** `postcss` runs only at static CI/container build time (`next build`) on repository-controlled CSS (`apps/web/app/globals.css`), never on untrusted end-user CSS input. | `next@^16.5.0` |
| **`zod`** (`3.25.76` direct in `@sakhisetu/api`, `@sakhisetu/web`, `@sakhisetu/validation`) | `GHSA-mrhx-c7xc-m3w5` (`<4.6.6`: memory exhaustion validating oversized constrained collections) | Deep/oversized array/tuple validation with large min/max bounds against huge payloads | **LOW / BOUNDED EXPOSURE:** Largest array schema (`syncBatchSchema`) is hard-capped at `.max(50)` in [field-operations.service.ts](../apps/api/src/field-operations/field-operations.service.ts) and HTTP body size is capped at `5M` in Nginx, though JSON endpoints do parse Zod schemas. | `zod@^4.6.7` |
| **`@nestjs/config@3.3.0`**, **`@nestjs/platform-express@10.4.22`**, **`@nestjs/swagger@7.4.2`** | Direct package rollups for transitive advisories above (`@nestjs/core`, `lodash`, `body-parser`, `multer`, `js-yaml`) | Rollup warnings in npm tree | See component paths above (`body-parser` capped by Nginx; Swagger blocked in prod). | `@nestjs/config@^12.1.1`, `@nestjs/platform-express@^12.6.3`, `@nestjs/swagger@^12.1.3` |
| **`@nestjs/cli@10.4.9`**, **`glob@10.4.5`**, **`picomatch@4.0.1`**, **`tmp@0.0.33`** | Build/CLI dev-only advisories (`GHSA-5j98-mcp5-4vw2`, `GHSA-3g3m-2fjr-6pw4`, `GHSA-3v7f-55p6-f55p`, `GHSA-c2c7-rcm5-vvqj`, `GHSA-52f5-9888-hmc6`, `GHSA-ph9p-34f9-6g65`) | Developer build / CLI execution only (`devDependencies`) | **NOT PRESENT IN PRODUCTION:** Stripped via `npm prune --omit=dev` in [apps/api/Dockerfile](../apps/api/Dockerfile). Never executed against untrusted input at runtime. | `@nestjs/cli@^12.0.15` |

---

## 3. Recommended Upgrade Sequence

Execute upgrades **one isolated PR per step** after UAT completes and Policy Decisions A–D settle:

1. **Wave 1 — Zod 4 (`zod@^4.6.7` + `@hookform/resolvers`)**: Lowest runtime blast radius on infrastructure; updates validation layer first with full unit/E2E coverage.
2. **Wave 2 — NestJS 12 Stack (`@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express@^12.6.3`, `@nestjs/config@^12.1.1`, `@nestjs/swagger@^12.1.3`, `@nestjs/testing`, `@nestjs/cli@^12.0.15`)**: Clears all backend runtime & dev `high`/`moderate` advisories (`body-parser`, `multer`, `lodash`, `js-yaml`, `qs`).
3. **Wave 3 — Next.js 16 (`next@^16.5.0`, `eslint-config-next`, ESLint CLI migration)**: Upgrades frontend framework cleanly alongside React compatibility and replaces deprecated `next lint`.

---

## 4. Separate Major Migration Plans

### Plan 1: Zod `3.25.76` -> Zod `4.6.7` (PR #1 — Owner: Validation & API Lead)
- **Affected Workspaces:** `packages/validation`, `apps/api`, `apps/web` (`@hookform/resolvers`).
- **Expected Breaking Changes:**
  - `z.record(valueSchema)` vs `z.record(keySchema, valueSchema)` (`z.record(z.boolean())` in `visitSchema` and `z.record(z.unknown())` in `offlineSyncEventSchema` require explicit 2-arg `z.record(z.string(), ...)` in Zod 4!).
  - `error.errors` vs `error.issues` (our `ZodValidationPipe` and `env.validation.ts` already use `.issues`, minimizing breakage).
  - `.superRefine` / `ZodIssueCode.custom` signatures and `.refine` error formatting in `@hookform/resolvers` (must upgrade `@hookform/resolvers` to v5+ compatible with Zod 4).
- **Migration Steps:**
  1. Upgrade `zod@^4.6.7` across `packages/validation`, `apps/api`, `apps/web` + `@hookform/resolvers` v5+.
  2. Update `z.record(z.string(), z.boolean())` and `z.record(z.string(), z.unknown())` in [field-operations.service.ts](../apps/api/src/field-operations/field-operations.service.ts) and [packages/validation/src/index.ts](../packages/validation/src/index.ts).
  3. Run `npm run typecheck`, `env.validation.spec.ts`, Jest unit/E2E, and React Hook Form login/modal UI tests.

### Plan 2: NestJS `10.x` / Swagger `7.x` -> NestJS `12.x` / Swagger `12.x` (PR #2 — Owner: Backend Platform Lead)
- **Affected Workspace:** `apps/api` (`@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express`, `@nestjs/config`, `@nestjs/jwt`, `@nestjs/passport`, `@nestjs/throttler`, `@nestjs/swagger`, `@nestjs/testing`, `@nestjs/cli`, `@nestjs/schematics`).
- **Expected Breaking Changes:**
  - NestJS 11/12 Express v5 path matching rules: wildcard syntax and optional route params change under `path-to-regexp` v8 (audit `@Controller` paths, `AllExceptionsFilter`, global prefix exclusions).
  - `@nestjs/throttler` v6 vs NestJS 12 lifecycle DI compatibility and `ConfigModule` / `@nestjs/config@^12.1.1` typing updates.
  - `@nestjs/swagger@12` OpenAPI 3.1 schema defaults (`DocumentBuilder` & CLI plugin options) + Node >=20 requirement (satisfied: Node `22.x`).
  - Verify `rawBody: true` buffer preservation for `PaymentsController.webhook` HMAC signature checks with Express 5 `body-parser@2.x`.
- **Migration Steps:**
  1. Create branch `chore/upgrade-nestjs-12` from latest staging baseline.
  2. Update `@nestjs/*` core, Express adapter, Config, Swagger, and CLI packages together inside `@sakhisetu/api` (check `@nestjs/throttler` compatibility).
  3. Rebuild (`npm run build --workspace=@sakhisetu/api`) and execute **all** 23 unit suites + 5 API E2E suites (explicitly validating raw-body HMAC signatures in `security-phase4a/4b/4c`!).

### Plan 3: Next.js `15.5.29` -> Next.js `16.5.0` (PR #3 — Owner: Frontend Lead)
- **Affected Workspace:** `apps/web` (`next`, `eslint-config-next`, `react`/`react-dom` if peer requires React 19 upgrade check, Tailwind/PostCSS pipeline).
- **Expected Breaking Changes:**
  - `next lint` is **removed** in Next.js 16 (already flagged in build output!): run `npx @next/codemod@canary next-lint-to-eslint-cli .` and switch `apps/web/package.json` `"lint"` script to native ESLint CLI.
  - Async Request APIs (`params`, `searchParams`, `cookies`, `headers`) in App Router (`/admin/[section]`, `/member/[section]`) must be awaited if not already compliant.
  - Verify React 18 vs React 19 peer compatibility with `@radix-ui/*` and `recharts` (`2.15.0`) before bumping `next@16`.
  - Address workspace root lockfile detection warning (`outputFileTracingRoot` or removing stray `C:\Users\haree\package-lock.json` on dev host).
- **Migration Steps:**
  1. Run official Next.js 16 upgrade codemods & `next-lint-to-eslint-cli`.
  2. Update `apps/web` dynamic segment `params` handling if needed and verify Service Worker / PWA caching headers.
  3. Run `npm run typecheck`, `npm run lint`, `npm run build`, Vitest unit tests, and Playwright UI E2E (`1920px` down to `360px` mobile viewports).
