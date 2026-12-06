# IndiraMitra / SakhiSetu — Staging & Deployment Readiness Runbook

## 1. Network Architecture & Isolation

Deployment uses `backend/infrastructure/docker-compose.yml` with two isolated Docker networks:

- **`sakhisetu_internal` (`internal: true`)**: Connects `mysql` (MariaDB 10.11), `migrate`, and `backend` only. No host ports are published (`3306` is unreachable from host or public interfaces).
- **`sakhisetu_edge`**: Connects `nginx` to `frontend` (`3000`), `admin` (`3001`), and `backend` (`4000`). Only `nginx` publishes host ports (`80` and `443`).
- Persistent storage uses named Docker volumes `sakhisetu_mysql_data` (`/var/lib/mysql`) and `sakhisetu_uploads` (`/app/backend/uploads`).

Edge routing in `backend/infrastructure/nginx/templates/default.conf.template`:
- `https://${PRIMARY_HOST}` serves `frontend` (Member & Field Officer PWA) and proxies `/api/v1/` to `backend`.
- `https://${ADMIN_HOST}` serves `admin` (Admin Command Centre) and proxies `/api/v1/` to `backend` (separate subdomain preserves Admin root `/` and `/_next/static/*` assets without path rewriting).
- HTTP on port `80` serves ACME challenges (`/.well-known/acme-challenge/`) and redirects all other requests to HTTPS with HTTP `301`.
- Requests matching `^/api/docs` are terminated at Nginx with HTTP `404`.

---

## 2. Environment Variable Matrix

Copy `backend/infrastructure/.env.staging.example` to `backend/infrastructure/.env.staging` before running Docker Compose.

| Variable | Service(s) | Required | Visibility | Stage | Notes / Safe Example |
| --- | --- | --- | --- | --- | --- |
| `PRIMARY_HOST` | `nginx` | Required | Config | Runtime | `app.<your-domain>` |
| `ADMIN_HOST` | `nginx` | Required | Config | Runtime | `admin.<your-domain>` |
| `HOST_TLS_CERTS_DIR` | `nginx` | Optional | Config | Runtime | `./nginx/certs` (contains `fullchain.pem`, `privkey.pem`) |
| `HOST_CERTBOT_WEBROOT` | `nginx` | Optional | Config | Runtime | `./nginx/certbot` |
| `TLS_CERT_PATH` | `nginx` | Optional | Config | Runtime | `/etc/nginx/certs/fullchain.pem` |
| `TLS_KEY_PATH` | `nginx` | Optional | Config | Runtime | `/etc/nginx/certs/privkey.pem` |
| `FRONTEND_NEXT_PUBLIC_API_URL` | `frontend` | Optional | Public (client JS) | **Build Arg** | `/api/v1` (same-origin via Nginx) |
| `FRONTEND_NEXT_PUBLIC_ADMIN_URL` | `frontend` | Required | Public (client JS) | **Build Arg** | `https://admin.<your-domain>` |
| `ADMIN_NEXT_PUBLIC_API_URL` | `admin` | Optional | Public (client JS) | **Build Arg** | `/api/v1` (same-origin via Nginx) |
| `ADMIN_NEXT_PUBLIC_FRONTEND_URL` | `admin` | Required | Public (client JS) | **Build Arg** | `https://app.<your-domain>` |
| `API_INTERNAL_URL` | `frontend`, `admin` | Set in Compose | Internal | Build & Runtime | `http://backend:4000/api/v1` |
| `APP_ENV` | `backend` | Optional | Config | Runtime | `staging` or `production` |
| `NODE_ENV` | All apps | Set in Dockerfile/Compose | Config | Build & Runtime | `production` |
| `LOG_LEVEL` | `backend` | Optional | Config | Runtime | `log` / `warn` / `error` |
| `TRUST_PROXY_HOPS` | `backend` | Optional | Config | Runtime | `1` (single Nginx proxy in front of API) |
| `ENABLE_SWAGGER` | `backend` | Optional | Config | Runtime | Must remain `false` in staging/production |
| `INTEGRATION_MODE` | `backend` | Optional | Config | Runtime | Keep `mock` unless sandbox/live authorized |
| `CORS_ORIGINS` | `backend` | Required | Config | Runtime | Comma-separated HTTPS origins (`https://app...,https://admin...`) |
| `MARIADB_DATABASE` | `mysql`, `migrate`, `backend` | Optional | Config | Runtime | `indiramitra_staging` (never point at local `sakhi_setu`) |
| `MARIADB_USER` | `mysql`, `migrate`, `backend` | Required | Secret | Runtime | Dedicated DB user, e.g. `indiramitra_app` |
| `MARIADB_PASSWORD` | `mysql`, `migrate`, `backend` | Required | Secret | Runtime | Generated random password |
| `MARIADB_ROOT_PASSWORD` | `mysql` | Required | Secret | Runtime | Distinct generated root password |
| `JWT_ACCESS_SECRET` | `backend` | Required | Secret | Runtime | >= 32 chars, unique |
| `JWT_REFRESH_SECRET` | `backend` | Required | Secret | Runtime | >= 32 chars, unique (different from access secret) |
| `JWT_ACCESS_TTL` | `backend` | Optional | Config | Runtime | `15m` |
| `JWT_REFRESH_TTL_DAYS` | `backend` | Optional | Config | Runtime | `7` |
| `PII_ENCRYPTION_KEY` | `backend` | Required | Secret | Runtime | Exact 64 hex chars (32 bytes) |
| `WEBHOOK_SIMULATION_SECRET` | `backend` | Required | Secret | Runtime | >= 16 chars (`>=32` recommended) |
| `PAYMENT_WEBHOOK_SECRET` | `backend` | Conditional | Secret | Runtime | Required only if `INTEGRATION_MODE=authorized_live` |
| `THROTTLE_TTL_SECONDS` | `backend` | Optional | Config | Runtime | `60` |
| `THROTTLE_LIMIT` | `backend` | Optional | Config | Runtime | `120` |
| `AUTH_THROTTLE_LIMIT` | `backend` | Optional | Config | Runtime | `20` |

