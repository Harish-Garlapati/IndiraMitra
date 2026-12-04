param(
  [string]$MysqlDumpPath = "C:\xampp\mysql\bin\mysqldump.exe",
  [string]$Database = "sakhi_setu",
  [string]$BackupDir = (Join-Path (Split-Path -Parent $PSScriptRoot) "backups"),
  [string]$DbUser = "root",
  [string]$DbHost = "127.0.0.1",
  [int]$RetentionDays = 14
)

New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$sqlFile = Join-Path $BackupDir "${Database}_backup_${timestamp}.sql"
$zipFile = "${sqlFile}.zip"

# Pass password via $env:MYSQL_PWD externally rather than CLI args
& $MysqlDumpPath -h $DbHost -u $DbUser --single-transaction --routines --triggers --default-character-set=utf8mb4 $Database | Out-File -Encoding utf8 $sqlFile
if ($LASTEXITCODE -ne 0) {
  Write-Error "Backup failed with exit code $LASTEXITCODE"
  exit $LASTEXITCODE
}

Compress-Archive -Path $sqlFile -DestinationPath $zipFile -Force
Remove-Item -Path $sqlFile -Force
$hash = (Get-FileHash -Path $zipFile -Algorithm SHA256).Hash
"$hash  $(Split-Path -Leaf $zipFile)" | Out-File -Encoding ascii "${zipFile}.sha256"

Get-ChildItem -Path $BackupDir -Filter "${Database}_backup_*" |
  Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-$RetentionDays) } |
  Remove-Item -Force

Write-Host "Compressed backup created: $zipFile"
Write-Host "SHA-256 checksum: $hash (${zipFile}.sha256)"
