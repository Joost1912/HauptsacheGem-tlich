import type { Metadata } from "next";
import { LegalPage } from "@/components/site/Legal";

export const metadata: Metadata = { title: "Cookie-Einstellungen", alternates: { canonical: "/cookie-einstellungen" } };

export default function CookiePage() {
  return (
    <LegalPage title="Cookie-Einstellungen">
      <p>
        <strong>Hier gibt es nichts einzustellen – und das ist eine gute Nachricht.</strong> Beim Besuch dieser Website
        werden keine Cookies gesetzt, es gibt kein Tracking und keine Werbenetzwerke. Deshalb brauchst du auch kein
        Cookie-Banner wegzuklicken.
      </p>
      <h2>Die einzige Ausnahme</h2>
      <p>
        Im geschützten Verwaltungsbereich wird nach der Anmeldung ein technisch notwendiges Cookie
        („hg_admin“, gültig bis zu 30 Tage) gesetzt. Das betrifft nur die Betreiberin.
      </p>
      <h2>Externe Seiten</h2>
      <p>
        Wenn du über einen Link zu Pinterest oder in einen Shop wechselst, gelten dort die Cookie-Regeln des jeweiligen
        Anbieters. Vorhandene Cookies kannst du jederzeit in den Einstellungen deines Browsers löschen.
      </p>
    </LegalPage>
  );
}
