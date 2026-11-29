import "server-only";
import { env } from "@/lib/env";
import { decrypt, encrypt } from "@/lib/crypto";
import { getRaw, setRaw } from "@/lib/settings";
import type { IncomingPin } from "./feed";

/**
 * Offizielle Pinterest REST API v5.
 * Anmeldung: developers.pinterest.com/docs/getting-started/set-up-authentication-and-authorization/
 * Spezifikation (GET /pins): github.com/pinterest/api-description
 */
const AUTHORIZE_URL = "https://www.pinterest.com/oauth/";
const API = "https://api.pinterest.com/v5";
const SCOPES = "boards:read,pins:read";
const TOKEN_KEY = "pinterest_tokens";

type Tokens = { access: string; refresh: string; expiresAt: number };

export const apiConfigured = () => Boolean(env.pinterestClientId && env.pinterestClientSecret);
export const redirectUri = () => `${env.siteUrl}/api/pinterest/oauth/callback`;

export function authorizeUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: env.pinterestClientId,
    redirect_uri: redirectUri(),
    response_type: "code",
    scope: SCOPES,
    state,
  });
  return `${AUTHORIZE_URL}?${params}`;
}

async function tokenRequest(body: Record<string, string>, previousRefresh = ""): Promise<Tokens> {
  const basic = Buffer.from(`${env.pinterestClientId}:${env.pinterestClientSecret}`).toString("base64");
  const res = await fetch(`${API}/oauth/token`, {
    method: "POST",
    headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Pinterest-Anmeldung fehlgeschlagen (Fehler ${res.status}).`);
  const json = (await res.json()) as { access_token: string; refresh_token?: string; expires_in: number };
  const tokens = {
    access: json.access_token,
    refresh: json.refresh_token || previousRefresh,
    expiresAt: Date.now() + json.expires_in * 1000,
  };
  await setRaw(TOKEN_KEY, encrypt(JSON.stringify(tokens)));
  return tokens;
}

export async function exchangeCode(code: string): Promise<void> {
  await tokenRequest({ grant_type: "authorization_code", code, redirect_uri: redirectUri() });
}

async function loadTokens(): Promise<Tokens | null> {
  const stored = await getRaw(TOKEN_KEY);
  if (!stored) return null;
  try {
    return JSON.parse(decrypt(stored)) as Tokens;
  } catch {
    return null; // z. B. nach Änderung von APP_SECRET: einfach neu verbinden
  }
}

export async function isConnected(): Promise<boolean> {
  return apiConfigured() && Boolean(await loadTokens());
}

export async function disconnect(): Promise<void> {
  await setRaw(TOKEN_KEY, "");
}

async function accessToken(): Promise<string> {
  let tokens = await loadTokens();
  if (!tokens) throw new Error("Pinterest ist nicht verbunden.");
  // Früh erneuern: Damit bleibt auch der Refresh-Token dauerhaft gültig.
  if (tokens.expiresAt - Date.now() < 7 * 86_400_000) {
    tokens = await tokenRequest({ grant_type: "refresh_token", refresh_token: tokens.refresh }, tokens.refresh);
  }
  return tokens.access;
}

export type ApiPin = {
  id: string;
  title?: string | null;
  description?: string | null;
  alt_text?: string | null;
  link?: string | null;
  created_at?: string;
  is_owner?: boolean;
  media?: { images?: Record<string, { url: string; width: number | null }> };
};

export function mapApiPin(pin: ApiPin): IncomingPin {
  const images = Object.values(pin.media?.images ?? {})
    .sort((a, b) => (b.width ?? 0) - (a.width ?? 0))
    .map((i) => i.url);
  return {
    pinId: pin.id,
    title: pin.title?.trim() ?? "",
    description: (pin.description || pin.alt_text || "").trim(),
    imageCandidates: images,
    pinUrl: `https://de.pinterest.com/pin/${pin.id}/`,
    targetLink: pin.link ?? "",
    pinnedAt: pin.created_at ? new Date(pin.created_at) : null,
  };
}

/** Lädt Seite für Seite, bis eine Seite nur noch bekannte Pins enthält (höchstens 4 Seiten). */
export async function fetchApiPins(allKnown: (ids: string[]) => Promise<boolean>): Promise<IncomingPin[]> {
  const token = await accessToken();
  const result: IncomingPin[] = [];
  let bookmark = "";
  for (let page = 0; page < 4; page++) {
    const params = new URLSearchParams({ page_size: "50" });
    if (bookmark) params.set("bookmark", bookmark);
    const res = await fetch(`${API}/pins?${params}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) throw new Error(`Pinterest-API antwortet mit Fehler ${res.status}.`);
    const json = (await res.json()) as { items: ApiPin[]; bookmark?: string | null };
    const own = json.items.filter((p) => p.is_owner !== false).map(mapApiPin);
    result.push(...own);
    if (!json.bookmark || (own.length > 0 && (await allKnown(own.map((p) => p.pinId))))) break;
    bookmark = json.bookmark;
  }
  return result;
}
