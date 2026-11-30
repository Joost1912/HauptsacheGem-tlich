"use server";

import { confirmSubscriber, newsletterAvailable, removeSubscriber, subscribe } from "@/lib/newsletter";
import { limitReached, recordAttempt } from "@/lib/ratelimit";
import { emailSchema } from "@/lib/validation";
import { redirect } from "next/navigation";

export type NewsletterState = { ok: boolean; message: string } | null;

export async function subscribeAction(_: NewsletterState, form: FormData): Promise<NewsletterState> {
  const success = { ok: true, message: "Fast geschafft! Bitte bestätige die Anmeldung über den Link in deinem Postfach." };
  if (form.get("website")) return success; // Spam-Bot
  if (!newsletterAvailable()) return { ok: false, message: "Der Newsletter ist noch nicht verfügbar." };
  if (!form.get("consent")) return { ok: false, message: "Bitte stimme dem Erhalt des Newsletters zu." };
  const email = emailSchema.safeParse(String(form.get("email") ?? "").trim());
  if (!email.success) return { ok: false, message: "Bitte gib eine gültige E-Mail-Adresse ein." };
  // höchstens 3 Anmeldungen pro Stunde und Anschluss – verhindert, dass Fremde massenhaft Mails auslösen
  if (await limitReached("newsletter", 3, 60)) {
    return { ok: false, message: "Bitte versuche es in einer Stunde noch einmal." };
  }
  await recordAttempt("newsletter");
  try {
    await subscribe(email.data);
    return success;
  } catch (error) {
    console.error("[Newsletter]", error);
    return { ok: false, message: "Das hat leider nicht geklappt. Bitte versuche es später noch einmal." };
  }
}

// Bestätigen und Abmelden passieren erst per Klick, damit E-Mail-Scanner nichts auslösen.
export async function confirmAction(form: FormData): Promise<void> {
  const ok = await confirmSubscriber(String(form.get("token") ?? ""));
  redirect(`/newsletter/bestaetigen?ergebnis=${ok ? "ok" : "fehler"}`);
}

export async function unsubscribeAction(form: FormData): Promise<void> {
  const ok = await removeSubscriber(String(form.get("token") ?? ""));
  redirect(`/newsletter/abmelden?ergebnis=${ok ? "ok" : "fehler"}`);
}
