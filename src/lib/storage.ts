import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { env } from "@/lib/env";

/**
 * Bilder liegen lokal in ./data/uploads oder (mit Supabase-Zugang) in Supabase Storage.
 * In der Datenbank steht immer der Pfad /media/…, ausgeliefert wird über die eigene Domain,
 * damit Besucher keine Verbindung zu Drittanbietern aufbauen.
 */
const useSupabase = () => Boolean(env.supabaseUrl && env.supabaseKey);
const KEY_PATTERN = /^[0-9]{4}-[0-9]{2}\/[a-f0-9-]{36}\.webp$/;

function supabaseHeaders(): Record<string, string> {
  return { apikey: env.supabaseKey, Authorization: `Bearer ${env.supabaseKey}` };
}

export async function saveImage(input: Buffer): Promise<string> {
  const output = await sharp(input, { limitInputPixels: 50_000_000 })
    .rotate()
    .resize({ width: 1600, height: 2400, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();
  const key = `${new Date().toISOString().slice(0, 7)}/${randomUUID()}.webp`;

  if (useSupabase()) {
    const res = await fetch(`${env.supabaseUrl}/storage/v1/object/${env.supabaseBucket}/${key}`, {
      method: "POST",
      headers: { ...supabaseHeaders(), "Content-Type": "image/webp" },
      body: new Uint8Array(output),
    });
    if (!res.ok) throw new Error(`Bild konnte nicht gespeichert werden (Supabase ${res.status}).`);
  } else {
    if (process.env.VERCEL) throw new Error("SUPABASE_URL und SUPABASE_SERVICE_ROLE_KEY fehlen.");
    const file = path.join(env.dataDir, "uploads", key);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, output);
  }
  return `/media/${key}`;
}

export async function readImage(key: string): Promise<Uint8Array | null> {
  if (!KEY_PATTERN.test(key)) return null;
  if (useSupabase()) {
    const res = await fetch(`${env.supabaseUrl}/storage/v1/object/${env.supabaseBucket}/${key}`, {
      headers: supabaseHeaders(),
      cache: "no-store",
    });
    return res.ok ? new Uint8Array(await res.arrayBuffer()) : null;
  }
  try {
    return await fs.readFile(path.join(env.dataDir, "uploads", key));
  } catch {
    return null;
  }
}
