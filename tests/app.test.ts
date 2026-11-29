import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hg-test-"));
process.env.DATA_DIR = dir;

const { parseFeed, pinIdFromUrl } = await import("@/lib/pinterest/feed");
const { importPin, syncPinterest, downloadPinImage } = await import("@/lib/pinterest/sync");
const { mapApiPin } = await import("@/lib/pinterest/api");
const posts = await import("@/lib/posts");
const { query } = await import("@/lib/db");
const { sanitizeContent } = await import("@/lib/html");
const { slugify, isHttpUrl } = await import("@/lib/text");
const { encrypt, decrypt, hashPassword, verifyPassword } = await import("@/lib/crypto");
const { postSchema } = await import("@/lib/validation");
import type { PostInput } from "@/lib/validation";

const FEED = `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0"><channel><title>Test</title>
<item>
  <title>Gemütliche Deko-Ideen</title>
  <link>https://www.pinterest.com/pin/123456789012345678/</link>
  <description>&lt;a href="https://www.pinterest.com/pin/123456789012345678/"&gt;&lt;img src="https://i.pinimg.com/236x/aa/bb/cc/aabbcc.jpg"&gt;&lt;/a&gt;Kerzen &amp;amp; Kissen f&#252;r den Abend</description>
  <pubDate>Sat, 21 Nov 2026 10:00:00 GMT</pubDate>
  <guid>https://www.pinterest.com/pin/123456789012345678/</guid>
</item>
<item>
  <title></title>
  <link>https://www.pinterest.com/pin/223456789012345678/</link>
  <description>&lt;img src="https://i.pinimg.com/236x/dd/ee/ff/ddeeff.jpg"&gt;Plätzchen backen mit Kindern. So geht es.</description>
  <guid>https://www.pinterest.com/pin/223456789012345678/</guid>
</item>
</channel></rss>`;

let jpeg: Buffer;
beforeAll(async () => {
  jpeg = await sharp({ create: { width: 20, height: 30, channels: 3, background: "#c98f84" } }).jpeg().toBuffer();
  vi.stubGlobal("fetch", async (input: string | URL) => {
    const url = String(input);
    if (url.endsWith("/feed.rss")) return new Response(FEED);
    if (url.startsWith("https://i.pinimg.com/originals/")) return new Response("nope", { status: 403 });
    if (url.startsWith("https://i.pinimg.com/")) {
      return new Response(new Uint8Array(jpeg), { headers: { "content-type": "image/jpeg" } });
    }
    throw new Error(`Unerwarteter Aufruf: ${url}`);
  });
});
afterAll(() => {
  vi.unstubAllGlobals();
});

const input = (changes: Partial<PostInput> = {}): PostInput => ({
  title: "Gemütliche Deko-Ideen", slug: "", slugEdited: false, excerpt: "", contentHtml: "<p>Hallo</p>",
  coverUrl: "/media/2026-11/00000000-0000-0000-0000-000000000000.webp", tags: "Advent, Deko, Advent",
  categoryId: 1, status: "draft", featured: false, seasonal: false, seoTitle: "", seoDescription: "",
  links: [], images: [], ...changes,
});

const product = (name: string) => ({
  name, description: "", image_url: "", url: `https://beispiel.de/${name}`, button_label: "Zum Produkt", price: "",
});

describe("Hilfsfunktionen", () => {
  it("bildet deutsche Adressen", () => {
    expect(slugify("Gemütliche Deko-Ideen")).toBe("gemuetliche-deko-ideen");
    expect(slugify("Küche & Backen: süß!")).toBe("kueche-und-backen-suess");
    expect(slugify("???")).toBe("beitrag");
  });

  it("lässt nur sichere Links zu", () => {
    expect(isHttpUrl("https://amzn.to/abc")).toBe(true);
    expect(isHttpUrl("javascript:alert(1)")).toBe(false);
    expect(postSchema.safeParse(input({ links: [{ ...product("a"), url: "javascript:alert(1)" }] })).success).toBe(false);
    expect(postSchema.safeParse(input({ coverUrl: "https://fremd.de/x.jpg" })).success).toBe(false);
  });

  it("entfernt Skripte aus Texten und kennzeichnet externe Links", () => {
    const html = sanitizeContent(
      '<h2>Ok</h2><script>alert(1)</script><p onclick="x()">Text <a href="javascript:x()">a</a> <a href="https://shop.de">b</a></p><img src=x>',
    );
    expect(html).not.toMatch(/script|onclick|javascript|<img/);
    expect(html).toContain('rel="sponsored nofollow noopener"');
  });

  it("verschlüsselt und prüft Passwörter", async () => {
    expect(decrypt(encrypt("geheim"))).toBe("geheim");
    const hash = await hashPassword("ein-langes-testwort");
    expect(await verifyPassword("ein-langes-testwort", hash)).toBe(true);
    expect(await verifyPassword("falsch", hash)).toBe(false);
  });
});

