#!/usr/bin/env bash
# Richtet einen frischen Debian- oder Ubuntu-Server für die Website ein.
# Aufruf (als root):  bash deploy/setup-server.sh deine-domain.de
# Kann gefahrlos mehrfach ausgeführt werden.
set -euo pipefail

DOMAIN="${1:-}"
if [[ -z "$DOMAIN" || "$DOMAIN" == www.* || "$DOMAIN" == http* ]]; then
  echo "Bitte die Domain ohne www und ohne https angeben, z. B.: bash deploy/setup-server.sh deine-domain.de"
  exit 1
fi
if [[ $EUID -ne 0 ]]; then echo "Bitte als root ausführen (oder mit sudo)."; exit 1; fi
. /etc/os-release
if [[ "${ID:-}" != "debian" && "${ID:-}" != "ubuntu" && "${ID_LIKE:-}" != *debian* ]]; then
  echo "Dieses Skript ist für Debian/Ubuntu. Gefunden: ${PRETTY_NAME:-unbekannt}"; exit 1
fi

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP_USER="hauptsache"
DATA_DIR="/var/lib/hauptsache-gemuetlich"
ENV_FILE="/etc/hauptsache-gemuetlich.env"
DB_NAME="hauptsache"
export DEBIAN_FRONTEND=noninteractive

step() { echo; echo "==> $*"; }

for other in nginx apache2; do
  if systemctl is-active --quiet "$other" 2>/dev/null; then
    echo "Auf dem Server läuft bereits $other und belegt die Ports 80/443."
    echo "Dieses Skript würde damit kollidieren. Bitte erst klären, ob dort schon etwas anderes läuft."
    exit 1
  fi
done

step "Systempakete"
apt-get update -q
apt-get install -y -q ca-certificates curl gnupg git postgresql openssl

step "Node.js 24 (offizielle NodeSource-Pakete)"
if ! command -v node >/dev/null || [[ "$(node -p 'process.versions.node.split(".")[0]')" -lt 22 ]]; then
  curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
  apt-get install -y -q nodejs
fi
node --version

step "Caddy (Webserver mit automatischem HTTPS)"
if ! command -v caddy >/dev/null; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  chmod o+r /usr/share/keyrings/caddy-stable-archive-keyring.gpg /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -q
  apt-get install -y -q caddy
fi

step "Auslagerungsspeicher (der Bau braucht etwa 2 GB Arbeitsspeicher)"
if [[ $(free -m | awk '/^Mem:/{print $2}') -lt 2500 && ! -f /swapfile ]]; then
  if (fallocate -l 2G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=2048) && chmod 600 /swapfile      && mkswap /swapfile >/dev/null && swapon /swapfile; then
    echo '/swapfile none swap sw 0 0' >> /etc/fstab
    echo "2 GB Swap angelegt."
  else
    rm -f /swapfile
    echo "Swap ließ sich nicht anlegen (bei manchen Server-Arten normal). Weiter ohne."
  fi
fi

step "Benutzer und Ordner"
id "$APP_USER" >/dev/null 2>&1 || useradd --system --home "$DATA_DIR" --shell /usr/sbin/nologin "$APP_USER"
mkdir -p "$DATA_DIR/uploads" /var/backups/hauptsache-gemuetlich
chown -R "$APP_USER:$APP_USER" "$APP_DIR" "$DATA_DIR"
chmod 750 "$DATA_DIR" /var/backups/hauptsache-gemuetlich
git config --system --add safe.directory "$APP_DIR"

step "Datenbank"
if [[ ! -f "$ENV_FILE" ]]; then
  DB_PASS="$(openssl rand -hex 24)"
  if sudo -u postgres psql -tAc "SELECT 1 FROM pg_roles WHERE rolname='$APP_USER'" | grep -q 1; then
    sudo -u postgres psql -qc "ALTER ROLE $APP_USER WITH LOGIN PASSWORD '$DB_PASS'"
  else
    sudo -u postgres psql -qc "CREATE ROLE $APP_USER WITH LOGIN PASSWORD '$DB_PASS'"
  fi
  sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='$DB_NAME'" | grep -q 1 \
    || sudo -u postgres createdb -O "$APP_USER" "$DB_NAME"

  step "Zugangsdaten erzeugen ($ENV_FILE)"
  SETUP_TOKEN="$(openssl rand -hex 12)"
  umask 077
  cat > "$ENV_FILE" <<EOF
