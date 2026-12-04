# SakhiSetu Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    states ||--o{ districts : contains
    districts ||--o{ mandals : contains
    districts ||--o{ urban_local_bodies : contains
    mandals ||--o{ panchayats : contains
    panchayats ||--o{ villages : contains
    mandals ||--o{ villages : contains

    states ||--o{ shgs : locates
    districts ||--o{ shgs : locates
    mandals ||--o{ shgs : locates
    villages ||--o{ shgs : locates
    urban_local_bodies ||--o{ shgs : locates

    shgs ||--o{ shg_memberships : enrolls
    members ||--o{ shg_memberships : joins
    shgs ||--o{ shg_leadership : appoints
    members ||--o{ shg_leadership : serves
    members ||--o{ member_consents : grants
    shgs ||--o{ bank_accounts : owns
    members ||--o{ bank_accounts : owns

    users ||--o{ user_roles : holds
    roles ||--o{ user_roles : grants
    roles ||--o{ role_permissions : maps
    permissions ||--o{ role_permissions : defines
    users ||--o{ user_geographic_scopes : scoped_to
    users ||--o{ refresh_tokens : rotates
    users ||--o{ audit_logs : records

    shgs ||--o{ savings_accounts : maintains
    members ||--o{ savings_accounts : owns
    savings_accounts ||--o{ savings_transactions : posts
    savings_transactions ||--o{ financial_adjustments : adjusts
    savings_transactions ||--o| receipts : issues
    journal_entries ||--o{ journal_entry_lines : balances

    shgs ||--o{ loan_applications : submits
    members ||--o{ loan_applications : requests
    loan_applications ||--o{ loan_approvals : reviews
    loan_applications ||--o| loan_accounts : sanctions
    loan_accounts ||--o{ loan_disbursements : disburses
    loan_accounts ||--o{ loan_schedules : schedules
    loan_schedules ||--o{ emi_schedule : splits
    loan_accounts ||--o{ loan_repayments : receives
    loan_repayments ||--o{ repayment_allocations : allocates
    emi_schedule ||--o{ repayment_allocations : settles
    loan_accounts ||--o| loan_closures : closes

    payments ||--o{ payment_provider_events : receives
    payment_reconciliation_runs ||--o{ reconciliation_items : summarizes
    payment_reconciliation_runs ||--o{ reconciliation_exceptions : flags

    shgs ||--o{ meetings : convenes
    meetings ||--o{ meeting_attendance : tracks
    meetings ||--o{ meeting_resolutions : passes
    shgs ||--o{ grievances : logs
    field_officers ||--o{ field_visits : performs
    field_officers ||--o{ offline_sync_events : queues
    offline_sync_events ||--o| sync_conflicts : flags
```
