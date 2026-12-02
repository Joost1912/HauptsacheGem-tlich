#!/usr/bin/env bash
# Richtet die Website auf einem Debian- oder Ubuntu-Server ein.
# Aufruf (als root):  bash deploy/setup-server.sh hauptsache-gemuetlich.de
#
# - Läuft schon Apache (andere Websites), wird die Seite dort zusätzlich eingehängt.
#   Bestehende Websites, Datenbanken und PM2-Apps werden nicht verändert.
# - Auf einem leeren Server übernimmt Caddy Webserver und HTTPS.
# Kann gefahrlos mehrfach ausgeführt werden.
set -euo pipefail

DOMAIN="${1:-}"
if [[ -z "$DOMAIN" || "$DOMAIN" == www.* || "$DOMAIN" == http* || "$DOMAIN" == "deine-domain.de" ]]; then
  echo "Bitte die eigene Domain ohne www und ohne https angeben, z. B.:"
  echo "  bash deploy/setup-server.sh hauptsache-gemuetlich.de"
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
SERVICE="hauptsache-gemuetlich"
export DEBIAN_FRONTEND=noninteractive

step() { echo; echo "==> $*"; }

# Kaputtes IPv6 lässt apt, certbot und Downloads hängen – dann IPv4 bevorzugen.
prefer_ipv4_if_needed() {
  local mirror="http://deb.debian.org/"
  [[ "${ID:-}" == "ubuntu" ]] && mirror="http://archive.ubuntu.com/"
  if [[ -f /etc/apt/apt.conf.d/99ipv4 ]] || curl -6 -fsS --max-time 8 -o /dev/null "$mirror" 2>/dev/null; then return; fi
  if curl -4 -fsS --max-time 8 -o /dev/null "$mirror" 2>/dev/null; then
    echo 'Acquire::ForceIPv4 "true";' > /etc/apt/apt.conf.d/99ipv4
    grep -q '^precedence ::ffff:0:0/96' /etc/gai.conf 2>/dev/null || echo 'precedence ::ffff:0:0/96  100' >> /etc/gai.conf
    echo "IPv6 funktioniert auf diesem Server nicht richtig – nutze ab jetzt IPv4."
  fi
}

# Welcher Webserver?
if systemctl is-active --quiet nginx 2>/dev/null; then
  echo "Auf dem Server läuft nginx. Dafür ist dieses Skript nicht eingerichtet – bitte melden."
  exit 1
elif systemctl is-active --quiet apache2 2>/dev/null; then
  WEBSERVER="apache"
else
  WEBSERVER="caddy"
fi
echo "Webserver: $WEBSERVER"

# Interner Port: bisherigen behalten, sonst einen freien ab 3100 suchen (3000 nutzen oft andere Apps).
PORT="$(grep -s '^PORT=' "$ENV_FILE" | cut -d= -f2 || true)"
if [[ -z "$PORT" ]]; then
  PORT=3100
  while ss -ltnH "sport = :$PORT" | grep -q .; do PORT=$((PORT + 1)); done
fi
echo "Interner Port: $PORT"

step "Systempakete"
prefer_ipv4_if_needed
apt-get update -q
apt-get install -y -q ca-certificates curl gnupg git postgresql openssl

step "Node.js"
if ! command -v node >/dev/null || [[ "$(node -p 'process.versions.node.split(".")[0]')" -lt 22 ]]; then
  curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
  apt-get install -y -q nodejs
fi
echo "Node.js $(node --version) – vorhandene Installation wird mitgenutzt, falls aktuell genug."

step "Auslagerungsspeicher (der Bau braucht etwa 2 GB Arbeitsspeicher)"
if [[ $(free -m | awk '/^Mem:/{print $2}') -lt 2500 && -z "$(swapon --show --noheadings)" && ! -f /swapfile ]]; then
  if (fallocate -l 2G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=2048) && chmod 600 /swapfile \
     && mkswap /swapfile >/dev/null && swapon /swapfile; then
    echo '/swapfile none swap sw 0 0' >> /etc/fstab
    echo "2 GB Swap angelegt."
  else
    rm -f /swapfile
    echo "Swap ließ sich nicht anlegen (bei manchen Server-Arten normal). Weiter ohne."
  fi
else
  echo "Nicht nötig."
fi

step "Benutzer und Ordner"
id "$APP_USER" >/dev/null 2>&1 || useradd --system --home "$DATA_DIR" --shell /usr/sbin/nologin "$APP_USER"
mkdir -p "$DATA_DIR/uploads" /var/backups/hauptsache-gemuetlich
chown -R "$APP_USER:$APP_USER" "$APP_DIR" "$DATA_DIR"
chmod 750 "$DATA_DIR" /var/backups/hauptsache-gemuetlich
git config --system --get-all safe.directory | grep -qx "$APP_DIR" || git config --system --add safe.directory "$APP_DIR"

step "Datenbank (PostgreSQL, eigene Datenbank – MariaDB bleibt unberührt)"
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
  umask 077
  cat > "$ENV_FILE" <<EOF
