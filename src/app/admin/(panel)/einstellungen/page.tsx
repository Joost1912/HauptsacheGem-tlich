import { changePasswordAction, saveSettingsAction } from "@/app/admin/actions";
import { ActionForm, SubmitButton } from "@/components/admin/Forms";
import { ImageField } from "@/components/admin/ImageUpload";
import { PageTitle } from "@/components/admin/Ui";
import { requireAdmin } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import { mailConfigured } from "@/lib/newsletter";
import { getSettings, type SettingKey } from "@/lib/settings";

export default async function SettingsPage() {
  const user = await requireAdmin();
  const [s, subscribers] = await Promise.all([
    getSettings(),
    queryOne<{ n: number }>("SELECT count(*)::int AS n FROM subscribers WHERE confirmed_at IS NOT NULL"),
  ]);

  const input = (name: SettingKey, label: string, placeholder = "") => (
    <div>
      <label htmlFor={name} className="label">{label}</label>
      <input id={name} name={name} defaultValue={s[name]} placeholder={placeholder} className="input" />
    </div>
  );
  const area = (name: SettingKey, label: string) => (
    <div>
      <label htmlFor={name} className="label">{label}</label>
      <textarea id={name} name={name} rows={3} defaultValue={s[name]} className="input" />
    </div>
  );

  return (
    <>
      <PageTitle title="Einstellungen" />

      <ActionForm action={saveSettingsAction} className="space-y-6">
        <section className="panel space-y-4">
          <h2 className="text-2xl">Startseite</h2>
          {input("tagline", "Unterzeile unter dem Namen")}
          {input("hero_title", "Große Überschrift")}
          {area("hero_text", "Begrüßungstext")}
          <div>
            <span className="label">Großes Titelfoto (ohne eigenes Foto erscheint das mitgelieferte Bild)</span>
            <ImageField name="hero_image" defaultValue={s.hero_image} aspect="aspect-[5/6] w-32" />
          </div>
          {input("about_title", "Überschrift der Vorstellung")}
          {area("about_text", "Vorstellungstext")}
          <div>
            <span className="label">Foto zur Vorstellung (optional)</span>
            <ImageField name="about_image" defaultValue={s.about_image} />
          </div>
        </section>

        <section className="panel space-y-4">
          <h2 className="text-2xl">Angaben für Impressum &amp; Datenschutz</h2>
          <p className="hint">Leere Felder werden auf der Website als deutlich markierte Platzhalter angezeigt.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {input("legal_business", "Name des Kleingewerbes")}
            {input("legal_owner", "Vor- und Nachname")}
            {input("legal_street", "Straße und Hausnummer")}
            {input("legal_city", "PLZ und Ort")}
            {input("legal_email", "Kontakt-E-Mail")}
            {input("legal_phone", "Telefon")}
            {input("legal_vat_id", "Umsatzsteuer-ID (nur falls vorhanden)")}
            <div>
              <label htmlFor="legal_amazon_partner" className="label">Teilnahme am Amazon-Partnerprogramm?</label>
              <select id="legal_amazon_partner" name="legal_amazon_partner" defaultValue={s.legal_amazon_partner} className="input">
                <option value="">Nein</option>
                <option value="ja">Ja</option>
              </select>
            </div>
          </div>
          {input("legal_hosting", "Hosting-Anbieter (Name, Anschrift, Serverstandort, Speicherdauer)")}
        </section>

        <SubmitButton busy="Wird gespeichert …">Einstellungen speichern</SubmitButton>
      </ActionForm>

      <section className="panel mt-8">
        <h2 className="text-2xl">Newsletter</h2>
        <p className="hint">
          {subscribers?.n ?? 0} bestätigte Anmeldungen.{" "}
          {mailConfigured()
            ? "Der Versand der Bestätigungs-E-Mails ist eingerichtet."
            : "E-Mail-Versand noch nicht eingerichtet (BREVO_API_KEY, NEWSLETTER_FROM_EMAIL) – auf der Live-Website ist die Anmeldung so lange ausgeblendet."}
        </p>
        <a href="/api/admin/newsletter" className="btn-outline mt-4">Adressen als CSV herunterladen</a>
      </section>

      <section className="panel mt-6">
        <h2 className="text-2xl">Passwort ändern</h2>
        <p className="hint">Angemeldet als {user.email}</p>
        <ActionForm action={changePasswordAction} className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="current" className="label">Bisheriges Passwort</label>
            <input id="current" name="current" type="password" required autoComplete="current-password" className="input" />
          </div>
          <div>
            <label htmlFor="password" className="label">Neues Passwort</label>
            <input id="password" name="password" type="password" required autoComplete="new-password" className="input" />
          </div>
          <div>
            <label htmlFor="password2" className="label">Wiederholen</label>
            <input id="password2" name="password2" type="password" required autoComplete="new-password" className="input" />
          </div>
          <div className="sm:col-span-3"><SubmitButton className="btn-outline">Passwort ändern</SubmitButton></div>
        </ActionForm>
      </section>
    </>
  );
}
