import { revalidatePath } from "next/cache";
import { safeEqual } from "@/lib/crypto";
import { env } from "@/lib/env";
import { syncPinterest } from "@/lib/pinterest/sync";

export const maxDuration = 60;

/** Wird vom Zeitplan aufgerufen: Authorization: Bearer CRON_SECRET */
export async function GET(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  if (!env.cronSecret || !safeEqual(header, `Bearer ${env.cronSecret}`)) {
    return Response.json({ error: "Nicht erlaubt" }, { status: 401 });
  }
  const result = await syncPinterest();
  revalidatePath("/admin", "layout");
  return Response.json(result, { status: result.ok ? 200 : 502 });
}
