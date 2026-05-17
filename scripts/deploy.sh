#!/usr/bin/env bash
# PHANTOM OS — production deploy (run from repo root on VPS).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

BRANCH="${DEPLOY_BRANCH:-main}"

git fetch origin
git checkout "$BRANCH"
git pull origin "$BRANCH"

export NODE_ENV="${NODE_ENV:-production}"
npm ci

npx prisma generate
npx prisma migrate deploy

npm run build

rm -rf .next/cache

if command -v pm2 >/dev/null 2>&1; then
  if pm2 describe phantom-next >/dev/null 2>&1; then
    pm2 reload ecosystem.config.js --update-env --env production
  else
    pm2 start ecosystem.config.js --env production
  fi
  pm2 save
else
  echo "pm2 not found — start PM2 after install (npm i -g pm2)" >&2
  exit 1
fi

echo "Deploy OK. pm2 status:"
pm2 status
