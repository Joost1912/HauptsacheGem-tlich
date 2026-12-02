#!/usr/bin/env bash
# Grundabsicherung des Servers. Verändert keine Websites und sperrt niemanden aus.
# Aufruf (als root):  bash /opt/hauptsache-gemuetlich/deploy/haerten.sh
set -euo pipefail
if [[ $EUID -ne 0 ]]; then echo "Bitte als root ausführen."; exit 1; fi
export DEBIAN_FRONTEND=noninteractive
. /etc/os-release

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
prefer_ipv4_if_needed

echo "==> Sicherheitsupdates automatisch einspielen"
apt-get update -q
apt-get install -y -q unattended-upgrades fail2ban
cat > /etc/apt/apt.conf.d/20auto-upgrades <<'EOF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
EOF
echo "Aktiv."

echo
echo "==> fail2ban: sperrt IPs nach wiederholten falschen SSH-Anmeldungen"
mkdir -p /etc/fail2ban/jail.d
cat > /etc/fail2ban/jail.d/hauptsache-sshd.local <<'EOF'
[sshd]
enabled = true
maxretry = 5
findtime = 10m
bantime = 1h
EOF
systemctl enable --now fail2ban >/dev/null
systemctl restart fail2ban
echo "Aktiv."

echo
echo "==> Von außen erreichbare Dienste"
echo "    (Erwartet: 22 = SSH, 80/443 = Webserver. Alles andere sollte nicht offen sein.)"
ss -tlnpH | awk '$4 !~ /^(127\.|\[::1\])/ {print "    " $4 "  " $6}'

echo
echo "==> SSH-Einstellungen"
sshd -T 2>/dev/null | grep -Ei '^(permitrootlogin|passwordauthentication) ' | sed 's/^/    /'
echo "    Empfehlung: Anmeldung per SSH-Schlüssel statt Passwort (Anleitung: docs/SERVER.md, Abschnitt Sicherheit)."

echo
if [[ -f /var/run/reboot-required ]]; then
  echo "==> Es stehen Updates an, die einen Neustart brauchen: bei Gelegenheit 'reboot' ausführen."
fi
echo "Fertig."
