# SakhiSetu — Reproducible Staging Deployment Runbook

**Target Mode:** Internal Staging & Controlled UAT (`INTEGRATION_MODE=mock` or `sandbox`; external adapters disabled)  
**Source Baseline:** `fix/phase-4-critical-security` (commit `161011c` + Phase 4C deliverables)

---

## 1. Environment & Container Verification Matrix (Strict Runtime Disclosure)

| Control / Verification Item | Configured Artifact | Runtime Verification Status | Notes / Pre-UAT Action |
|---|---|---|---|
| Non-root container user (`USER node`) & devDependencies pruned (`npm prune --omit=dev`) | [apps/api/Dockerfile](../apps/api/Dockerfile), [apps/web/Dockerfile](../apps/web/Dockerfile) | **NOT EXECUTED (`DOCKER_UNAVAILABLE`)** | Verified by static inspection; must run `docker compose build` + `docker exec ... id` on Linux staging host. |
| MariaDB `10.11` healthcheck & `migrate` service ordering (`service_completed_successfully`) | [docker-compose.yml](../docker-compose.yml) | **NOT EXECUTED (`DOCKER_UNAVAILABLE`)** | Local MariaDB `10.4.32` tested via Prisma `migrate deploy`; Docker Compose startup ordering must be verified on Linux host. |
| API Health (`/api/v1/health`), Readiness (`/api/v1/health/ready`), Swagger `404` & Restart Recovery | [health.controller.ts](../apps/api/src/health/health.controller.ts), [main.ts](../apps/api/src/main.ts) | **VERIFIED (Local Node 22 Production Build)** | Executed `NODE_ENV=production ENABLE_SWAGGER=false node apps/api/dist/main.js` -> `/health=ok`, `/health/ready=ready`, `/api/docs=404`, restarted & authenticated `superadmin`. |
| Production Secret Fail-Fast & Live Webhook Guard | [env.validation.ts](../apps/api/src/config/env.validation.ts) | **VERIFIED (Jest + Startup)** | Enforces 32+ char JWT secrets, 64-hex `PII_ENCRYPTION_KEY`, `WEBHOOK_SIMULATION_SECRET`, and `PAYMENT_WEBHOOK_SECRET` when `authorized_live`. |
| MariaDB TLS (`sslaccept=strict` & `--ssl-ca`) | `.env` / [docker-compose.yml](../docker-compose.yml) / [backup-db.sh](../scripts/backup-db.sh) | **NOT EXECUTED** | Connection string & `MYSQL_SSL_FLAG` hooks documented; enable TLS certs on managed/staging MariaDB before non-loopback DB links. |
| Nginx TLS, Security Headers (`CSP`, `Permissions-Policy`), Auth `10r/m` & API `120r/m` Rate Limits, `/api/docs -> 404` | [infrastructure/nginx/sakhisetu.conf](../infrastructure/nginx/sakhisetu.conf) | **NOT EXECUTED (`DOCKER_UNAVAILABLE`)** | Static config inspected; execute `nginx -t` and HTTP `429` burst test on staging reverse proxy. |
| Backup Checksum, Compression & Clean Restore | [backup-db.ps1](../scripts/backup-db.ps1), [restore-db.ps1](../scripts/restore-db.ps1) | **VERIFIED (Windows MariaDB Drill)** | `.sql.zip` + SHA-256 verified and restored into clean `sakhi_setu_phase4c_restore` (`21` SHGs, `0` unbalanced JEs). Note: Windows `.ps1` compresses without encryption; use `.sh` + OpenSSL on Linux staging/prod. |
| Linux Encrypted Backup Script & OpenSSL AES-256-CBC PBKDF2 Roundtrip | [backup-db.sh](../scripts/backup-db.sh), [restore-db.sh](../scripts/restore-db.sh) | **PARTIALLY VERIFIED (WSL2 Bash + OpenSSL Verified; Live `mysqldump` in `.sh` NOT EXECUTED)** | `bash -n` (`BASH_SYNTAX_OK`) and `openssl enc -aes-256-cbc -pbkdf2 -iter 100000` + `sha256sum` verified in WSL2; live DB dump via `.sh` must be tested on Linux staging host with `mysql-client`. |

---

## 2. Staging Prerequisites & Secrets Generation (DevSecOps Owner)

Never use default or `.env.example` placeholder secrets in staging. Generate fresh staging secrets on the Linux Docker host:

```bash
cat > .env.staging <<EOF
MYSQL_PASSWORD=$(openssl rand -hex 24)
MYSQL_ROOT_PASSWORD=$(openssl rand -hex 24)
APP_ENV=staging
JWT_ACCESS_SECRET=$(openssl rand -hex 48)
JWT_REFRESH_SECRET=$(openssl rand -hex 48)
PII_ENCRYPTION_KEY=$(openssl rand -hex 32)
WEBHOOK_SIMULATION_SECRET=$(openssl rand -hex 32)
# Leave empty in mock mode or set strong 32+ char key for sandbox webhook tests:
PAYMENT_WEBHOOK_SECRET=$(openssl rand -hex 32)
CORS_ORIGINS=https://staging-sakhisetu.internal.org
NEXT_PUBLIC_API_URL=https://staging-sakhisetu.internal.org/api/v1
ENABLE_SWAGGER=false
TRUST_PROXY_HOPS=1
INTEGRATION_MODE=mock
EOF
chmod 600 .env.staging
```

