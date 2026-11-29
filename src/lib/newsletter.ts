import "server-only";
import { query, queryOne } from "@/lib/db";
import { env } from "@/lib/env";
import { randomToken } from "@/lib/crypto";

export const mailConfigured = () => Boolean(env.brevoApiKey && env.newsletterFrom);
/** In der lokalen Entwicklung wird der Bestätigungslink nur in der Konsole ausgegeben. */
export const newsletterAvailable = () => mailConfigured() || !env.isProd;

/** Double-Opt-in: Adresse merken und Bestätigungslink schicken. */
export async function subscribe(email: string): Promise<void> {
  const address = email.toLowerCase();
  const existing = await queryOne<{ token: string; confirmed_at: Date | null; recent: boolean }>(
    `SELECT token, confirmed_at, requested_at > now() - interval '10 minutes' AS recent
     FROM subscribers WHERE email = $1`,
    [address],
  );
  if (existing?.confirmed_at || existing?.recent) return;

  // einfache Bremse gegen Missbrauch des Formulars
  const [{ n }] = await query<{ n: number }>(
    "SELECT count(*)::int AS n FROM subscribers WHERE requested_at > now() - interval '1 hour'",
  );
  if (n >= 50) throw new Error("Gerade gehen zu viele Anmeldungen ein. Bitte versuche es später.");

  const token = existing?.token ?? randomToken();
  await query(
    `INSERT INTO subscribers (email, token) VALUES ($1,$2)
     ON CONFLICT (email) DO UPDATE SET requested_at = now()`,
    [address, token],
  );

  const confirm = `${env.siteUrl}/newsletter/bestaetigen?token=${token}`;
  if (!mailConfigured()) {
    console.log(`[Newsletter] Bestätigungslink für die lokale Entwicklung: ${confirm}`);
    return;
  }
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": env.brevoApiKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      sender: { email: env.newsletterFrom, name: "Hauptsache gemütlich" },
      to: [{ email: address }],
      subject: "Bitte bestätige deine Newsletter-Anmeldung",
      textContent: `Hallo,\n\nschön, dass du den Newsletter von „Hauptsache gemütlich“ bekommen möchtest.\nBitte bestätige deine Anmeldung:\n${confirm}\n\nDu warst das nicht? Dann ignoriere diese E-Mail einfach.\n`,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    await query("DELETE FROM subscribers WHERE email = $1 AND confirmed_at IS NULL", [address]);
    throw new Error("Die Bestätigungs-E-Mail konnte nicht gesendet werden.");
  }
}

export async function confirmSubscriber(token: string): Promise<boolean> {
  const rows = await query(
    "UPDATE subscribers SET confirmed_at = COALESCE(confirmed_at, now()) WHERE token = $1 RETURNING id",
    [token],
  );
  return rows.length > 0;
}

export async function removeSubscriber(token: string): Promise<boolean> {
  return (await query("DELETE FROM subscribers WHERE token = $1 RETURNING id", [token])).length > 0;
}
