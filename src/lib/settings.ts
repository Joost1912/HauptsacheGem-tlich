import "server-only";
import { cache } from "react";
import { IMPRESSUM } from "@/content/impressum";
import { query } from "@/lib/db";

export const SETTING_DEFAULTS = {
  tagline: "Ideen für Zuhause & Familie",
  hero_title: "Mach es dir gemütlich.",
  hero_text:
    "Schön, dass du da bist! Hier findest du liebevoll ausgesuchte Ideen fürs Zuhause, für die Familie und für all die kleinen Momente dazwischen.",
  hero_image: "",
  about_title: "Hallo und willkommen",
  about_text:
    "Auf Pinterest sammle ich, was das Zuhause wärmer und den Alltag leichter macht. Hier im Magazin erzähle ich mehr dazu – mit Ideen zum Nachmachen und meinen Lieblingsprodukten.",
  about_image: "",
  pinterest_profile: "https://de.pinterest.com/baepue1476/",
  pinterest_username: "baepue1476",
  // Rechtliches steht im Code: src/content/impressum.ts
  ...IMPRESSUM,
};

/** Diese Angaben kommen immer aus src/content/impressum.ts, nie aus der Datenbank. */
export const CODE_KEYS = new Set<string>(Object.keys(IMPRESSUM));

export type SettingKey = keyof typeof SETTING_DEFAULTS;
export type Settings = Record<SettingKey, string>;

export const getSettings = cache(async (): Promise<Settings> => {
  const rows = await query<{ key: string; value: string }>("SELECT key, value FROM settings");
  const result: Settings = { ...SETTING_DEFAULTS };
  for (const row of rows) {
    if (row.key in result && !CODE_KEYS.has(row.key)) result[row.key as SettingKey] = row.value;
  }
  return result;
});

export async function getRaw(key: string): Promise<string> {
  const rows = await query<{ value: string }>("SELECT value FROM settings WHERE key = $1", [key]);
  return rows[0]?.value ?? "";
}

export async function setRaw(key: string, value: string): Promise<void> {
  await query(
    "INSERT INTO settings (key, value) VALUES ($1,$2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value",
    [key, value],
  );
}
