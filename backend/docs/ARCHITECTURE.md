# SakhiSetu Architecture Guide

> **Disclaimer:** SakhiSetu is an independent digital governance, financial management, and operational support prototype. It is not an officially approved Government of Telangana application or an authorized replacement for LokOS, SERP, or MEPMA.

## 1. System Topology (Three-Folder Architecture)
SakhiSetu follows a strict three-directory architecture organizing Member PWA, Field Officer App, Backend API/Ledger/Contracts, and the standalone Admin Command Centre:

```
sakhi-setu/
├── frontend/   (Next.js 15 App Router, Member PWA & Field Officer Workspace, Port 3000)
├── backend/    (NestJS 10 Modular Monolith, Prisma ORM, Contracts, Scripts & Docs, Port 4000)
│   └── contracts/
│       ├── shared-types/  (Role codes, Permissions, Exact Integer-Paise Money Helpers)
│       ├── validation/    (Canonical Zod request/form schemas)
│       └── config/        (Role-Permission Matrix, Bilingual Disclaimers)
└── admin/      (Independent Next.js 15 Administrative Command Centre, Port 3001)
```

## 2. Three Connected Applications
1. **Member PWA Portal (`frontend` — `/member/*`, Port 3000)**: Mobile-first installable PWA with bottom navigation tabs, digital passbook, verifiable receipts, separated principal/interest loan EMI tracking, meetings/resolutions, schemes, business P&L, training certificates, and grievances.
2. **Field Officer Workspace (`frontend` — `/field`, Port 3000)**: Offline-capable field operations hub storing device-generated `clientEventUuid` & timestamps in local offline queue (`PENDING_SYNC`), never auto-confirming financial entries prior to server verification, and handling duplicate/conflict reconciliation.
3. **Admin Command Centre (`admin` — `/admin/*`, Port 3001)**: Independent desktop-first enterprise console covering all 23 governance modules with live MariaDB KPIs, Recharts analytics, cascading geographic filters, maker-checker approvals, reconciliation runs, CSV MIS exports, and sandbox adapter monitoring.

## 3. PostgreSQL Migration Readiness
All database access runs through `PrismaService` using standard ANSI/Prisma queries, `Decimal(14,2)` financial types, explicit foreign keys, and UTF-8 strings (`utf8mb4`). Migrating from MySQL/MariaDB to a government-approved PostgreSQL 15+ cluster requires updating `datasource db { provider = "postgresql" }` and generating PostgreSQL migrations without redesigning business modules.