# Wird vom Dienst "$SERVICE" gelesen. Nach Änderungen:
#   systemctl restart $SERVICE
NODE_ENV=production
PORT=$PORT
SITE_URL=https://$DOMAIN
DATABASE_URL=postgres://$APP_USER:$DB_PASS@127.0.0.1:5432/$DB_NAME
DATA_DIR=$DATA_DIR
APP_SECRET=$(openssl rand -base64 32 | tr -d '\n')
SETUP_TOKEN=$(openssl rand -hex 12)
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
  echo "$ENV_FILE gibt es schon – Zugangsdaten bleiben unverändert."
  sed -i "s|^SITE_URL=.*|SITE_URL=https://$DOMAIN|" "$ENV_FILE"
  grep -q '^PORT=' "$ENV_FILE" || sed -i "1a PORT=$PORT" "$ENV_FILE"
fi

step "Website bauen (dauert ein paar Minuten)"
cd "$APP_DIR"
sudo -u "$APP_USER" -H npm ci --no-audit --no-fund
sudo -u "$APP_USER" -H bash -c "set -a; . '$ENV_FILE'; set +a; npm run build"

step "Dienst einrichten"
cat > "/etc/systemd/system/$SERVICE.service" <<EOF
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
ExecStart=/usr/bin/env node node_modules/next/dist/bin/next start -p $PORT -H 127.0.0.1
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
systemctl enable "$SERVICE" >/dev/null
systemctl restart "$SERVICE"

CERT_HINT=""
if [[ "$WEBSERVER" == "apache" ]]; then
  step "Apache: neue Website $DOMAIN hinzufügen (andere Websites bleiben unverändert)"
  a2enmod -q proxy proxy_http headers rewrite >/dev/null
  CONF="/etc/apache2/sites-available/$SERVICE.conf"
  cat > "$CONF" <<EOF
# Hauptsache gemütlich – leitet an die Website auf Port $PORT weiter
<VirtualHost *:80>
	ServerName $DOMAIN
	ServerAlias www.$DOMAIN

	ProxyPreserveHost On
	ProxyTimeout 120
	# Nur die vom Proxy ermittelte Besucher-IP weitergeben
	RequestHeader unset X-Forwarded-For
	ProxyPass / http://127.0.0.1:$PORT/
	ProxyPassReverse / http://127.0.0.1:$PORT/

	ErrorLog \${APACHE_LOG_DIR}/$SERVICE-error.log
	CustomLog \${APACHE_LOG_DIR}/$SERVICE-access.log combined
</VirtualHost>
EOF
  a2ensite -q "$SERVICE" >/dev/null
  if ! apache2ctl configtest 2>/dev/null; then
    a2dissite -q "$SERVICE" >/dev/null
    echo "Apache-Konfiguration fehlerhaft – neue Seite wieder deaktiviert, nichts kaputt:"
    apache2ctl configtest || true
    exit 1
  fi
  systemctl reload apache2

  step "HTTPS-Zertifikat (Let's Encrypt)"
  command -v certbot >/dev/null || apt-get install -y -q certbot python3-certbot-apache
  if certbot --apache --non-interactive --agree-tos --redirect --keep-until-expiring \
       --register-unsafely-without-email -d "$DOMAIN" -d "www.$DOMAIN"; then
    systemctl reload apache2
  else
    CERT_HINT="Zertifikat noch nicht erhalten – meist zeigt die Domain noch nicht auf diesen Server.
    Später nachholen mit:
    certbot --apache --redirect -d $DOMAIN -d www.$DOMAIN"
  fi
else
  step "Caddy (Webserver mit automatischem HTTPS)"
  if ! command -v caddy >/dev/null; then
    curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
    curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
    chmod o+r /usr/share/keyrings/caddy-stable-archive-keyring.gpg /etc/apt/sources.list.d/caddy-stable.list
    apt-get update -q
    apt-get install -y -q caddy
  fi
  if [[ -f /etc/caddy/Caddyfile ]] && ! grep -q "reverse_proxy 127.0.0.1:$PORT" /etc/caddy/Caddyfile; then
    cp /etc/caddy/Caddyfile "/etc/caddy/Caddyfile.vorher-$(date +%Y%m%d%H%M%S)"
  fi
  cat > /etc/caddy/Caddyfile <<EOF
www.$DOMAIN {
	redir https://$DOMAIN{uri} permanent
}

$DOMAIN {
	encode zstd gzip
	reverse_proxy 127.0.0.1:$PORT
}
EOF
  systemctl reload caddy || systemctl restart caddy

  if command -v ufw >/dev/null; then
    ufw allow OpenSSH >/dev/null; ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null
  fi
fi

step "Tägliche Sicherung (03:30 Uhr, 14 Tage aufbewahrt)"
cat > /etc/cron.d/hauptsache-gemuetlich-backup <<EOF
30 3 * * * root bash $APP_DIR/deploy/backup.sh >/dev/null 2>&1
EOF

sleep 5
if curl -fsS -o /dev/null "http://127.0.0.1:$PORT/"; then STATUS="läuft"; else STATUS="antwortet noch nicht – siehe: journalctl -u $SERVICE -n 50"; fi

echo
echo "================================================================"
echo " Fertig. Website-Dienst: $STATUS"
[[ -n "$CERT_HINT" ]] && echo " $CERT_HINT"
echo
echo " 1. Öffne https://$DOMAIN/admin/einrichtung"
echo "    (klappt erst, wenn die Domain auf diesen Server zeigt)"
echo " 2. Einrichtungs-Code: $(grep '^SETUP_TOKEN=' "$ENV_FILE" | cut -d= -f2)"
echo
echo " Zugangsdaten: $ENV_FILE   Daten/Bilder: $DATA_DIR"
echo "================================================================"
