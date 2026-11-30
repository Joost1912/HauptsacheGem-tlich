# Website auf den eigenen Server bringen

Für einen eigenen Server (vServer oder Root-Server) mit **Debian oder Ubuntu**. Auf dem Server laufen dann:
die Website und eine eigene PostgreSQL-Datenbank. Läuft auf dem Server schon **Apache** mit anderen
Websites, wird die neue Seite dort zusätzlich eingehängt und bekommt ein Let's-Encrypt-Zertifikat –
die anderen Websites, MariaDB und PM2-Apps bleiben unverändert. Auf einem leeren Server übernimmt Caddy
Webserver und HTTPS. Supabase, Vercel und andere Dienste sind nicht nötig. Nach neuen Pins sucht die Website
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
bash /opt/hauptsache-gemuetlich/deploy/setup-server.sh hauptsache-gemuetlich.de
```

Das dauert etwa 5 bis 10 Minuten. Am Ende steht ein **Einrichtungs-Code** – kurz notieren.

Ist der Ordner schon da (zweiter Versuch), statt `git clone` vorher `git -C /opt/hauptsache-gemuetlich pull`.

Zeigt die Domain beim Ausführen noch nicht auf den Server, klappt nur das Zertifikat nicht. Das Skript
nennt dann den Befehl, mit dem du es später nachholst.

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

## Sicherheit

Die Website selbst ist abgesichert (verschlüsselte Passwörter, Sperre nach Fehlversuchen, geschützte
Verwaltung, Sicherheits-Header, nur HTTPS). Der Server teilt sich aber alles mit den anderen Programmen darauf –
deshalb lohnen sich diese Schritte:

**1. Grundabsicherung** (automatische Sicherheitsupdates, Sperre gegen Passwort-Raten bei SSH,
Übersicht offener Ports):

```bash
bash /opt/hauptsache-gemuetlich/deploy/haerten.sh
```

Tauchen in der Port-Übersicht z. B. `3306` (MariaDB) oder `3000` (PM2-App) mit `0.0.0.0` auf,
sind diese Dienste aus dem Internet erreichbar. Das sollte für die jeweilige Anwendung geprüft werden.

**2. SSH-Schlüssel statt Passwort.** In PowerShell auf deinem PC:

```powershell
ssh-keygen -t ed25519
```

```powershell
type $env:USERPROFILE.sshid_ed25519.pub | ssh root@1.2.3.4 "mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys"
```

Dann ein **neues** Fenster öffnen und `ssh root@1.2.3.4` testen – es darf kein Passwort mehr gefragt werden.
Erst wenn das klappt, auf dem Server die Passwort-Anmeldung abschalten (das alte Fenster offen lassen, bis es
getestet ist):

```bash
echo "PasswordAuthentication no" > /etc/ssh/sshd_config.d/10-nur-schluessel.conf && systemctl reload ssh
```

Den Schlüssel (`.ssh`-Ordner im Benutzerordner) gut sichern – ohne ihn geht es nur noch über die
Notfall-Konsole des Hosters.

**3. Starkes Admin-Passwort** für die Website (mindestens 10 Zeichen, besser ein Passwort-Manager).

## Wo liegt was?

| Was | Wo |
|---|---|
| Programm | `/opt/hauptsache-gemuetlich` |
| Zugangsdaten und Einstellungen | `/etc/hauptsache-gemuetlich.env` (danach `systemctl restart hauptsache-gemuetlich`) |
| Hochgeladene Bilder | `/var/lib/hauptsache-gemuetlich/uploads` |
| Datenbank | PostgreSQL, Datenbank `hauptsache` |
| Webserver | Apache: `/etc/apache2/sites-available/hauptsache-gemuetlich.conf` · Caddy: `/etc/caddy/Caddyfile` |

## Wenn etwas nicht klappt

| Problem | Prüfen mit |
|---|---|
| Läuft die Website? | `systemctl status hauptsache-gemuetlich` |
| Fehlermeldungen der Website | `journalctl -u hauptsache-gemuetlich -n 50` |
| HTTPS/Zertifikat | Apache: `certbot certificates` · Caddy: `journalctl -u caddy -n 50` – meist zeigt die Domain noch nicht auf den Server |
| Zeigt die Domain richtig? | in PowerShell: `Resolve-DnsName deine-domain.de` |
| Passwort vergessen | `sudo -u postgres psql hauptsache -c "DELETE FROM users;"`, dann erneut `/admin/einrichtung` (Code in der `.env`-Datei) |

Hat der Hoster eine eigene Firewall im Kundenbereich, müssen dort die Ports **80** und **443** offen sein.
