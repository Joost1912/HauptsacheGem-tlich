import type { Metadata, Viewport } from "next";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/fraunces/wght-italic.css";
import "@fontsource-variable/figtree";
import "./globals.css";
import { env } from "@/lib/env";

// Inhalte kommen immer frisch aus der Datenbank (Änderungen sind sofort sichtbar).
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: {
    default: "Hauptsache gemütlich – Ideen für Zuhause & Familie",
    template: "%s | Hauptsache gemütlich",
  },
  description:
    "Das Lifestyle-Magazin für ein gemütliches Zuhause: Ideen für Wohnen, Familie, Geschenke, Küche, Selfcare und die Jahreszeiten.",
  openGraph: { siteName: "Hauptsache gemütlich", locale: "de_DE", type: "website" },
};

export const viewport: Viewport = { themeColor: "#fbf7f1" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
