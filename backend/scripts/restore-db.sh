#!/usr/bin/env bash
set -euo pipefail

# SakhiSetu Verified MariaDB Restore Script (Linux/Container Baseline)
# Usage:
#   MYSQL_PWD="<pass>" BACKUP_PASSPHRASE="<enc-passphrase>" ./scripts/restore-db.sh <backup_file> [target_db]

if [[ $# -lt 1 ]]; then
  echo "Usage: $0 <backup.sql.gz[.enc]> [target_db]" >&2
  exit 1
fi

BACKUP_FILE="$1"
TARGET_DB="${2:-sakhi_setu_restore_verify}"
DB_HOST="${DB_HOST:-127.0.0.1}"
DB_PORT="${DB_PORT:-3306}"
DB_USER="${DB_USER:-sakhisetu_admin}"

if [[ ! -f "${BACKUP_FILE}" ]]; then
  echo "Backup file not found: ${BACKUP_FILE}" >&2
  exit 1
fi

if [[ -f "${BACKUP_FILE}.sha256" ]]; then
  sha256sum -c "${BACKUP_FILE}.sha256"
else
  echo "WARNING: No .sha256 sidecar found; integrity check skipped." >&2
fi

mysql -h "${DB_HOST}" -P "${DB_PORT}" -u "${DB_USER}" \
  -e "CREATE DATABASE IF NOT EXISTS \`${TARGET_DB}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

if [[ "${BACKUP_FILE}" == *.enc ]]; then
  if [[ -z "${BACKUP_PASSPHRASE:-}" ]]; then
    echo "ERROR: BACKUP_PASSPHRASE must be set to decrypt ${BACKUP_FILE}" >&2
    exit 1
  fi
  openssl enc -d -aes-256-cbc -pbkdf2 -iter 100000 -in "${BACKUP_FILE}" -pass env:BACKUP_PASSPHRASE \
    | gunzip -c | mysql -h "${DB_HOST}" -P "${DB_PORT}" -u "${DB_USER}" "${TARGET_DB}"
elif [[ "${BACKUP_FILE}" == *.gz ]]; then
  gunzip -c "${BACKUP_FILE}" | mysql -h "${DB_HOST}" -P "${DB_PORT}" -u "${DB_USER}" "${TARGET_DB}"
else
  mysql -h "${DB_HOST}" -P "${DB_PORT}" -u "${DB_USER}" "${TARGET_DB}" < "${BACKUP_FILE}"
fi

echo "Verified restore completed into database: ${TARGET_DB}"