> **Important:** `NEXT_PUBLIC_*` values are compiled into browser bundles by `next build`. Changing domain URLs requires rebuilding `frontend` and `admin` images with updated build args.

---

## 3. Generating Independent Secrets

Run on a trusted host and populate `backend/infrastructure/.env.staging` (never reuse secrets across fields or environments):

```bash
# Cryptographic keys (each command produces an independent 256-bit hex secret)
openssl rand -hex 32   # -> JWT_ACCESS_SECRET
openssl rand -hex 32   # -> JWT_REFRESH_SECRET
openssl rand -hex 32   # -> PII_ENCRYPTION_KEY (exact 64 hex characters)
openssl rand -hex 32   # -> WEBHOOK_SIMULATION_SECRET

# Database passwords (use hex-only so '+', '/', '=' never break DATABASE_URL)
openssl rand -hex 24     # -> MARIADB_PASSWORD
openssl rand -hex 24     # -> MARIADB_ROOT_PASSWORD
```

---

## 4. DNS & TLS Setup (Let's Encrypt)

1. Configure DNS records pointing both subdomains to the staging host public IPv4/IPv6 address:
   - `A` / `AAAA` (or `CNAME`) for `${PRIMARY_HOST}` -> server IP
   - `A` / `AAAA` (or `CNAME`) for `${ADMIN_HOST}` -> server IP
2. Ensure firewall allows inbound TCP `80` and `443` only (block `3306`, `4000`, `3000`, `3001` externally).
3. Bootstrap a temporary certificate so `nginx` can start on port `80`/`443` before Let's Encrypt runs, then replace it with a real Certbot certificate:
   ```bash
   mkdir -p backend/infrastructure/nginx/certs backend/infrastructure/nginx/certbot

   # Temporary self-signed bootstrap cert (allows Nginx to start before ACME HTTP-01 validation)
   openssl req -x509 -nodes -newkey rsa:2048 -days 1 \
     -keyout backend/infrastructure/nginx/certs/privkey.pem \
     -out backend/infrastructure/nginx/certs/fullchain.pem \
     -subj "/CN=localhost"

   # Start the stack so Nginx serves /.well-known/acme-challenge/ on port 80, then issue real certs:
   certbot certonly --webroot \
     -w ./backend/infrastructure/nginx/certbot \
     -d "${PRIMARY_HOST}" -d "${ADMIN_HOST}" \
     --agree-tos -m ops@your-domain

   # Replace bootstrap certs with real Let's Encrypt fullchain.pem & privkey.pem (or mount /etc/letsencrypt/live/...)
   ```
