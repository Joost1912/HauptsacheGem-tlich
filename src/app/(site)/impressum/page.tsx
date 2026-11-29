import type { Metadata } from "next";
import { Field, LegalPage } from "@/components/site/Legal";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Impressum", alternates: { canonical: "/impressum" } };

export default async function ImprintPage() {
  const s = await getSettings();
  return (
    <LegalPage title="Impressum">
      <h2>Angaben gemäß § 5 DDG</h2>
      <p>
        <Field value={s.legal_business} placeholder="Name des Kleingewerbes" />
        <br />
        <Field value={s.legal_owner} placeholder="Vor- und Nachname der Inhaberin" />
        <br />
        <Field value={s.legal_street} placeholder="Straße und Hausnummer" />
        <br />
        <Field value={s.legal_city} placeholder="PLZ und Ort" />
      </p>
      <h2>Kontakt</h2>
      <p>
        E-Mail: <Field value={s.legal_email} placeholder="E-Mail-Adresse" />
        <br />
        Telefon: <Field value={s.legal_phone} placeholder="Telefonnummer oder anderer schneller Kontaktweg" />
      </p>
      {s.legal_vat_id && (
        <>
          <h2>Umsatzsteuer-ID</h2>
          <p>Umsatzsteuer-Identifikationsnummer gemäß § 27a UStG: {s.legal_vat_id}</p>
        </>
      )}
      <h2>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h2>
      <p>
        <Field value={s.legal_owner} placeholder="Vor- und Nachname" />, Anschrift wie oben
      </p>
      <h2>Verbraucherstreitbeilegung</h2>
      <p>
        Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer
        Verbraucherschlichtungsstelle teilzunehmen.
      </p>
    </LegalPage>
  );
}
