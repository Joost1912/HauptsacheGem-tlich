import "server-only";
import { headers } from "next/headers";
import { query } from "@/lib/db";
import { sha256 } from "@/lib/crypto";

/** Besucher-IP. Der letzte Eintrag stammt vom eigenen Webserver (Apache/Caddy) – die vorderen kann man fälschen. */
export async function clientIp(): Promise<string> {
  return (await headers()).get("x-forwarded-for")?.split(",").at(-1)?.trim() || "local";
}

/**
 * Zählt Versuche je Zweck und IP (gespeichert wird nur ein Hash der IP).
 * Gibt true zurück, wenn das Limit im Zeitfenster bereits erreicht ist.
 */
export async function limitReached(purpose: string, max: number, minutes: number): Promise<boolean> {
  const key = sha256(`${purpose}:${await clientIp()}`);
  await query("DELETE FROM login_attempts WHERE created_at < now() - interval '1 day'");
  const [{ n }] = await query<{ n: number }>(
    `SELECT count(*)::int AS n FROM login_attempts WHERE key = $1 AND created_at > now() - make_interval(mins => $2)`,
    [key, minutes],
  );
  return n >= max;
}

export async function recordAttempt(purpose: string): Promise<void> {
  await query("INSERT INTO login_attempts (key) VALUES ($1)", [sha256(`${purpose}:${await clientIp()}`)]);
}
