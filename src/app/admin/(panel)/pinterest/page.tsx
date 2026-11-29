import { disconnectPinterestAction, savePinterestProfileAction, syncNowAction } from "@/app/admin/actions";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/admin/Forms";
import { PageTitle } from "@/components/admin/Ui";
import { requireAdmin } from "@/lib/auth";
import { env } from "@/lib/env";
import { apiConfigured, isConnected, redirectUri } from "@/lib/pinterest/api";
import { lastSync, pinCount } from "@/lib/pinterest/sync";
import { getSettings } from "@/lib/settings";
import { formatDateTime } from "@/lib/text";

const SOURCES = { api: "Pinterest-API", rss: "öffentlicher Profil-Feed", webhook: "Webhook" };

const MESSAGES: Record<string, [boolean, string]> = {
  verbunden: [true, "Pinterest ist jetzt verbunden."],
  abgebrochen: [false, "Die Verbindung wurde abgebrochen."],
  fehler: [false, "Die Verbindung hat nicht geklappt. Bitte prüfe App-ID, App-Geheimnis und Redirect-Adresse."],
};

export default async function PinterestPage({ searchParams }: { searchParams: Promise<{ meldung?: string }> }) {
  await requireAdmin();
  const [settings, sync, count, connected] = await Promise.all([getSettings(), lastSync(), pinCount(), isConnected()]);
  const message = MESSAGES[(await searchParams).meldung ?? ""];

  return (
    <>
      <PageTitle title="Pinterest-Verbindung" text="So kommen deine neuen Pins als Entwürfe hierher." />
      {message && (
        <p role="status" className={`mb-5 rounded-xl px-4 py-3 text-sm font-semibold ${message[0] ? "bg-beige text-sage" : "bg-blush text-clay-dark"}`}>
          {message[1]}
        </p>
      )}

      <section className="panel">
        <h2 className="text-2xl">Status</h2>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="font-semibold">Quelle</dt><dd>{connected ? SOURCES.api : SOURCES.rss}</dd></div>
          <div><dt className="font-semibold">Importierte Pins</dt><dd>{count}</dd></div>
          <div><dt className="font-semibold">Zuletzt geprüft</dt><dd>{sync ? formatDateTime(sync.at) : "noch nie"}</dd></div>
          <div>
            <dt className="font-semibold">Ergebnis</dt>
            <dd className={sync && !sync.ok ? "text-clay-dark" : ""}>{sync?.message ?? "–"}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="font-semibold">Automatischer Abruf</dt>
            <dd>
              {env.cronSecret
                ? "Vorbereitet: Der Zeitplan beim Hoster bzw. bei GitHub ruft die Website regelmäßig auf."
                : process.env.VERCEL
                  ? "Noch nicht eingerichtet – CRON_SECRET fehlt (siehe Anleitung)."
                  : "Läuft die Website mit „npm start“, prüft sie alle 30 Minuten selbst. Beim Entwickeln bitte den Knopf nutzen."}
            </dd>
          </div>
        </dl>
        <ActionForm action={syncNowAction} className="mt-5">
          <SubmitButton busy="Pins werden geholt …">Jetzt nach neuen Pins suchen</SubmitButton>
        </ActionForm>
      </section>

      <section className="panel mt-6">
        <h2 className="text-2xl">1. Pinterest-Profil (sofort nutzbar)</h2>
        <p className="hint">
          Ohne weitere Zugangsdaten liest die Website den öffentlichen Feed deines Profils. Er enthält die neuesten
          Pins mit Titel, Beschreibung, Bild und Link.
        </p>
        <ActionForm action={savePinterestProfileAction} className="mt-4">
          <label htmlFor="pinterest_username" className="label">Pinterest-Benutzername</label>
          <div className="flex flex-wrap gap-2">
            <input id="pinterest_username" name="pinterest_username" defaultValue={settings.pinterest_username} className="input max-w-xs" />
            <SubmitButton className="btn-outline">Speichern</SubmitButton>
          </div>
        </ActionForm>
      </section>

      <section className="panel mt-6">
        <h2 className="text-2xl">2. Offizielle Pinterest-API (optional)</h2>
        {!apiConfigured() ? (
          <p className="hint">
            Dafür braucht es eine eigene App bei developers.pinterest.com. Trage dann PINTEREST_CLIENT_ID und
            PINTEREST_CLIENT_SECRET beim Hoster ein (Anleitung: docs/ZUGANGSDATEN.md). Als Redirect-Adresse in der
            Pinterest-App eintragen: <code className="break-all rounded bg-beige px-1">{redirectUri()}</code>
          </p>
        ) : connected ? (
          <>
            <p className="hint">Verbunden. Die Website nutzt die API und weicht bei Störungen auf den Feed aus.</p>
            <form action={disconnectPinterestAction} className="mt-4">
              <ConfirmButton question="Verbindung zu Pinterest trennen?">Verbindung trennen</ConfirmButton>
            </form>
          </>
        ) : (
          <>
            <p className="hint">
              Redirect-Adresse in der Pinterest-App: <code className="break-all rounded bg-beige px-1">{redirectUri()}</code>
            </p>
            {/* bewusst ein normaler Link: führt zu einer externen Anmeldung */}
            <a href="/api/pinterest/oauth/start" className="btn-primary mt-4">Mit Pinterest verbinden</a>
          </>
        )}
      </section>

      <section className="panel mt-6">
        <h2 className="text-2xl">3. Webhook für Make oder Zapier (optional)</h2>
        <p className="hint">
          {env.webhookSecret ? "Aktiv." : "Noch nicht aktiv – PINTEREST_WEBHOOK_SECRET fehlt."} Adresse:{" "}
          <code className="break-all rounded bg-beige px-1">{env.siteUrl}/api/pinterest/webhook</code>
        </p>
      </section>
    </>
  );
}
