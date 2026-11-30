# Live-Schaltung und Zugangsdaten

Alle Werte werden **beim Hoster als Umgebungsvariablen** eingetragen (lokal in `.env.local`, Vorlage:
`.env.example`). Sie gehören niemals ins Git und sind im Browser der Besucher nicht sichtbar.

Die Live-Schaltung selbst wurde noch nicht durchgeführt. Klickwege bei den Anbietern können sich ändern.

## Vorab: Hosting wählen

| Möglichkeit | Datenbank und Bilder | Hinweis |
|---|---|---|
| **Vercel** + Supabase | Supabase | Der kostenlose Vercel-Tarif „Hobby“ ist nur für nicht-kommerzielle Projekte. Für eine Affiliate-Website braucht es den bezahlten Tarif. |
| **Netlify** oder ähnlich + Supabase | Supabase | Nutzungsbedingungen und Grenzen des Tarifs vorher prüfen. |
| **Eigener Server** (Debian/Ubuntu) | PostgreSQL und Bilder auf dem Server | Fertige Einrichtung per Skript: [SERVER.md](SERVER.md). Abschnitte 1–3 hier entfallen dann. |

## 1. Supabase (Datenbank und Bilder)

1. Auf supabase.com ein Projekt anlegen, Region **Frankfurt (EU)**.
2. Oben auf **Connect** → Verbindung **Transaction pooler** kopieren, Passwort einsetzen → `DATABASE_URL`.
3. **Project Settings → API** (bzw. API Keys):
   - Projekt-URL → `SUPABASE_URL`
   - geheimer Server-Schlüssel (`service_role` bzw. `sb_secret_…`) → `SUPABASE_SERVICE_ROLE_KEY`
4. **Storage → New bucket**: Name `media`, **privat lassen** (die Website liefert die Bilder selbst aus).

Die Tabellen legt die Website beim ersten Start selbst an, inklusive Zugriffsschutz (Row Level Security).

## 2. Pflichtwerte der Website

| Variable | Wert |
|---|---|
| `SITE_URL` | die endgültige Adresse, z. B. `https://www.deine-domain.de` |
| `APP_SECRET` | langer Zufallswert |
| `SETUP_TOKEN` | Einmal-Code für das erste Konto |
| `CRON_SECRET` | langer Zufallswert |

Einen Zufallswert erzeugst du so (für jede Variable einen neuen):

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

Nach dem ersten Start **sofort** `deine-adresse.de/admin/einrichtung` öffnen und das Konto deiner Mutter anlegen.
Danach ist die Einrichtung gesperrt.

**Passwort vergessen?** In Supabase im SQL-Editor `DELETE FROM users;` ausführen und
`/admin/einrichtung` erneut aufrufen. Beiträge bleiben erhalten.

## 3. Automatischer Pin-Abruf

- **GitHub (alle 30 Minuten):** Im Repository unter *Settings → Secrets and variables → Actions* die
  Secrets `SITE_URL` und `CRON_SECRET` anlegen. Der Ablauf steht in `.github/workflows/pinterest-sync.yml`
  und läuft, sobald er im Hauptzweig auf GitHub liegt. Zum Testen: *Actions → Pinterest-Abruf → Run workflow*.
  GitHub verzögert Zeitpläne gelegentlich und schaltet sie in öffentlichen Repositories nach 60 Tagen ohne
  Aktivität ab.
- **Vercel (Reserve):** `vercel.json` ruft zusätzlich einmal täglich auf. `CRON_SECRET` genügt.
- **Eigener Server:** passiert von selbst.

## 4. Optional: offizielle Pinterest-API

Nicht nötig, solange der Profil-Feed funktioniert. Voraussetzung: Die Website ist bereits online
(Pinterest verlangt eine erreichbare Datenschutzerklärung).

1. Pinterest-**Unternehmenskonto** verwenden.
2. Auf developers.pinterest.com unter *My apps* eine App anlegen und **Trial access** beantragen.
3. Als Redirect-Adresse eintragen: `https://www.deine-domain.de/api/pinterest/oauth/callback`
4. App-ID → `PINTEREST_CLIENT_ID`, App secret → `PINTEREST_CLIENT_SECRET`.
5. Im Admin unter **Pinterest-Verbindung** auf **„Mit Pinterest verbinden“** klicken.

Laut Pinterest erlaubt *Trial access* das Lesen von Pins. Für *Standard access* wird ein Demo-Video verlangt.
Dieser Weg ist nach der offiziellen Dokumentation gebaut, aber ohne Zugangsdaten noch nicht live getestet.

## 5. Optional: Webhook (Make, Zapier …)

`PINTEREST_WEBHOOK_SECRET` setzen. Der Dienst sendet dann:

```
POST https://www.deine-domain.de/api/pinterest/webhook
Header: x-webhook-secret: <dein Wert>
Body (JSON):
{
  "url": "https://de.pinterest.com/pin/123456789012345678/",
  "title": "…",
  "description": "…",
  "image_url": "https://i.pinimg.com/…",
  "link": "https://…"
}
```

Statt `url` geht auch `pin_id` – dann **als Text**, nicht als Zahl. Bilder werden nur von `i.pinimg.com` geladen.

## 6. Optional: Newsletter

Ohne diese Werte ist die Anmeldung auf der Live-Website ausgeblendet.

1. Konto bei brevo.com anlegen, Absenderadresse bzw. Domain bestätigen.
2. API-Schlüssel erstellen → `BREVO_API_KEY`, Absenderadresse → `NEWSLETTER_FROM_EMAIL`.

Die Website erledigt Anmeldung und Bestätigung (Double-Opt-in). **Newsletter selbst verschickt sie nicht:**
Dafür die Adressen unter *Einstellungen* als CSV herunterladen und in Brevo importieren. Abmeldungen,
die dort passieren, kennt die Website nicht – vor jedem neuen Import abgleichen.

## Vor dem Livegang prüfen

- [ ] Impressum vollständig, keine rosa Platzhalter mehr
- [ ] Datenschutzerklärung rechtlich geprüft (sie ist eine **Vorlage**, keine Rechtsberatung)
- [ ] Hosting-Anbieter in den Einstellungen eingetragen, Verträge zur Auftragsverarbeitung abgeschlossen
- [ ] Vorgaben der Partnerprogramme gelesen (z. B. Kennzeichnung, Preisangaben, Produktbilder)
- [ ] Domain im Partnerprogramm angemeldet
