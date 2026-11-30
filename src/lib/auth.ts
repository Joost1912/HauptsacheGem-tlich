import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { query, queryOne } from "@/lib/db";
import { hashPassword, randomToken, sha256, verifyPassword } from "@/lib/crypto";
import { env } from "@/lib/env";

const COOKIE = "hg_admin";
const SESSION_DAYS = 30;
const MAX_ATTEMPTS = 8;
export const MIN_PASSWORD = 10;

export type User = { id: number; email: string };

export const getUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  return queryOne<User>(
    `SELECT u.id, u.email FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [sha256(token)],
  );
});

/** Muss am Anfang jeder Admin-Seite und jeder Admin-Aktion stehen. */
export async function requireAdmin(): Promise<User> {
  const user = await getUser();
  if (!user) redirect("/admin/login");
  return user;
}

export async function hasAdmin(): Promise<boolean> {
  return Boolean(await queryOne("SELECT 1 FROM users LIMIT 1"));
}

export async function createAdmin(email: string, password: string): Promise<number> {
  // Die Bedingung im INSERT verhindert, dass je ein zweites Konto entsteht.
  const rows = await query<{ id: number }>(
    `INSERT INTO users (email, password_hash)
     SELECT $1, $2 WHERE NOT EXISTS (SELECT 1 FROM users) RETURNING id`,
    [email.toLowerCase(), await hashPassword(password)],
  );
  if (!rows[0]) throw new Error("Es gibt bereits ein Admin-Konto.");
  return rows[0].id;
}

export async function startSession(userId: number): Promise<void> {
  const token = randomToken();
  const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await query("DELETE FROM sessions WHERE expires_at < now()");
  await query("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1,$2,$3)", [
    sha256(token),
    userId,
    expires.toISOString(),
  ]);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    // auch "npm start" auf dem eigenen Rechner (http://localhost) muss funktionieren
    secure: env.siteUrl.startsWith("https://"),
    path: "/",
    expires,
  });
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) await query("DELETE FROM sessions WHERE token_hash = $1", [sha256(token)]);
  store.delete(COOKIE);
}

export async function login(email: string, password: string): Promise<{ error?: string }> {
  const h = await headers();
  // Der letzte Eintrag stammt vom eigenen Webserver (Apache/Caddy) – die vorderen kann der Besucher fälschen.
  const ip = h.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "local";
  const key = sha256(ip);
  await query("DELETE FROM login_attempts WHERE created_at < now() - interval '15 minutes'");
  const [{ count }] = await query<{ count: string }>(
    "SELECT count(*) AS count FROM login_attempts WHERE key = $1",
    [key],
  );
  if (Number(count) >= MAX_ATTEMPTS) {
    return { error: "Zu viele Versuche. Bitte warte 15 Minuten." };
  }

  const user = await queryOne<{ id: number; password_hash: string }>(
    "SELECT id, password_hash FROM users WHERE email = $1",
    [email.trim().toLowerCase()],
  );
  // auch ohne Treffer rechnen, damit die Antwortzeit nichts verrät
  const dummy = `scrypt$${"0".repeat(32)}$${"0".repeat(128)}`;
  const ok = await verifyPassword(password, user?.password_hash ?? dummy);
  if (!user || !ok) {
    await query("INSERT INTO login_attempts (key) VALUES ($1)", [key]);
    return { error: "E-Mail oder Passwort stimmt nicht." };
  }
  await startSession(user.id);
  return {};
}
