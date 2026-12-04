param(
  [Parameter(Mandatory=$true)][string]$SqlFile,
  [string]$MysqlPath = "C:\xampp\mysql\bin\mysql.exe",
  [string]$Database = "sakhi_setu"
)

if (-not (Test-Path $SqlFile)) {
  Write-Error "Backup SQL file not found: $SqlFile"
  exit 1
}

& $MysqlPath -u root -e "CREATE DATABASE IF NOT EXISTS $Database CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
Get-Content -Raw -Path $SqlFile | & $MysqlPath -u root $Database
if ($LASTEXITCODE -eq 0) {
  Write-Host "Restored $Database from $SqlFile successfully."
} else {
  Write-Error "Restore failed with exit code $LASTEXITCODE"
}
