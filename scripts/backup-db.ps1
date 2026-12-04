param(
  [string]$MysqlDumpPath = "C:\xampp\mysql\bin\mysqldump.exe",
  [string]$Database = "sakhi_setu",
  [string]$BackupDir = ".\backups"
)

New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$outFile = Join-Path $BackupDir "${Database}_backup_${timestamp}.sql"

& $MysqlDumpPath -u root --single-transaction --routines --triggers --default-character-set=utf8mb4 $Database > $outFile
if ($LASTEXITCODE -eq 0) {
  Write-Host "Backup created successfully: $outFile"
} else {
  Write-Error "Backup failed with exit code $LASTEXITCODE"
}
