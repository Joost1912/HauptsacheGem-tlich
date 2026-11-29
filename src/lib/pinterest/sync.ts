import "server-only";
import { query, queryOne, transaction } from "@/lib/db";
import { saveImage } from "@/lib/storage";
import { getRaw, getSettings, setRaw } from "@/lib/settings";
import { uniqueSlug } from "@/lib/posts";
import { plainToHtml, truncate } from "@/lib/text";
import { fetchApiPins, isConnected } from "./api";
import { parseFeed, type IncomingPin } from "./feed";

export type PinSource = "api" | "rss" | "webhook";

export type SyncState = { at: string; ok: boolean; imported: number; source: PinSource; message: string };

const IMAGE_HOST = "i.pinimg.com";
const MAX_IMAGE_BYTES = 15_000_000;
const BATCH = 40;

/** Lädt das Pin-Bild in den eigenen Speicher. Nur Pinterests Bildserver ist erlaubt. */
export async function downloadPinImage(candidates: string[]): Promise<{ stored: string; source: string }> {
  for (const candidate of candidates) {
    try {
      const url = new URL(candidate);
      if (url.protocol !== "https:" || url.hostname !== IMAGE_HOST) continue;
      const res = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(10_000), cache: "no-store" });
      if (!res.ok || !res.headers.get("content-type")?.startsWith("image/")) continue;
      const data = Buffer.from(await res.arrayBuffer());
      if (data.length > MAX_IMAGE_BYTES) continue;
      return { stored: await saveImage(data), source: candidate };
    } catch (error) {
      console.warn("[Pinterest] Bild nicht ladbar:", candidate, (error as Error).message);
    }
  }
  // die kleinste Variante merken – sie existiert am ehesten
  return { stored: "", source: candidates.at(-1) ?? "" };
}

async function knownPinIds(ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set();
  const rows = await query<{ pin_id: string }>(
    `SELECT pin_id FROM pinterest_pins WHERE pin_id IN (${ids.map((_, i) => `$${i + 1}`).join(",")})`,
    ids,
  );
  return new Set(rows.map((r) => r.pin_id));
}

/** Ohne Pin-Titel: der erste Satz (oder die Zeile bis zum ersten Emoji) der Beschreibung. */
function draftTitle(pin: IncomingPin): string {
  const firstSentence = pin.description
    .split(/[\n.!?]|\p{Extended_Pictographic}/u)
    .map((part) => part.trim())
    .find((part) => part.length > 2);
  return truncate(pin.title || firstSentence || `Pin vom ${new Date().toLocaleDateString("de-DE")}`, 90);
}

