#!/usr/bin/env bash
# PHANTOM OS — Ubuntu 22.04 VPS bootstrap (Hetzner-ready).
set -euo pipefail

PHANTOM_USER="${PHANTOM_USER:-$USER}"
APP_ROOT="${APP_ROOT:-/var/www/phantom-os}"

if [[ "$(id -u)" -eq 0 ]]; then
  echo "[install] warning: running as root; prefer a deploy user with sudo." >&2
fi

export DEBIAN_FRONTEND=noninteractive
sudo apt-get update -y
sudo apt-get install -y \
  ca-certificates curl gnupg git nginx \
  postgresql postgresql-contrib \
  certbot python3-certbot-nginx \
  ufw

if ! command -v node >/dev/null 2>&1; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi

sudo npm i -g pm2

sudo mkdir -p /var/www/certbot
sudo mkdir -p "$APP_ROOT"/{logs,backups,storage/uploads/images,storage/uploads/files}
sudo mkdir -p "$APP_ROOT"/deploy/ssl

if id "$PHANTOM_USER" &>/dev/null; then
  sudo chown -R "$PHANTOM_USER:$PHANTOM_USER" "$APP_ROOT" 2>/dev/null || true
fi

if [[ -d "$APP_ROOT/.git" ]]; then
  chmod +x "$APP_ROOT"/scripts/*.sh 2>/dev/null || true
fi

sudo ufw allow OpenSSH
sudo ufw allow "Nginx Full" || true
echo "y" | sudo ufw enable || true

echo ""
echo "Bootstrap finished."
echo "- Node: $(node -v)"
echo "- App root: $APP_ROOT"
echo "Next: clone repo to $APP_ROOT, copy .env from .env.example, create DB user/db, then:"
echo "  cd $APP_ROOT && npm ci && npx prisma migrate deploy && npm run build"
echo "  ./scripts/start.sh"
echo "  sudo ln -sf $APP_ROOT/deploy/nginx/phantom.conf /etc/nginx/sites-enabled/phantom.conf && sudo nginx -t && sudo systemctl reload nginx"
echo "TLS: sudo certbot --nginx -d your.domain"
