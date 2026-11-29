import { describe, expect, it, vi } from "vitest";

process.env.DATA_DIR = "memory";
process.env.PINTEREST_WEBHOOK_SECRET = "test-webhook-secret";

const { POST } = await import("@/app/api/pinterest/webhook/route");
const newsletter = await import("@/lib/newsletter");
const { query } = await import("@/lib/db");
const { listAdmin, listPublished } = await import("@/lib/posts");

const send = (body: unknown, secret = "test-webhook-secret") =>
  POST(new Request("http://localhost/api/pinterest/webhook", {
    method: "POST",
    headers: { "x-webhook-secret": secret, "content-type": "application/json" },
    body: JSON.stringify(body),
  }));

describe("Webhook", () => {
  it("lehnt falschen Code und unvollständige Daten ab", async () => {
    expect((await send({ pin_id: "123456789" }, "falsch")).status).toBe(401);
    expect((await send({ title: "ohne ID" })).status).toBe(400);
    // als Zahl gesendete IDs verlieren Stellen und werden deshalb nicht angenommen
    expect((await send({ pin_id: 1142155155537692223 })).status).toBe(400);
  });

  it("legt genau einen Entwurf an, nichts Öffentliches", async () => {
    const body = { url: "https://de.pinterest.com/pin/1142155155537692223/", title: "Per Webhook", description: "Text" };
    expect((await send(body)).status).toBe(201);
    expect((await send(body)).status).toBe(200);
    expect(await listAdmin(["new"])).toHaveLength(1);
    expect(await listPublished()).toHaveLength(0);
  });
});

describe("Newsletter (Double-Opt-in)", () => {
  it("zählt erst nach Bestätigung und lässt sich abmelden", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    await newsletter.subscribe("Leserin@Example.test");
    log.mockRestore();
    const [row] = await query<{ email: string; token: string; confirmed_at: Date | null }>("SELECT * FROM subscribers");
    expect(row.email).toBe("leserin@example.test");
    expect(row.confirmed_at).toBeNull();
    expect(await newsletter.confirmSubscriber("unbekannt")).toBe(false);
    expect(await newsletter.confirmSubscriber(row.token)).toBe(true);
    expect(await newsletter.removeSubscriber(row.token)).toBe(true);
    expect(await query("SELECT 1 FROM subscribers")).toHaveLength(0);
  });
});
