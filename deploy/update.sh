#!/usr/bin/env bash
# Holt den neuesten Stand von GitHub und startet die Website neu.
# Aufruf (als root):  bash /opt/hauptsache-gemuetlich/deploy/update.sh
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP_USER="hauptsache"
ENV_FILE="/etc/hauptsache-gemuetlich.env"
cd "$APP_DIR"

echo "==> Sicherung vor dem Update"
bash "$APP_DIR/deploy/backup.sh"

echo "==> Neuen Stand holen"
sudo -u "$APP_USER" -H git pull --ff-only

echo "==> Bauen"
sudo -u "$APP_USER" -H npm ci --no-audit --no-fund
sudo -u "$APP_USER" -H bash -c "set -a; . '$ENV_FILE'; set +a; npm run build"

echo "==> Neu starten"
systemctl restart hauptsache-gemuetlich
sleep 5
systemctl is-active --quiet hauptsache-gemuetlich && echo "Fertig – die Website läuft." \
  || { echo "Problem beim Start:"; journalctl -u hauptsache-gemuetlich -n 30 --no-pager; exit 1; }
