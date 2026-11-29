import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/site/Legal";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Affiliate-Hinweise", alternates: { canonical: "/affiliate-hinweise" } };

export default async function AffiliatePage() {
  const s = await getSettings();
  return (
    <LegalPage title="Affiliate-Hinweise">
      <p>
        Transparenz ist mir wichtig: Auf dieser Website findest du Affiliate-Links. Sie sind mit einem Sternchen (*)
        oder dem Wort „Anzeige“ gekennzeichnet.
      </p>
      <h2>Was bedeutet das?</h2>
      <p>
        Klickst du auf einen solchen Link und kaufst im verlinkten Shop ein, erhalte ich eine kleine Provision.{" "}
        <strong>Für dich ändert sich am Preis nichts.</strong> Mit der Provision unterstützt du dieses Magazin.
      </p>
      <h2>Wie wähle ich Produkte aus?</h2>
      <p>
        Ich empfehle Produkte, die zum Thema passen und die ich selbst ansprechend finde. Preise und Verfügbarkeit
        können sich jederzeit ändern; maßgeblich sind immer die Angaben im jeweiligen Shop.
      </p>
      {s.legal_amazon_partner === "ja" && (
        <>
          <h2>Amazon-Partnerprogramm</h2>
          <p>Als Amazon-Partner verdiene ich an qualifizierten Verkäufen.</p>
        </>
      )}
      <p>
        Fragen dazu? Melde dich gern über die <Link href="/kontakt">Kontaktseite</Link>.
      </p>
    </LegalPage>
  );
}
