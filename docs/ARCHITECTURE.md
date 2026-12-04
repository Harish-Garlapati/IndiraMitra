# SakhiSetu Architecture Guide

> **Disclaimer:** SakhiSetu is an independent digital governance, financial management, and operational support prototype. It is not an officially approved Government of Telangana application or an authorized replacement for LokOS, SERP, or MEPMA.

## 1. System Topology (Modular Monolith)
SakhiSetu follows a clean monorepo architecture separating shared domain contracts from runtime apps:

```
sakhi-setu/
├── apps/
│   ├── web/    (Next.js 14 App Router, TypeScript, Tailwind, TanStack Query, PWA)
│   └── api/    (NestJS 10 Modular Monolith, Prisma ORM, Swagger, Argon2id, JWT)
└── packages/
    ├── shared-types/  (Role codes, Permissions, Exact Integer-Paise Money Helpers)
    ├── validation/    (Shared Zod request/form schemas)
    └── config/        (Role-Permission Matrix, Bilingual Disclaimers)
```

## 2. Three Connected Experiences
1. **Member PWA Portal (`/member/*`)**: Mobile-first installable PWA with bottom navigation tabs, digital passbook, verifiable receipts, separated principal/interest loan EMI tracking, meetings/resolutions, schemes, business P&L, training certificates, and grievances.
2. **Field Officer Workspace (`/field`)**: Offline-capable field operations hub storing device-generated `clientEventUuid` & timestamps in local offline queue (`PENDING_SYNC`), never auto-confirming financial entries prior to server verification, and handling duplicate/conflict reconciliation.
3. **Admin Command Centre (`/admin/*`)**: Desktop-first enterprise console covering all 23 governance modules with live MariaDB KPIs, Recharts analytics, cascading geographic filters, maker-checker approvals, reconciliation runs, CSV MIS exports, and sandbox adapter monitoring.

## 3. PostgreSQL Migration Readiness
All database access runs through `PrismaService` using standard ANSI/Prisma queries, `Decimal(14,2)` financial types, explicit foreign keys, and UTF-8 strings (`utf8mb4`). Migrating from MySQL/MariaDB to a government-approved PostgreSQL 15+ cluster requires updating `datasource db { provider = "postgresql" }` and generating PostgreSQL migrations without redesigning business modules.
