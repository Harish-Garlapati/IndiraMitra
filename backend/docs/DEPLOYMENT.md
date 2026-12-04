# SakhiSetu Deployment Guide

## Environment Tiers
| Tier | Database | API & Web Hosting | Integrations |
|---|---|---|---|
| **Local Dev** | XAMPP MariaDB `10.4.32` (`localhost:3306`, `sakhi_setu`) | `npm run dev` (ports `4000` & `3000`) | Mock Sandbox Adapters |
| **Staging** | Docker / Managed MySQL 8.4 or PostgreSQL 15+ | Docker Compose behind Nginx TLS | Mock / Partner UAT Sandbox |
| **Production** | Managed Multi-AZ MySQL 8.x / PostgreSQL 15+ with TLS & KMS | Container orchestrator behind WAF + Nginx TLS | Authorized Gov/Bank APIs only after formal sign-off |

> **Warning:** XAMPP is strictly for local development and must NEVER be used as a production database server.

## Production Checklist
1. Generate strong unique 48–64 byte secrets for `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `PII_ENCRYPTION_KEY`, and `WEBHOOK_SIMULATION_SECRET` via secret manager / env vars.
2. Restrict `CORS_ORIGINS` to HTTPS production origins.
3. Run `npx prisma migrate deploy` (never `db push` or demo seeding in production).
4. Configure reverse proxy (`infrastructure/nginx/sakhisetu.conf`) with TLS 1.2/1.3 certificates.
5. Verify `GET /api/v1/health` returns `database.status === "connected"`.
