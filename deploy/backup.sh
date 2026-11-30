#!/usr/bin/env bash
# Sichert Datenbank und hochgeladene Bilder nach /var/backups/hauptsache-gemuetlich.
# Läuft täglich automatisch; Sicherungen älter als 14 Tage werden gelöscht.
set -euo pipefail

TARGET="/var/backups/hauptsache-gemuetlich"
STAMP="$(date +%Y-%m-%d_%H%M)"
mkdir -p "$TARGET"
chmod 750 "$TARGET"

sudo -u postgres pg_dump --format=custom hauptsache > "$TARGET/datenbank_$STAMP.dump"
tar -czf "$TARGET/bilder_$STAMP.tar.gz" -C /var/lib/hauptsache-gemuetlich uploads

find "$TARGET" -type f -mtime +14 -delete
echo "Sicherung gespeichert: $TARGET (Stand $STAMP)"