# Wird vom Dienst "hauptsache-gemuetlich" gelesen. Nach Änderungen:
#   systemctl restart hauptsache-gemuetlich
NODE_ENV=production
SITE_URL=https://$DOMAIN
DATABASE_URL=postgres://$APP_USER:$DB_PASS@127.0.0.1:5432/$DB_NAME
DATA_DIR=$DATA_DIR
APP_SECRET=$(openssl rand -base64 32 | tr -d '\n')
SETUP_TOKEN=$SETUP_TOKEN
CRON_SECRET=$(openssl rand -hex 24)
NEXT_TELEMETRY_DISABLED=1

# Optional (siehe docs/ZUGANGSDATEN.md):
PINTEREST_CLIENT_ID=
PINTEREST_CLIENT_SECRET=
PINTEREST_WEBHOOK_SECRET=
BREVO_API_KEY=
NEWSLETTER_FROM_EMAIL=
EOF
  chown root:"$APP_USER" "$ENV_FILE"
  chmod 640 "$ENV_FILE"
  umask 022
else
  echo "$ENV_FILE gibt es schon – bleibt unverändert."
  sed -i "s|^SITE_URL=.*|SITE_URL=https://$DOMAIN|" "$ENV_FILE"
fi

step "Website bauen (dauert ein paar Minuten)"
cd "$APP_DIR"
sudo -u "$APP_USER" -H npm ci --no-audit --no-fund
sudo -u "$APP_USER" -H bash -c "set -a; . '$ENV_FILE'; set +a; npm run build"

step "Dienst einrichten"
cat > /etc/systemd/system/hauptsache-gemuetlich.service <<EOF
[Unit]
Description=Hauptsache gemütlich (Website)
After=network-online.target postgresql.service
Wants=network-online.target

[Service]
Type=simple
User=$APP_USER
Group=$APP_USER
WorkingDirectory=$APP_DIR
EnvironmentFile=$ENV_FILE
ExecStart=/usr/bin/node node_modules/next/dist/bin/next start -p 3000 -H 127.0.0.1
Restart=always
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=full
ProtectHome=true

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable --now hauptsache-gemuetlich
systemctl restart hauptsache-gemuetlich

step "Caddy für $DOMAIN"
if [[ -f /etc/caddy/Caddyfile ]] && ! grep -q "reverse_proxy 127.0.0.1:3000" /etc/caddy/Caddyfile; then
  cp /etc/caddy/Caddyfile "/etc/caddy/Caddyfile.vorher-$(date +%Y%m%d%H%M%S)"
fi
cat > /etc/caddy/Caddyfile <<EOF
www.$DOMAIN {
	redir https://$DOMAIN{uri} permanent
}

$DOMAIN {
	encode zstd gzip
	reverse_proxy 127.0.0.1:3000
}
EOF
systemctl reload caddy || systemctl restart caddy

step "Tägliche Sicherung (03:30 Uhr, 14 Tage aufbewahrt)"
cat > /etc/cron.d/hauptsache-gemuetlich-backup <<EOF
30 3 * * * root bash $APP_DIR/deploy/backup.sh >/dev/null 2>&1
EOF

step "Firewall"
if command -v ufw >/dev/null; then
  ufw allow OpenSSH >/dev/null; ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null
  echo "ufw-Regeln für SSH, 80 und 443 gesetzt (ufw selbst wurde nicht eingeschaltet)."
fi

sleep 5
if curl -fsS -o /dev/null http://127.0.0.1:3000/; then STATUS="läuft"; else STATUS="antwortet noch nicht – siehe: journalctl -u hauptsache-gemuetlich -n 50"; fi

echo
echo "================================================================"
echo " Fertig. Website-Dienst: $STATUS"
echo
echo " 1. Öffne https://$DOMAIN/admin/einrichtung"
echo "    (klappt erst, wenn die Domain auf diesen Server zeigt)"
echo " 2. Einrichtungs-Code: $(grep '^SETUP_TOKEN=' "$ENV_FILE" | cut -d= -f2)"
echo
echo " Zugangsdaten: $ENV_FILE   Daten/Bilder: $DATA_DIR"
echo "================================================================"
