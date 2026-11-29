import type { Metadata } from "next";
import Link from "next/link";
import { Field, LegalPage } from "@/components/site/Legal";
import { mailConfigured } from "@/lib/newsletter";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Datenschutzerklärung", alternates: { canonical: "/datenschutz" } };

export default async function PrivacyPage() {
  const s = await getSettings();
  return (
    <LegalPage title="Datenschutzerklärung">
      <h2>1. Verantwortliche Stelle</h2>
      <p>
        <Field value={s.legal_owner} placeholder="Name" />, <Field value={s.legal_street} placeholder="Straße" />,{" "}
        <Field value={s.legal_city} placeholder="PLZ Ort" />, E-Mail: <Field value={s.legal_email} placeholder="E-Mail" />
      </p>

      <h2>2. Aufruf der Website und Hosting</h2>
      <p>
        Beim Aufruf verarbeitet unser Hosting-Anbieter technisch notwendige Daten (z. B. IP-Adresse, Zeitpunkt,
        aufgerufene Seite, Browsertyp) in Server-Protokollen, um die Website sicher ausliefern zu können
        (Art. 6 Abs. 1 lit. f DSGVO).
      </p>
      <p>
        Hosting, Datenbank und Bildspeicher: <Field value={s.legal_hosting} placeholder="Anbieter mit Anschrift, Serverstandort und Speicherdauer der Protokolle" />.
        Mit den Anbietern bestehen Verträge zur Auftragsverarbeitung.
      </p>

      <h2>3. Keine Analyse- oder Werbe-Cookies</h2>
      <p>
        Diese Website setzt beim Besuch keine Cookies, verwendet keine Analyse-Werkzeuge und bindet keine Skripte,
        Schriften oder Bilder von Drittanbietern ein. Details unter{" "}
        <Link href="/cookie-einstellungen">Cookie-Einstellungen</Link>.
      </p>

      <h2>4. Pinterest</h2>
      <p>
        „Merken“-Schaltflächen und Verweise auf Pinterest sind reine Links. Erst wenn du sie anklickst, wirst du zu
        Pinterest weitergeleitet; Anbieter für Europa ist die Pinterest Europe Ltd., Irland. Dort gilt deren
        Datenschutzerklärung.
      </p>

      <h2>5. Affiliate-Links</h2>
      <p>
        Gekennzeichnete Links führen zu Partner-Shops. Beim Anklicken erfährt der Shop bzw. das Partnerprogramm, dass
        du von unserer Website kommst, und kann dafür eigene Cookies oder Kennungen verwenden. Für diese
        Verarbeitung ist der jeweilige Anbieter verantwortlich. Mehr unter{" "}
        <Link href="/affiliate-hinweise">Affiliate-Hinweise</Link>.
      </p>

      <h2>6. Newsletter</h2>
      <p>
        Wenn du dich anmeldest, speichern wir deine E-Mail-Adresse sowie die Zeitpunkte der Anmeldung und Bestätigung
        (Double-Opt-in). Rechtsgrundlage ist deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO), die du jederzeit mit
        Wirkung für die Zukunft widerrufen kannst – über den Abmeldelink oder per E-Mail an uns.
        {mailConfigured() && " Der Versand erfolgt über Brevo (Sendinblue SAS, Frankreich) als Auftragsverarbeiter."}
      </p>

      <h2>7. Kontakt per E-Mail</h2>
      <p>
        Schreibst du uns, verarbeiten wir deine Angaben ausschließlich zur Beantwortung (Art. 6 Abs. 1 lit. b bzw. f
        DSGVO) und löschen sie, sobald sie nicht mehr benötigt werden und keine Aufbewahrungspflichten bestehen.
      </p>

      <h2>8. Deine Rechte</h2>
      <p>
        Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit
        und Widerspruch sowie das Recht, dich bei einer Datenschutz-Aufsichtsbehörde zu beschweren.
      </p>
    </LegalPage>
  );
}
