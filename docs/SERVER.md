# Website auf den eigenen Server bringen

Für einen eigenen Server (vServer oder Root-Server) mit **Debian oder Ubuntu**. Auf dem Server laufen dann:
die Website, eine PostgreSQL-Datenbank und der Webserver Caddy, der das HTTPS-Zertifikat selbst holt
und verlängert. Supabase, Vercel und andere Dienste sind nicht nötig. Nach neuen Pins sucht die Website
alle 30 Minuten selbst.

Im Folgenden steht `deine-domain.de` für deine Domain und `1.2.3.4` für die IP-Adresse des Servers
(beides findest du im Kundenbereich deines Hosters).

## 1. Domain auf den Server zeigen lassen

Dort, wo die Domain verwaltet wird (DNS-Einstellungen), zwei Einträge anlegen bzw. ändern:

| Typ | Name | Wert |
|---|---|---|
| A | `@` (bzw. leer) | `1.2.3.4` |
| A | `www` | `1.2.3.4` |

Hat der Server auch eine IPv6-Adresse, zusätzlich zwei **AAAA**-Einträge mit dieser Adresse.
Andernfalls vorhandene AAAA-Einträge löschen. Bis die Änderung überall angekommen ist, kann es
von wenigen Minuten bis zu einigen Stunden dauern.

## 2. Mit dem Server verbinden

In PowerShell auf deinem PC (Passwort aus dem Kundenbereich des Hosters):

```powershell
ssh root@1.2.3.4
```

## 3. Website installieren

Auf dem Server diese drei Befehle nacheinander ausführen:

```bash
apt-get update && apt-get install -y git
git clone https://github.com/Joost1912/HauptsacheGem-tlich.git /opt/hauptsache-gemuetlich
bash /opt/hauptsache-gemuetlich/deploy/setup-server.sh deine-domain.de
```

Das dauert etwa 5 bis 10 Minuten. Am Ende steht ein **Einrichtungs-Code** – kurz notieren.

Das Skript bricht ab, wenn schon nginx oder Apache läuft, um nichts kaputt zu machen.
Eine vorhandene Caddy-Konfiguration wird vorher gesichert.

## 4. Konto anlegen

Sobald die Domain auf den Server zeigt: **https://deine-domain.de/admin/einrichtung** öffnen,
Einrichtungs-Code, E-Mail und Passwort eingeben. Danach ist die Einrichtung gesperrt.

Dann unter **Einstellungen** das Impressum ausfüllen und im Dashboard auf
**„Jetzt nach neuen Pins suchen“** klicken.

## Später: Änderungen hochladen

1. Änderungen am PC zu GitHub hochladen (z. B. mit GitHub Desktop: *Commit* und *Push*).
2. Auf dem Server:

```bash
bash /opt/hauptsache-gemuetlich/deploy/update.sh
```

Das Skript sichert vorher die Daten. Während des Neustarts ist die Website etwa eine Minute langsam
oder kurz nicht erreichbar.

## Sicherungen

Jede Nacht um 03:30 Uhr landen Datenbank und Bilder in `/var/backups/hauptsache-gemuetlich`
(14 Tage lang). Die Sicherung liegt auf demselben Server – ab und zu auf den PC holen:

```powershell
scp -r root@1.2.3.4:/var/backups/hauptsache-gemuetlich .
```

## Wo liegt was?

| Was | Wo |
|---|---|
| Programm | `/opt/hauptsache-gemuetlich` |
| Zugangsdaten und Einstellungen | `/etc/hauptsache-gemuetlich.env` (danach `systemctl restart hauptsache-gemuetlich`) |
| Hochgeladene Bilder | `/var/lib/hauptsache-gemuetlich/uploads` |
| Datenbank | PostgreSQL, Datenbank `hauptsache` |
| Webserver | `/etc/caddy/Caddyfile` |

## Wenn etwas nicht klappt

| Problem | Prüfen mit |
|---|---|
| Läuft die Website? | `systemctl status hauptsache-gemuetlich` |
| Fehlermeldungen der Website | `journalctl -u hauptsache-gemuetlich -n 50` |
| HTTPS/Zertifikat | `journalctl -u caddy -n 50` – meist zeigt die Domain noch nicht auf den Server |
| Zeigt die Domain richtig? | in PowerShell: `Resolve-DnsName deine-domain.de` |
| Passwort vergessen | `sudo -u postgres psql hauptsache -c "DELETE FROM users;"`, dann erneut `/admin/einrichtung` (Code in der `.env`-Datei) |

Hat der Hoster eine eigene Firewall im Kundenbereich, müssen dort die Ports **80** und **443** offen sein.
