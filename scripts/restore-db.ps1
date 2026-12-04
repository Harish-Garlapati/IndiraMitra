param(
  [Parameter(Mandatory=$true)][string]$BackupFile,
  [string]$MysqlPath = "C:\xampp\mysql\bin\mysql.exe",
  [string]$Database = "sakhi_setu_restore_verify",
  [string]$DbUser = "root",
  [string]$DbHost = "127.0.0.1"
)

if (-not (Test-Path $BackupFile)) {
  Write-Error "Backup file not found: $BackupFile"
  exit 1
}

$shaFile = "${BackupFile}.sha256"
if (Test-Path $shaFile) {
  $expected = ((Get-Content $shaFile -TotalCount 1) -split '\s+')[0].Trim().ToUpperInvariant()
  $actual = (Get-FileHash -Path $BackupFile -Algorithm SHA256).Hash.ToUpperInvariant()
  if ($expected -ne $actual) {
    Write-Error "Checksum verification failed for $BackupFile (expected $expected, got $actual)"
    exit 1
  }
  Write-Host "SHA-256 checksum verified."
}

$sqlToLoad = $BackupFile
$tempDir = $null
if ($BackupFile -like "*.zip") {
  $tempDir = Join-Path ([System.IO.Path]::GetTempPath()) ("ss_restore_" + [guid]::NewGuid().ToString("N"))
  Expand-Archive -Path $BackupFile -DestinationPath $tempDir -Force
  $extracted = Get-ChildItem -Path $tempDir -Filter "*.sql" | Select-Object -First 1
  if (-not $extracted) {
    Write-Error "No .sql file found inside archive $BackupFile"
    exit 1
  }
  $sqlToLoad = $extracted.FullName
}

try {
  & $MysqlPath -h $DbHost -u $DbUser -e "CREATE DATABASE IF NOT EXISTS ``$Database`` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
  Get-Content -Raw -Path $sqlToLoad | & $MysqlPath -h $DbHost -u $DbUser $Database
  if ($LASTEXITCODE -eq 0) {
    Write-Host "Restored $Database from $BackupFile successfully."
  } else {
    Write-Error "Restore failed with exit code $LASTEXITCODE"
    exit $LASTEXITCODE
  }
} finally {
  if ($tempDir -and (Test-Path $tempDir)) {
    Remove-Item -Path $tempDir -Recurse -Force
  }
}
