import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { confirmAction, unsubscribeAction } from "@/app/(site)/actions";

export const metadata: Metadata = { title: "Newsletter", robots: { index: false } };

const COPY = {
  bestaetigen: {
    title: "Anmeldung bestätigen",
    button: "Ja, Newsletter abonnieren",
    done: "Deine Anmeldung ist bestätigt. Schön, dass du dabei bist!",
    action: confirmAction,
  },
  abmelden: {
    title: "Newsletter abmelden",
    button: "Jetzt abmelden",
    done: "Du bist abgemeldet und deine Adresse wurde gelöscht.",
    action: unsubscribeAction,
  },
};

export default async function NewsletterPage({ params, searchParams }: {
  params: Promise<{ aktion: string }>;
  searchParams: Promise<{ token?: string; ergebnis?: string }>;
}) {
  const { aktion } = await params;
  if (aktion !== "bestaetigen" && aktion !== "abmelden") notFound();
  const { token = "", ergebnis } = await searchParams;
  const copy = COPY[aktion];

  return (
    <div className="mx-auto max-w-lg px-5 py-24 text-center">
      <h1 className="text-4xl">{copy.title}</h1>
      {ergebnis === "ok" ? (
        <p role="status" className="mt-6 text-cocoa">{copy.done}</p>
      ) : ergebnis === "fehler" || !token ? (
        <p role="alert" className="mt-6 text-cocoa">Dieser Link ist ungültig oder wurde bereits verwendet.</p>
      ) : (
        <form action={copy.action} className="mt-8">
          <input type="hidden" name="token" value={token} />
          <button type="submit" className="btn-primary">{copy.button}</button>
        </form>
      )}
      <Link href="/" className="link mt-8 inline-block">Zur Startseite</Link>
    </div>
  );
}
