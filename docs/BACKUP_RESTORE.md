# SakhiSetu Database Backup & Restore Guide

## Local XAMPP Backup (PowerShell)
Run from the repository root (`sakhi-setu/`):
```powershell
.\scripts\backup-db.ps1
```
This invokes `C:\xampp\mysql\bin\mysqldump.exe` with `--single-transaction --routines --triggers --default-character-set=utf8mb4` and writes a timestamped `.sql` dump into `.\backups\`.

## Local XAMPP Restore (PowerShell)
```powershell
.\scripts\restore-db.ps1 -SqlFile .\backups\sakhi_setu_backup_YYYYMMDD_HHMMSS.sql
```

## Production Managed DB Policy
- Enable automated daily encrypted snapshots + binary/WAL point-in-time recovery (PITR) with >= 35-day retention for financial audit compliance.
- Periodically test restore drills in an isolated staging database and verify `savings_transactions` and `audit_logs` checksums.
