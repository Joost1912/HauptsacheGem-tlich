"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createAdmin, endSession, hasAdmin, login, MIN_PASSWORD, requireAdmin, startSession } from "@/lib/auth";
import { saveProduct } from "@/lib/catalog";
import { hashPassword, safeEqual, verifyPassword } from "@/lib/crypto";
import { query, queryOne } from "@/lib/db";
import { env } from "@/lib/env";
import { disconnect } from "@/lib/pinterest/api";
import { syncPinterest } from "@/lib/pinterest/sync";
import { createEmptyPost, deletePost, savePost, setPostStatus, type SaveIntent, type SaveResult } from "@/lib/posts";
import { CODE_KEYS, SETTING_DEFAULTS, setRaw, type SettingKey } from "@/lib/settings";
import { limitReached, recordAttempt } from "@/lib/ratelimit";
import { saveImage } from "@/lib/storage";
import { slugify } from "@/lib/text";
import { emailSchema, imagePath, postSchema, productSchema, zodMessages } from "@/lib/validation";

// Jede Aktion prüft selbst die Anmeldung – Server Actions sind von außen aufrufbare Endpunkte.

export type FormState = { ok: boolean; message: string } | null;

const id = z.coerce.number().int().positive();
const str = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

/* ---------- Anmeldung ---------- */

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  const result = await login(str(form, "email"), String(form.get("password") ?? ""));
  if (result.error) return { ok: false, message: result.error };
  redirect("/admin");
}

export async function setupAction(_: FormState, form: FormData): Promise<FormState> {
  if (await hasAdmin()) return { ok: false, message: "Es gibt bereits ein Admin-Konto." };
  // Live-Betrieb: ohne den Einmal-Code aus den Server-Einstellungen geht nichts.
  if (env.setupToken) {
    if (await limitReached("setup", 10, 60)) return { ok: false, message: "Zu viele Versuche. Bitte warte eine Stunde." };
    if (!safeEqual(str(form, "token"), env.setupToken)) {
      await recordAttempt("setup");
      return { ok: false, message: "Der Einrichtungs-Code stimmt nicht." };
    }
  } else if (env.isProd && !/^https?:\/\/localhost(:\d+)?$/.test(env.siteUrl)) {
    return { ok: false, message: "Bitte zuerst die Umgebungsvariable SETUP_TOKEN beim Hoster setzen." };
  }
  const email = emailSchema.safeParse(str(form, "email"));
  if (!email.success) return { ok: false, message: "Bitte gib eine gültige E-Mail-Adresse ein." };
  const password = String(form.get("password") ?? "");
  if (password.length < MIN_PASSWORD) return { ok: false, message: `Das Passwort braucht mindestens ${MIN_PASSWORD} Zeichen.` };
  if (password !== String(form.get("password2") ?? "")) return { ok: false, message: "Die Passwörter sind nicht gleich." };
  await startSession(await createAdmin(email.data, password));
  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  await endSession();
  redirect("/admin/login");
}

export async function changePasswordAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const next = String(form.get("password") ?? "");
  if (next.length < MIN_PASSWORD) return { ok: false, message: `Das neue Passwort braucht mindestens ${MIN_PASSWORD} Zeichen.` };
  if (next !== String(form.get("password2") ?? "")) return { ok: false, message: "Die neuen Passwörter sind nicht gleich." };
  const row = await queryOne<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = $1", [user.id]);
  if (!row || !(await verifyPassword(String(form.get("current") ?? ""), row.password_hash)))
    return { ok: false, message: "Das bisherige Passwort stimmt nicht." };
  await query("UPDATE users SET password_hash = $1 WHERE id = $2", [await hashPassword(next), user.id]);
  // alle anderen Anmeldungen beenden
  await query("DELETE FROM sessions WHERE user_id = $1", [user.id]);
  await startSession(user.id);
  return { ok: true, message: "Passwort geändert." };
}

/* ---------- Bilder ---------- */

export async function uploadImageAction(form: FormData): Promise<{ url?: string; error?: string }> {
  await requireAdmin();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Keine Datei ausgewählt." };
  if (file.size > 4.5 * 1024 * 1024) return { error: "Das Bild ist zu groß." };
  if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type))
    return { error: "Bitte ein JPG-, PNG- oder WebP-Bild wählen." };
  try {
    return { url: await saveImage(Buffer.from(await file.arrayBuffer())) };
  } catch (error) {
    console.error("[Upload]", error);
    return { error: "Das Bild konnte nicht verarbeitet werden." };
  }
}

/* ---------- Beiträge ---------- */

export async function createPostAction(): Promise<void> {
  await requireAdmin();
  redirect(`/admin/beitraege/${await createEmptyPost()}`);
}

export async function savePostAction(postId: number, input: unknown, intent: SaveIntent): Promise<SaveResult> {
  await requireAdmin();
  const parsedId = id.safeParse(postId);
  const parsed = postSchema.safeParse(input);
  if (!parsedId.success) return { ok: false, errors: ["Unbekannter Beitrag."] };
  if (!parsed.success) return { ok: false, errors: zodMessages(parsed.error) };
  if (!["save", "publish", "unpublish"].includes(intent)) return { ok: false, errors: ["Unbekannte Aktion."] };

  // komplett leere Produktfelder einfach weglassen
  const data = {
    ...parsed.data,
    links: parsed.data.links.filter((l) => l.name || l.url || l.description || l.image_url || l.price),
  };
  try {
    const result = await savePost(parsedId.data, data, intent);
    revalidatePath("/", "layout");
    return result;
  } catch (error) {
    console.error("[Speichern]", error);
    return { ok: false, errors: ["Speichern fehlgeschlagen. Bitte versuche es noch einmal."] };
  }
}

