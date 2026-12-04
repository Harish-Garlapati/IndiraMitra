# SakhiSetu User Roles & Authorization Matrix

Permissions are enforced server-side via `JwtAuthGuard`, `PermissionsGuard`, and `GeographyScopeService`.

| Role Code | Geographic Scope | Core Responsibilities |
|---|---|---|
| `SUPER_ADMIN` | Statewide | System configuration, user/role management, full oversight, audit access |
| `STATE_ADMIN` | State (`Telangana Demo`) | State dashboard, scheme administration, statewide reporting |
| `DISTRICT_ADMIN` | Assigned District | District SHG registry, member/SHG verification, grievance resolution |
| `MANDAL_ADMIN` | Assigned Mandal | Village monitoring, SHG/member verification within mandal |
| `VILLAGE_COORDINATOR` | Assigned Village | Local SHG onboarding, member verification, field coordination |
| `SHG_SUPERVISOR` | Assigned Scope | Group monitoring, meetings, inspections |
| `FINANCE_ADMIN` | Statewide | Savings ledger, reversals/adjustments, payment reconciliation, audit view |
| `LOAN_ADMIN` | Statewide | Loan application approvals (checker), disbursements, EMI closure |
| `SCHEME_ADMIN` | Statewide | Demo scheme catalogue, applications, benefit tracking |
| `BUSINESS_ADMIN` | Statewide | SHG enterprises, products, inventory, orders & P&L |
| `HR_ADMIN` | Statewide | Field officer roster, assignments, training tracking |
| `AUDIT_ADMIN` | Statewide | Immutable audit logs, financial history, exception review |
| `FIELD_OFFICER` | Assigned Mandal / Villages / SHGs | Offline PWA visits, collections sync, conflict capture |
| `CRP` | Assigned Villages | Community mobilization, meeting support, collections |
| `SHG_PRESIDENT` / `SECRETARY` / `TREASURER` | Own SHG | Group meetings, resolutions, SHG loan requests, savings collections |
| `SHG_MEMBER` | Own SHG (Self-restricted PII) | Personal passbook, EMI schedule, loan request, training, grievances |