/** Reine Kennzeichnungszeilen entfallen im Entwurf – die Website kennzeichnet Affiliate-Links selbst. */
function draftText(description: string): string {
  return description.replace(/^\s*[#*]?\s*(affiliate[- ]?link|anzeige|werbung)\s*\*?\s*$/gim, "").trim();
}

/** Legt Pin und Entwurf an. Gibt false zurück, wenn der Pin schon bekannt ist. */
export async function importPin(pin: IncomingPin, source: PinSource): Promise<boolean> {
  if ((await knownPinIds([pin.pinId])).size) return false;
  const image = await downloadPinImage(pin.imageCandidates);
  const title = draftTitle(pin);

  return transaction(async (q) => {
    // Die eindeutige pin_id verhindert doppelte Importe auch bei parallelen Läufen.
    const [row] = await q<{ id: number }>(
      `INSERT INTO pinterest_pins
         (pin_id, title, description, image_url, source_image_url, pin_url, target_link, source, pinned_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       ON CONFLICT (pin_id) DO NOTHING RETURNING id`,
      [
        pin.pinId, pin.title, pin.description, image.stored, image.source, pin.pinUrl,
        pin.targetLink, source, pin.pinnedAt?.toISOString() ?? null,
      ],
    );
    if (!row) return false;
    // Immer als Entwurf ("new") – veröffentlicht wird nur per Hand.
    await q(
      `INSERT INTO posts (pin_ref, title, slug, content_html, cover_url, status)
       VALUES ($1,$2,$3,$4,$5,'new')`,
      [row.id, title, await uniqueSlug(q, title), plainToHtml(draftText(pin.description)), image.stored],
    );
    return true;
  });
}

/** Holt Bilder nach, die beim Import nicht geladen werden konnten. */
async function repairMissingImages(): Promise<void> {
  const rows = await query<{ id: number; source_image_url: string }>(
    "SELECT id, source_image_url FROM pinterest_pins WHERE image_url = '' AND source_image_url <> '' LIMIT 5",
  );
  for (const row of rows) {
    const image = await downloadPinImage([row.source_image_url]);
    if (!image.stored) continue;
    await query("UPDATE pinterest_pins SET image_url = $1 WHERE id = $2", [image.stored, row.id]);
    await query("UPDATE posts SET cover_url = $1 WHERE pin_ref = $2 AND cover_url = ''", [image.stored, row.id]);
  }
}

export async function fetchRssPins(username: string): Promise<IncomingPin[]> {
  if (!/^[A-Za-z0-9_]{3,60}$/.test(username)) throw new Error("Der Pinterest-Benutzername ist ungültig.");
  const res = await fetch(`https://www.pinterest.com/${username}/feed.rss`, {
    headers: { Accept: "application/rss+xml, application/xml" },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Pinterest ist nicht erreichbar (Fehler ${res.status}).`);
  return parseFeed(await res.text());
}

async function runSync(): Promise<SyncState> {
  let source: PinSource = "rss";
  let pins: IncomingPin[] | null = null;
  let note = "";
  try {
    if (await isConnected()) {
      try {
        pins = await fetchApiPins(async (ids) => (await knownPinIds(ids)).size === ids.length);
        source = "api";
      } catch (error) {
        note = `${(error as Error).message} Ersatzweise wurde der öffentliche Feed genutzt. `;
      }
    }
    pins ??= await fetchRssPins((await getSettings()).pinterest_username);

    const known = await knownPinIds(pins.map((p) => p.pinId));
    // Beide Quellen liefern die neuesten zuerst. Älteste zuerst anlegen,
    // damit der neueste Pin in der Entwurfsliste oben steht.
    const fresh = pins.filter((p) => !known.has(p.pinId)).reverse();
    let imported = 0;
    // begrenzt, damit der Lauf auch auf Serverless-Hosting fertig wird; der Rest folgt beim nächsten Mal
    for (const pin of fresh.slice(-BATCH)) {
      if (await importPin(pin, source)) imported++;
    }
    await repairMissingImages();
    const rest = Math.max(0, fresh.length - BATCH);
    return {
      at: new Date().toISOString(),
      ok: true,
      imported,
      source,
      message:
        note +
        (imported === 0
          ? "Keine neuen Pins gefunden."
          : imported === 1
            ? "1 neuer Pin wurde als Entwurf angelegt."
            : `${imported} neue Pins wurden als Entwürfe angelegt.`) +
        (rest ? ` ${rest} weitere folgen beim nächsten Abruf.` : ""),
    };
  } catch (error) {
    console.error("[Pinterest] Abruf fehlgeschlagen:", error);
    return { at: new Date().toISOString(), ok: false, imported: 0, source, message: note + (error as Error).message };
  }
}

const globalForSync = globalThis as unknown as { __sync?: Promise<SyncState> };

/** Ein Fehler hier betrifft nur den Import – die Website läuft unabhängig davon weiter. */
export function syncPinterest(): Promise<SyncState> {
  globalForSync.__sync ??= runSync()
    .then(async (state) => {
      await setRaw("pinterest_last_sync", JSON.stringify(state));
      return state;
    })
    .finally(() => {
      globalForSync.__sync = undefined;
    });
  return globalForSync.__sync;
}

export async function lastSync(): Promise<SyncState | null> {
  const raw = await getRaw("pinterest_last_sync");
  return raw ? (JSON.parse(raw) as SyncState) : null;
}

export async function pinCount(): Promise<number> {
  return (await queryOne<{ n: number }>("SELECT count(*)::int AS n FROM pinterest_pins"))?.n ?? 0;
}
