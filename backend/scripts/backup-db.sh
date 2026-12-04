#!/usr/bin/env bash
set -euo pipefail

# SakhiSetu Encrypted MariaDB Backup Script (Linux/Container Production Baseline)
# Usage:
#   MYSQL_PWD="<pass>" BACKUP_PASSPHRASE="<enc-passphrase>" ./backend/scripts/backup-db.sh [database] [backup_dir]

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
DB_NAME="${1:-sakhi_setu}"
BACKUP_DIR="${2:-${SCRIPT_DIR}/../backups}"
DB_HOST="${DB_HOST:-127.0.0.1}"
DB_PORT="${DB_PORT:-3306}"
DB_USER="${DB_USER:-sakhisetu_backup}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-14}"
OFFSITE_DEST="${BACKUP_OFFSITE_URI:-}"
# In production TLS deployments set MYSQL_SSL_FLAG="--ssl-ca=/path/to/ca.pem"
TLS_FLAG="${MYSQL_SSL_FLAG:-}"

mkdir -p "${BACKUP_DIR}"
chmod 700 "${BACKUP_DIR}"

STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
BASE_NAME="${DB_NAME}_backup_${STAMP}.sql.gz"
RAW_GZ="${BACKUP_DIR}/${BASE_NAME}"
FINAL_FILE="${RAW_GZ}"

# shellcheck disable=SC2086
mysqldump -h "${DB_HOST}" -P "${DB_PORT}" -u "${DB_USER}" ${TLS_FLAG} \
  --single-transaction --routines --triggers --hex-blob --default-character-set=utf8mb4 \
  "${DB_NAME}" | gzip -9 > "${RAW_GZ}"

if [[ -n "${BACKUP_PASSPHRASE:-}" ]]; then
  FINAL_FILE="${RAW_GZ}.enc"
  openssl enc -aes-256-cbc -pbkdf2 -iter 100000 -salt -in "${RAW_GZ}" -out "${FINAL_FILE}" -pass env:BACKUP_PASSPHRASE
  rm -f "${RAW_GZ}"
elif [[ "${REQUIRE_ENCRYPTED_BACKUP:-false}" == "true" ]]; then
  echo "ERROR: BACKUP_PASSPHRASE is required when REQUIRE_ENCRYPTED_BACKUP=true" >&2
  rm -f "${RAW_GZ}"
  exit 1
fi

sha256sum "${FINAL_FILE}" > "${FINAL_FILE}.sha256"
chmod 600 "${FINAL_FILE}" "${FINAL_FILE}.sha256"

# Prune backups older than retention policy
find "${BACKUP_DIR}" -type f \( -name "${DB_NAME}_backup_*" \) -mtime "+${RETENTION_DAYS}" -delete

echo "Backup completed: ${FINAL_FILE}"
echo "Checksum written: ${FINAL_FILE}.sha256"

if [[ -n "${OFFSITE_DEST}" ]]; then
  echo "Offsite replication target configured (${OFFSITE_DEST}); invoke object-store sync (rclone/awscli) in CI/cron."
fi