describe("Pinterest", () => {
  it("liest den Feed", () => {
    const [first, second] = parseFeed(FEED);
    expect(first.pinId).toBe("123456789012345678");
    expect(first.title).toBe("Gemütliche Deko-Ideen");
    expect(first.description).toBe("Kerzen & Kissen für den Abend");
    expect(first.imageCandidates[0]).toBe("https://i.pinimg.com/originals/aa/bb/cc/aabbcc.jpg");
    expect(second.title).toBe("");
    expect(() => parseFeed("<html></html>")).toThrow();
    expect(pinIdFromUrl("https://de.pinterest.com/pin/titel--987654321/")).toBe("987654321");
  });

  it("erkennt, wenn der Feed-Titel nur die Beschreibung wiederholt", () => {
    const text = "Ein bisschen Glitzer für die Feiertage ✨ Dieses Kleid setzt den Babybauch schön in Szene.";
    const xml = `<rss><channel><item><title>${text}</title><link>https://www.pinterest.com/pin/323456789012345678/</link><description>${text}</description></item></channel></rss>`;
    expect(parseFeed(xml)[0].title).toBe("");
  });

  it("übersetzt API-Pins und wählt das größte Bild", () => {
    const pin = mapApiPin({
      id: "5", title: null, description: "Text",
      media: { images: { "150x150": { url: "klein", width: 150 }, "1200x": { url: "gross", width: 1200 } } },
    });
    expect(pin.imageCandidates).toEqual(["gross", "klein"]);
  });

  it("lädt Bilder nur von Pinterests Bildserver", async () => {
    expect((await downloadPinImage(["https://boese.example/x.jpg", "http://127.0.0.1/x"])).stored).toBe("");
  });

  it("importiert neue Pins als Entwurf und nie doppelt", async () => {
    const first = await syncPinterest();
    expect(first).toMatchObject({ ok: true, imported: 2, source: "rss" });
    expect((await syncPinterest()).imported).toBe(0);
    expect(await importPin(parseFeed(FEED)[0], "webhook")).toBe(false);

    const drafts = await posts.listAdmin(["new"]);
    expect(drafts).toHaveLength(2);
    // neuester Pin oben, Bild liegt im eigenen Speicher
    expect(drafts[0].title).toBe("Gemütliche Deko-Ideen");
    expect(drafts[0].cover_url).toMatch(/^\/media\//);
    expect(drafts[1].title).toBe("Plätzchen backen mit Kindern");
    // nichts davon ist öffentlich
    expect(await posts.listPublished()).toHaveLength(0);
    expect(await posts.getPublishedBySlug(drafts[0].slug)).toBeNull();
  });

  it("lässt die Website bei Pinterest-Ausfall weiterlaufen", async () => {
    const original = globalThis.fetch;
    vi.stubGlobal("fetch", async () => new Response("", { status: 503 }));
    const result = await syncPinterest();
    vi.stubGlobal("fetch", original);
    expect(result.ok).toBe(false);
    expect(await posts.listAdmin(["new"])).toHaveLength(2);
  });

  it("importiert gelöschte Entwürfe nicht erneut", async () => {
    const drafts = await posts.listAdmin(["new"]);
    await posts.deletePost(drafts[1].id);
    expect((await syncPinterest()).imported).toBe(0);
  });
});

describe("Beiträge", () => {
  it("verlangt vor dem Veröffentlichen die nötigen Angaben", async () => {
    const id = await posts.createEmptyPost();
    const result = await posts.savePost(id, input({ categoryId: null, links: [{ ...product("a"), url: "" }] }), "publish");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors).toHaveLength(2);
    expect(await posts.listPublished()).toHaveLength(0);
  });

  it("speichert Produkte in Reihenfolge, veröffentlicht und hält die Adresse stabil", async () => {
    const id = await posts.createEmptyPost();
    const links = [product("eins"), product("zwei"), product("drei")];
    const images = [{ url: input().coverUrl, alt: "Kissen" }];

    const draft = await posts.savePost(id, input({ links, images }), "save");
    expect(draft).toMatchObject({ ok: true, status: "draft", slug: "gemuetliche-deko-ideen-2" });

    const published = await posts.savePost(id, input({ links, images }), "publish");
    expect(published).toMatchObject({ ok: true, status: "published" });
    const slug = published.ok ? published.slug : "";

    const post = await posts.getPublishedBySlug(slug);
    expect(post?.links.map((l) => l.name)).toEqual(["eins", "zwei", "drei"]);
    expect(post?.images).toHaveLength(1);
    expect(post?.tags).toBe("Advent,Deko");
    expect(post?.excerpt).toBe("Hallo");
    expect(post?.published_at).toBeTruthy();

    // Bearbeiten: bleibt online, neue Reihenfolge, gleiche Adresse trotz neuem Titel
    await posts.savePost(id, input({ title: "Neuer Titel", links: [links[2], links[0]] }), "save");
    const edited = await posts.getPublishedBySlug(slug);
    expect(edited?.title).toBe("Neuer Titel");
    expect(edited?.links.map((l) => l.name)).toEqual(["drei", "eins"]);
    const [{ n }] = await query<{ n: number }>("SELECT count(*)::int AS n FROM affiliate_links WHERE post_id = $1", [id]);
    expect(n).toBe(2);

    expect(await posts.listPublished({ categorySlug: "wohnen-dekoration" })).toHaveLength(1);
    expect(await posts.listPublished({ tag: "deko" })).toHaveLength(1);
    expect(await posts.listPublished({ search: "100%" })).toHaveLength(0);

    await posts.savePost(id, input(), "unpublish");
    expect(await posts.getPublishedBySlug(slug)).toBeNull();
  });
});