4. Reload Nginx cleanly after certificate renewal:
   ```bash
   docker compose --env-file backend/infrastructure/.env.staging -f backend/infrastructure/docker-compose.yml exec nginx nginx -s reload
   ```

---

## 5. Security Controls & Swagger Exposure

- `backend/src/main.ts` enables Swagger only when `NODE_ENV !== 'production' || ENABLE_SWAGGER === 'true'`.
- Both `backend/Dockerfile` and `docker-compose.yml` enforce `NODE_ENV=production` and `ENABLE_SWAGGER=false`.
- As defense in depth, Nginx explicitly rejects `^/api/docs` requests with HTTP `404`.
- All three application containers run under unprivileged `USER node` and exclude `.env*`, `.git`, database backups, and local uploads via root `.dockerignore`.
- MariaDB runs on `sakhisetu_internal` (`internal: true`) with zero host ports published.

---

## 6. Dependency Vulnerability Audit (`npm audit`)

Observed on `fix/phase-4-critical-security` without blindly forcing breaking major upgrades (`npm audit fix --force` was **not** run):

### Production Runtime Scope (`npm audit --omit=dev`)
- **backend** (`12 vulnerabilities`: `4 moderate, 8 high`):
  - `file-type` (`13.0.0 - 21.3.1`, moderate — fixable without breaking change via `npm audit fix`)
  - `qs` (`2.2.5 - 6.16.0`, moderate — fixable without breaking change via `npm audit fix`)
  - `@nestjs/core <=11.1.17` / `@nestjs/platform-express` / `body-parser <=1.20.8` / `multer <=2.4.0` / `@nestjs/swagger` / `js-yaml` / `lodash` / `zod <4.6.6` (major upgrade fixes require `@nestjs/*@12.x` and `zod@4.6.7`).
  - *Edge mitigations in place:* `client_max_body_size 5m;` in Nginx bounds multipart/body payload DoS exposure; Swagger (`/api/docs`) is disabled in production and blocked at Nginx.
- **frontend** (`3 vulnerabilities`: `1 moderate, 2 high`):
  - `postcss <=8.5.22` (transitive via `next`, fix requires major jump `next@16.5.0`)
  - `zod <4.6.6` (fix requires breaking bump `zod@4.6.7`).
- **admin** (`3 vulnerabilities`: `1 moderate, 2 high`):
  - `postcss <=8.5.22` (via `next`, fix requires `next@16.5.0`)
  - `zod <4.6.6` (fix requires `zod@4.6.7`).

### Full Dependency Tree (`npm audit`, including devDependencies)
- **backend**: `48 vulnerabilities (3 low, 33 moderate, 12 high)` (adds `@nestjs/cli` / `webpack` / `tmp` / `inquirer` dev-only tooling).
- **frontend**: `8 vulnerabilities (6 moderate, 2 high)` (adds `eslint` / `flat-cache` / `rimraf` dev-only tooling).
- **admin**: `8 vulnerabilities (6 moderate, 2 high)` (adds `eslint` / `flat-cache` / `rimraf` dev-only tooling).

*Recommended follow-up:* Plan an isolated dependency upgrade PR for NestJS 12, Next 16.5+, and Zod 4.6.7+ alongside full regression and E2E verification.

---

## 7. Staging Verification Runbook (On Docker Host)

```bash
# 1. Validate rendered Compose config
docker compose \
  --env-file backend/infrastructure/.env.staging \
  -f backend/infrastructure/docker-compose.yml \
  config

# 2. Build and start stack cleanly (migrations run before backend starts)
docker compose \
  --env-file backend/infrastructure/.env.staging \
  -f backend/infrastructure/docker-compose.yml \
  up -d --build

# 3. Verify health and isolation
docker compose \
  --env-file backend/infrastructure/.env.staging \
  -f backend/infrastructure/docker-compose.yml \
  ps

curl -f https://${PRIMARY_HOST}/api/health
curl -f https://${PRIMARY_HOST}/api/v1/health/ready
curl -f https://${ADMIN_HOST}/api/health
curl -i https://${PRIMARY_HOST}/api/docs   # Expect 404
```