*(Ensure `sakhisetu.example.org` in [sakhisetu.conf](../infrastructure/nginx/sakhisetu.conf) and SSL cert paths `/etc/ssl/certs/sakhisetu.crt` + `/etc/ssl/private/sakhisetu.key` are updated to your staging domain and valid internal/ACM/Let's Encrypt TLS certs.)*

---

## 3. Reproducible Staging Deployment Procedure (Linux Docker Host)

Run these commands cleanly on the Linux staging server:

```bash
# 1. Verify exact release commit
git fetch --all --tags
git checkout fix/phase-4-critical-security
git log -n 1 --oneline

# 2. Build hardened non-root images and run migrate -> api -> web startup ordering
docker compose --env-file .env.staging build --no-cache
docker compose --env-file .env.staging up -d

# 3. Verify container startup sequence & non-root execution
docker compose --env-file .env.staging ps
docker inspect sakhisetu-migrate --format='{{.State.ExitCode}}'   # Expected: 0
docker exec sakhisetu-api id                                      # Expected: uid=1000(node) gid=1000(node)
docker exec sakhisetu-web id                                      # Expected: uid=1000(node) gid=1000(node)

# 4. Seed synthetic demo dataset ONLY on UAT staging (NEVER on production!)
docker compose --env-file .env.staging exec api npm run db:seed

# 5. Apply Database Hardening DDL proposal on staging & verify view
docker compose --env-file .env.staging exec -T mysql \
  sh -c 'mariadb -u root -p"$MARIADB_ROOT_PASSWORD" sakhi_setu' < infrastructure/db/phase4b_hardening_proposal.sql
docker compose --env-file .env.staging exec -T mysql \
  sh -c 'mariadb -u root -p"$MARIADB_ROOT_PASSWORD" -e "SELECT COUNT(*) FROM v_unbalanced_journal_entries;" sakhi_setu'
```

---

## 4. Mandatory Staging Host Verification Checklist (Must Pass Before Opening UAT)

Execute and archive output from all checks below on the Linux staging host (`DOCKER` / `Nginx` runtime gates):

1. **Nginx Config & Edge Security:**
   ```bash
   sudo cp infrastructure/nginx/sakhisetu.conf /etc/nginx/conf.d/sakhisetu.conf
   sudo nginx -t && sudo systemctl reload nginx
   curl -Ik https://staging-sakhisetu.internal.org/api/docs          # Expect: 404 Not Found
   curl -sI https://staging-sakhisetu.internal.org/api/v1/health | grep -iE 'strict-transport|x-frame|content-security-policy|permissions-policy'
   # Verify auth rate limit (10r/m burst 10): fire 25 requests -> observe 429 Too Many Requests
   for i in $(seq 1 25); do curl -s -o /dev/null -w "%{http_code}\n" https://staging-sakhisetu.internal.org/api/v1/auth/login -X POST; done | sort | uniq -c
   ```
2. **Container Health & Application Restart Recovery:**
   ```bash
   curl -fsS https://staging-sakhisetu.internal.org/api/v1/health
   curl -fsS https://staging-sakhisetu.internal.org/api/v1/health/ready
   docker compose --env-file .env.staging restart api
   sleep 5
   curl -fsS https://staging-sakhisetu.internal.org/api/v1/health/ready
   ```
3. **Encrypted Backup & Clean-Database Restore Drill:**
   ```bash
   export MYSQL_PWD="<staging-root-or-backup-pass>"
   export BACKUP_PASSPHRASE="$(openssl rand -hex 24)"
   export REQUIRE_ENCRYPTED_BACKUP=true
   # Export backup using host/container mysqldump and restore into staging verify DB:
   ./scripts/backup-db.sh sakhi_setu /var/backups/sakhisetu
   LATEST_ENC=$(ls -t /var/backups/sakhisetu/*.sql.gz.enc | head -1)
   ./scripts/restore-db.sh "$LATEST_ENC" sakhi_setu_restore_verify
   ```
4. **TLS Database Verification (Managed DB / SSL Staging):**
   - Configure MariaDB SSL certificates, connect via `?sslaccept=strict` in `DATABASE_URL` and `MYSQL_SSL_FLAG="--ssl-ca=/etc/ssl/certs/db-ca.pem"`, and verify `SHOW STATUS LIKE 'Ssl_cipher';` returns an active cipher.

---

## 5. Rollback & Incident Recovery

- **Application Rollback:** `git checkout phase-4c-checkpoint` -> `docker compose --env-file .env.staging up -d --build`.
- **Database Hardening Rollback:** Execute the verified FK-safe rollback SQL documented in [DATABASE_MIGRATION_PLAN.md](./DATABASE_MIGRATION_PLAN.md#6-empirically-tested-fk-safe-rollback-strategy).
- **Point-in-Time Recovery:** Restore verified `.sql.gz.enc` artifact via `./scripts/restore-db.sh` into a temporary DB, verify `v_unbalanced_journal_entries = 0`, then promote.
