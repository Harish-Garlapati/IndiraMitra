# SakhiSetu API Documentation

Interactive Swagger / OpenAPI specification is served live by the API at:
- **URL:** `http://localhost:4000/api/docs`
- **Base Prefix:** `/api/v1`

## Key Endpoint Groups
- **Health:** `GET /api/v1/health`
- **Auth:** `POST /api/v1/auth/login`, `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/me`, `PATCH /api/v1/auth/language`
- **Geography & Organizations:** `GET /api/v1/geography/tree`, `/districts`, `/mandals`, `/villages`, `/ulbs`, `GET/POST /api/v1/organizations`
- **SHGs & Members:** `GET/POST /api/v1/shgs`, `GET /api/v1/shgs/:id`, `POST /api/v1/shgs/:id/verify`, `GET/POST /api/v1/members`, `GET /api/v1/members/:id`, `POST /api/v1/members/:id/verify`
- **Savings & Ledger:** `GET /api/v1/savings/accounts`, `GET /api/v1/savings/ledger/:id`, `GET /api/v1/savings/member/:memberId`, `POST /api/v1/savings/collections` (idempotent), `POST /api/v1/savings/adjustments` (idempotent)
- **Loans & EMI:** `GET/POST /api/v1/loans`, `GET /api/v1/loans/applications`, `POST /api/v1/loans/applications/:id/approve`, `GET /api/v1/loans/:id`, `GET /api/v1/loans/:id/schedule`, `POST /api/v1/loans/:id/disburse`, `POST /api/v1/loans/:id/repayments` (idempotent)
- **Payments & Reconciliation:** `GET/POST /api/v1/payments`, `POST /api/v1/collections`, `POST /api/v1/payments/webhook`, `GET/POST /api/v1/reconciliation/runs`, `GET /api/v1/reconciliation/exceptions`, `POST /api/v1/reconciliation/exceptions/:id/resolve`
- **Meetings, Schemes, Business, Training, Grievances, Field:** `/meetings`, `/schemes`, `/businesses`, `/training`, `/grievances`, `/field-operations/dashboard`, `/field-operations/sync`, `/field-operations/conflicts/:id/resolve`
- **Governance, Reports, Audit, Integrations:** `/approvals`, `/reports/summary`, `/reports/member-dashboard`, `/reports/export`, `/integrations`, `/users`, `/roles`, `/audit-logs`, `/settings`
