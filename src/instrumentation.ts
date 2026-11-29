/**
 * Läuft die Website auf einem eigenen Server (oder lokal mit "npm start"), sucht sie
 * selbst alle 30 Minuten nach neuen Pins. Auf Vercel übernimmt das der Cron-Aufruf.
 */
export async function register() {
  // Der Import muss innerhalb der Bedingung stehen, sonst landet er auch im Edge-Bundle.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    if (process.env.VERCEL || process.env.NODE_ENV !== "production" || process.env.PINTEREST_AUTOSYNC === "off") return;
    const { syncPinterest } = await import("@/lib/pinterest/sync");
    const run = () => void syncPinterest().catch((error) => console.error("[Pinterest]", error));
    setTimeout(run, 15_000).unref();
    setInterval(run, 30 * 60_000).unref();
  }
}
