import { z } from "zod";
import { safeEqual } from "@/lib/crypto";
import { env } from "@/lib/env";
import { largerVariants, pinIdFromUrl } from "@/lib/pinterest/feed";
import { importPin } from "@/lib/pinterest/sync";

export const maxDuration = 60;

const text = z.string().trim().max(5000).optional().default("");
const schema = z.object({
  pin_id: z.union([z.string(), z.number()]).optional(),
  url: text,
  title: text,
  description: text,
  image_url: text,
  link: text,
  created_at: text,
});

/** Für Automatisierungsdienste (Make, Zapier …). Legt ausschließlich Entwürfe an. */
export async function POST(request: Request) {
  const secret = request.headers.get("x-webhook-secret") ?? "";
  if (!env.webhookSecret || !safeEqual(secret, env.webhookSecret)) {
    return Response.json({ error: "Nicht erlaubt" }, { status: 401 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Ungültige Daten" }, { status: 400 });
  const body = parsed.data;

  // Pin-IDs sind lange Ziffernfolgen und müssen als Text gesendet werden (sonst gehen Stellen verloren).
  const given = typeof body.pin_id === "string" ? body.pin_id.trim() : "";
  const pinId = /^\d{5,25}$/.test(given) ? given : pinIdFromUrl(body.url);
  if (!pinId) return Response.json({ error: "pin_id (als Text) oder url des Pins fehlt" }, { status: 400 });

  const date = new Date(body.created_at);
  const created = await importPin(
    {
      pinId,
      title: body.title,
      description: body.description,
      imageCandidates: body.image_url ? largerVariants(body.image_url) : [],
      pinUrl: `https://de.pinterest.com/pin/${pinId}/`,
      targetLink: body.link,
      pinnedAt: Number.isNaN(date.getTime()) ? null : date,
    },
    "webhook",
  );
  return Response.json({ created }, { status: created ? 201 : 200 });
}
