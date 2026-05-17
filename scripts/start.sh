#!/usr/bin/env bash
# PHANTOM OS — validate env, start PM2, sanity checks.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

mkdir -p logs backups storage/uploads/images storage/uploads/files

export NODE_ENV="${NODE_ENV:-production}"

node "$ROOT/scripts/validate-env.cjs"

if command -v pg_isready >/dev/null 2>&1; then
  pg_isready -h "${PGHOST:-127.0.0.1}" -p "${PGPORT:-5432}" >/dev/null 2>&1 || \
    echo "[start] warning: PostgreSQL not reachable on ${PGHOST:-127.0.0.1}:${PGPORT:-5432}" >&2
fi

if ! command -v pm2 >/dev/null 2>&1; then
  echo "pm2 not installed. Run: sudo npm i -g pm2" >&2
  exit 1
fi

if pm2 describe phantom-next >/dev/null 2>&1; then
  pm2 reload ecosystem.config.js --update-env --env production
else
  pm2 start ecosystem.config.js --env production
fi
pm2 save

if command -v curl >/dev/null 2>&1; then
  curl -fsS -o /dev/null --max-time 5 "http://127.0.0.1:3000/" || \
    echo "[start] warning: Next not responding on :3000 yet" >&2
fi

pm2 status
