# Hauptsache gemütlich

Lifestyle-Magazin mit Pinterest-Anbindung und Affiliate-Produktkarten.

- **Für den Alltag:** [docs/ANLEITUNG.md](docs/ANLEITUNG.md) – Beiträge bearbeiten und veröffentlichen
- **Eigener Server:** [docs/SERVER.md](docs/SERVER.md) – Website auf die Domain bringen
- **Zugangsdaten:** [docs/ZUGANGSDATEN.md](docs/ZUGANGSDATEN.md) – optionale Dienste (Pinterest-API, Newsletter)

## Lokal starten

Voraussetzung: Node.js ab Version 22.

```
npm install
npm run dev
```

Dann <http://localhost:3000/admin/einrichtung> öffnen und das Konto anlegen.
Zugangsdaten sind lokal nicht nötig: Datenbank und Bilder liegen im Ordner `data/`.

| Befehl | Zweck |
|---|---|
| `npm run dev` | Entwicklungsserver |
| `npm run build` und `npm start` | wie im Live-Betrieb (sucht alle 30 Minuten selbst nach Pins) |
| `npm test` | automatische Tests |
| `npm run typecheck` | Typprüfung |

`data/` gehört nicht ins Git. Liegt das Projekt in einem OneDrive-Ordner, synchronisiert OneDrive auch
`node_modules/` und die laufende Datenbank. Ein Ordner außerhalb von OneDrive ist zuverlässiger.

## Technik

Next.js (App Router), TypeScript, Tailwind CSS. PostgreSQL – lokal eingebettet (PGlite), live z. B. Supabase.
Bilder lokal oder in Supabase Storage. Eigene Anmeldung (scrypt, serverseitige Sitzungen).

```
src/app/(site)/     öffentliche Seiten
src/app/admin/      Verwaltung (jede Seite und Aktion prüft die Anmeldung)
src/app/api/        Cron, Webhook, Pinterest-OAuth, CSV-Export
src/lib/            Datenbank, Beiträge, Pinterest-Import, Bilder, Anmeldung
tests/              automatische Tests
```

Datenbank (`src/lib/db/schema.ts`, wird beim Start automatisch angelegt): `users`, `posts`
(Status und Veröffentlichungsdatum), `pinterest_pins` (eindeutige `pin_id`, Importzeitpunkt),
`categories`, `products` (Favoriten), `affiliate_links` (Produkte je Beitrag), `images` (Galerie),
`settings`, `sessions`, `login_attempts`, `subscribers`.

## Wie der Pinterest-Import funktioniert

| Weg | Zugangsdaten | Hinweis |
|---|---|---|
| Öffentlicher Profil-Feed `pinterest.com/<name>/feed.rss` | keine | Standard. Nur die neuesten Pins; kein dokumentiertes API, Pinterest kann ihn ändern. |
| Offizielle API v5 (`GET /v5/pins`) | Pinterest-App | Wird automatisch genutzt, sobald verbunden; bei Fehlern springt der Feed ein. |
| Webhook `POST /api/pinterest/webhook` | eigenes Geheimnis | Für Make, Zapier und ähnliche Dienste. |

Jeder Weg legt **nur Entwürfe** an. Die Pin-ID ist eindeutig, auch gelöschte Entwürfe kommen nicht wieder.
Pin-Bilder werden in den eigenen Speicher kopiert, die Website braucht Pinterest beim Besuch also nicht.

Pinterest bietet in der hier genutzten Dokumentation keine Benachrichtigung bei neuen Pins.
Deshalb fragt die Website regelmäßig nach.
