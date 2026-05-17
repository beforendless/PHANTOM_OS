#!/usr/bin/env bash
# PHANTOM OS — PostgreSQL + vault files backup with retention.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

TS="$(date -u +%Y%m%dT%H%M%SZ)"
DEST="${ROOT}/backups"
RETAIN="${BACKUP_RETAIN_DAYS:-14}"

mkdir -p "$DEST"

# Load .env for DATABASE_URL / storage (optional)
if [[ -f "$ROOT/.env" ]]; then
  set -a
  # shellcheck source=/dev/null
  source "$ROOT/.env" || true
  set +a
fi

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "DATABASE_URL not set" >&2
  exit 1
fi

STORAGE="${PHANTOM_STORAGE_ROOT:-${UPLOAD_PATH:-$ROOT/storage}}"
ARCH="$DEST/phantom-${TS}.tar.gz"
mkdir -p "$STORAGE"

pg_dump "$DATABASE_URL" | gzip -c >"$DEST/db-${TS}.sql.gz"

tar -czf "$ARCH" -C "$STORAGE" . 2>/dev/null || tar -czf "$ARCH" -C "$ROOT" storage

echo "Backup: $DEST/db-${TS}.sql.gz , $ARCH"

find "$DEST" -type f -name 'db-*.sql.gz' -mtime +"$RETAIN" -delete 2>/dev/null || true
find "$DEST" -type f -name 'phantom-*.tar.gz' -mtime +"$RETAIN" -delete 2>/dev/null || true
