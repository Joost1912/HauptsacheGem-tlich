import type { Metadata } from "next";
import { Field, LegalPage } from "@/components/site/Legal";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Kontakt", alternates: { canonical: "/kontakt" } };

export default async function ContactPage() {
  const s = await getSettings();
  return (
    <LegalPage title="Kontakt">
      <p>Du hast eine Frage, eine Idee oder möchtest zusammenarbeiten? Ich freue mich über deine Nachricht.</p>
      <h2>E-Mail</h2>
      <p>
        {s.legal_email ? (
          <a href={`mailto:${s.legal_email}`}>{s.legal_email}</a>
        ) : (
          <Field value="" placeholder="E-Mail-Adresse – im Admin-Bereich unter Einstellungen eintragen" />
        )}
      </p>
      {s.legal_phone && (
        <>
          <h2>Telefon</h2>
          <p>{s.legal_phone}</p>
        </>
      )}
      <h2>Pinterest</h2>
      <p>
        <a href={s.pinterest_profile} target="_blank" rel="noopener noreferrer">
          Hauptsache gemütlich auf Pinterest
        </a>
      </p>
    </LegalPage>
  );
}