export async function archivePostAction(form: FormData): Promise<void> {
  await requireAdmin();
  await setPostStatus(id.parse(form.get("id")), "archived");
  revalidatePath("/", "layout");
}

export async function restorePostAction(form: FormData): Promise<void> {
  await requireAdmin();
  await setPostStatus(id.parse(form.get("id")), "draft");
  revalidatePath("/", "layout");
}

export async function deletePostAction(form: FormData): Promise<void> {
  await requireAdmin();
  await deletePost(id.parse(form.get("id")));
  revalidatePath("/", "layout");
  redirect(str(form, "zurueck") === "entwuerfe" ? "/admin/entwuerfe" : "/admin/beitraege");
}

/* ---------- Produkte ---------- */

export async function saveProductAction(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = productSchema.safeParse({
    name: str(form, "name"),
    description: str(form, "description"),
    image_url: str(form, "image_url"),
    url: str(form, "url"),
    button_label: str(form, "button_label"),
    price: str(form, "price"),
    category_id: Number(form.get("category_id")) || null,
    visible: form.get("visible") === "on",
    popular: form.get("popular") === "on",
  });
  if (!parsed.success) return { ok: false, message: zodMessages(parsed.error).join(" · ") };
  await saveProduct(Number(form.get("id")) || null, parsed.data);
  revalidatePath("/", "layout");
  redirect("/admin/produkte?gespeichert=1");
}

export async function deleteProductAction(form: FormData): Promise<void> {
  await requireAdmin();
  await query("DELETE FROM products WHERE id = $1", [id.parse(form.get("id"))]);
  revalidatePath("/", "layout");
  redirect("/admin/produkte");
}

/* ---------- Kategorien ---------- */

export async function saveCategoryAction(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = z
    .object({
      name: z.string().min(2, "Bitte gib einen Namen ein").max(60),
      description: z.string().max(300),
      image_url: imagePath,
      position: z.coerce.number().int().min(0).max(999),
    })
    .safeParse({
      name: str(form, "name"),
      description: str(form, "description"),
      image_url: str(form, "image_url"),
      position: form.get("position") || 0,
    });
  if (!parsed.success) return { ok: false, message: zodMessages(parsed.error).join(" · ") };
  const { name, description, image_url, position } = parsed.data;
  const categoryId = Number(form.get("id")) || 0;
  if (categoryId) {
    // Die Adresse (slug) bleibt gleich, damit Links weiter funktionieren.
    await query("UPDATE categories SET name=$1, description=$2, image_url=$3, position=$4 WHERE id=$5", [
      name, description, image_url, position, categoryId,
    ]);
  } else {
    const rows = await query(
      `INSERT INTO categories (slug, name, description, image_url, position) VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (slug) DO NOTHING RETURNING id`,
      [slugify(name), name, description, image_url, position],
    );
    if (!rows.length) return { ok: false, message: "Diese Kategorie gibt es bereits." };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Gespeichert." };
}

export async function deleteCategoryAction(form: FormData): Promise<void> {
  await requireAdmin();
  // nur leere Kategorien löschen
  await query(
    `DELETE FROM categories WHERE id = $1
       AND NOT EXISTS (SELECT 1 FROM posts WHERE category_id = $1)
       AND NOT EXISTS (SELECT 1 FROM products WHERE category_id = $1)`,
    [id.parse(form.get("id"))],
  );
  revalidatePath("/", "layout");
}

/* ---------- Pinterest ---------- */

export async function syncNowAction(_: FormState, _form: FormData): Promise<FormState> {
  await requireAdmin();
  const result = await syncPinterest();
  revalidatePath("/admin", "layout");
  return { ok: result.ok, message: result.message };
}

export async function disconnectPinterestAction(): Promise<void> {
  await requireAdmin();
  await disconnect();
  revalidatePath("/admin/pinterest");
}

export async function savePinterestProfileAction(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const username = str(form, "pinterest_username");
  if (!/^[A-Za-z0-9_]{3,60}$/.test(username))
    return { ok: false, message: "Der Benutzername darf nur Buchstaben, Zahlen und _ enthalten." };
  await setRaw("pinterest_username", username);
  await setRaw("pinterest_profile", `https://de.pinterest.com/${username}/`);
  revalidatePath("/", "layout");
  return { ok: true, message: "Gespeichert." };
}

/* ---------- Einstellungen ---------- */

export async function saveSettingsAction(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  for (const key of Object.keys(SETTING_DEFAULTS) as SettingKey[]) {
    if (key === "pinterest_username" || key === "pinterest_profile" || CODE_KEYS.has(key)) continue;
    if (!form.has(key)) continue;
    const value = str(form, key).slice(0, 2000);
    if (key.endsWith("_image") && !imagePath.safeParse(value).success) continue;
    await setRaw(key, value);
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Einstellungen gespeichert." };
}
