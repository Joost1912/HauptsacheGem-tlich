import "server-only";
import { query, queryOne, transaction, type Query } from "@/lib/db";
import { slugify, truncate } from "@/lib/text";
import { htmlToText, sanitizeContent } from "@/lib/html";
import type { PostInput } from "@/lib/validation";
import type { GalleryImage, Pin, Post, PostSummary, ProductLink, Status } from "@/lib/types";

const SUMMARY = `
  SELECT p.id, p.title, p.slug, p.excerpt, p.cover_url, p.tags, p.status, p.published_at, p.updated_at,
         p.category_id, c.name AS category_name, c.slug AS category_slug,
         pin.pin_url, pin.image_url AS pin_image,
         (SELECT count(*)::int FROM affiliate_links a WHERE a.post_id = p.id) AS link_count
  FROM posts p
  LEFT JOIN categories c ON c.id = p.category_id
  LEFT JOIN pinterest_pins pin ON pin.id = p.pin_ref`;

export type ListOptions = {
  categorySlug?: string;
  search?: string;
  tag?: string;
  sort?: "neu" | "alt" | "az";
  featured?: boolean;
  seasonal?: boolean;
  fromPinterest?: boolean;
  withProducts?: boolean;
  excludeId?: number;
  limit?: number;
  offset?: number;
};

const likeEscape = (value: string) => value.replace(/[\\%_]/g, "\\$&");

/** Alle öffentlichen Abfragen gehen hier durch: sichtbar ist nur, was veröffentlicht ist. */
function publishedWhere(o: ListOptions) {
  const where = ["p.status = 'published'"];
  const params: unknown[] = [];
  const add = (sql: (n: string) => string, value: unknown) => {
    params.push(value);
    where.push(sql(`$${params.length}`));
  };
  if (o.categorySlug) add((n) => `c.slug = ${n}`, o.categorySlug);
  if (o.search) {
    add(
      (n) => `(p.title ILIKE ${n} OR p.excerpt ILIKE ${n} OR p.content_html ILIKE ${n} OR p.tags ILIKE ${n})`,
      `%${likeEscape(o.search)}%`,
    );
  }
  if (o.tag) add((n) => `(',' || lower(p.tags) || ',') LIKE ${n}`, `%,${likeEscape(o.tag.toLowerCase())},%`);
  if (o.excludeId) add((n) => `p.id <> ${n}`, o.excludeId);
  if (o.featured) where.push("p.featured");
  if (o.seasonal) where.push("(p.seasonal OR c.slug = 'saisonale-ideen')");
  if (o.fromPinterest) where.push("p.pin_ref IS NOT NULL");
  if (o.withProducts) where.push("EXISTS (SELECT 1 FROM affiliate_links a WHERE a.post_id = p.id)");
  return { where: where.join(" AND "), params };
}

export async function listPublished(o: ListOptions = {}): Promise<PostSummary[]> {
  const { where, params } = publishedWhere(o);
  const order =
    o.sort === "alt" ? "p.published_at ASC" : o.sort === "az" ? "lower(p.title) ASC" : "p.published_at DESC";
  params.push(o.limit ?? 24, o.offset ?? 0);
  return query<PostSummary>(
    `${SUMMARY} WHERE ${where} ORDER BY ${order}, p.id DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params,
  );
}

export async function countPublished(o: ListOptions = {}): Promise<number> {
  const { where, params } = publishedWhere(o);
  const row = await queryOne<{ n: number }>(
    `SELECT count(*)::int AS n FROM posts p LEFT JOIN categories c ON c.id = p.category_id WHERE ${where}`,
    params,
  );
  return row?.n ?? 0;
}

export async function listTags(categorySlug: string): Promise<string[]> {
  const rows = await query<{ tags: string }>(
    `SELECT p.tags FROM posts p JOIN categories c ON c.id = p.category_id
     WHERE p.status = 'published' AND c.slug = $1 AND p.tags <> ''`,
    [categorySlug],
  );
  const seen = new Map<string, string>();
  for (const { tags } of rows) for (const t of tags.split(",")) seen.set(t.toLowerCase(), t);
  return [...seen.values()].sort((a, b) => a.localeCompare(b, "de")).slice(0, 20);
}

export async function listAdmin(statuses: Status[], search = "", limit = 300): Promise<PostSummary[]> {
  const params: unknown[] = [...statuses];
  let where = `p.status IN (${statuses.map((_, i) => `$${i + 1}`).join(",")})`;
  if (search) {
    params.push(`%${likeEscape(search)}%`);
    where += ` AND p.title ILIKE $${params.length}`;
  }
  params.push(limit);
  return query<PostSummary>(
    `${SUMMARY} WHERE ${where} ORDER BY p.updated_at DESC, p.id DESC LIMIT $${params.length}`,
    params,
  );
}

async function loadPost(condition: string, value: unknown): Promise<Post | null> {
  const row = await queryOne<Post & { pin_ref: number | null }>(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
            pin.pin_url, pin.image_url AS pin_image
     FROM posts p
     LEFT JOIN categories c ON c.id = p.category_id
     LEFT JOIN pinterest_pins pin ON pin.id = p.pin_ref
     WHERE ${condition}`,
    [value],
  );
  if (!row) return null;
  const links = await query<ProductLink>(
    `SELECT name, description, image_url, url, button_label, price FROM affiliate_links
     WHERE post_id = $1 ORDER BY position, id`,
    [row.id],
  );
  const images = await query<GalleryImage>(
    "SELECT url, alt FROM images WHERE post_id = $1 ORDER BY position, id",
    [row.id],
  );
  const pin = row.pin_ref
    ? await queryOne<Pin>("SELECT * FROM pinterest_pins WHERE id = $1", [row.pin_ref])
    : null;
  return { ...row, link_count: links.length, links, images, pin };
}

export const getPostById = (id: number) => loadPost("p.id = $1", id);
export const getPublishedBySlug = (slug: string) => loadPost("p.slug = $1 AND p.status = 'published'", slug);

export async function uniqueSlug(q: Query, wanted: string, ownId = 0): Promise<string> {
  const base = slugify(wanted);
  for (let i = 1; ; i++) {
    const candidate = i === 1 ? base : `${base}-${i}`;
    const rows = await q("SELECT 1 FROM posts WHERE slug = $1 AND id <> $2", [candidate, ownId]);
    if (rows.length === 0) return candidate;
  }
}

export async function createEmptyPost(): Promise<number> {
  return transaction(async (q) => {
    const slug = await uniqueSlug(q, "neuer-beitrag");
    const [row] = await q<{ id: number }>(
      "INSERT INTO posts (title, slug, status) VALUES ('Neuer Beitrag', $1, 'draft') RETURNING id",
      [slug],
    );
    return row.id;
  });
}

export async function deletePost(id: number): Promise<void> {
  // Der Pin-Datensatz bleibt bestehen, damit der Pin nicht erneut importiert wird.
  await query("DELETE FROM posts WHERE id = $1", [id]);
}

export async function setPostStatus(id: number, status: "draft" | "archived"): Promise<void> {
  await query("UPDATE posts SET status = $1, updated_at = now() WHERE id = $2", [status, id]);
}

export type SaveIntent = "save" | "publish" | "unpublish";

/** Prüft, was zum Veröffentlichen noch fehlt. */
export function publishProblems(input: PostInput): string[] {
  const problems: string[] = [];
  if (!input.categoryId) problems.push("Bitte wähle eine Kategorie aus.");
  if (!input.coverUrl) problems.push("Bitte lege ein Titelbild fest.");
  if (!htmlToText(input.contentHtml) && input.links.length === 0)
    problems.push("Bitte schreibe eine Beschreibung oder füge ein Produkt hinzu.");
  input.links.forEach((link, i) => {
    if (!link.name) problems.push(`Produkt ${i + 1}: Der Name fehlt.`);
    if (!link.url) problems.push(`Produkt ${i + 1}: Der Affiliate-Link fehlt.`);
  });
  return problems;
}

export type SaveResult = { ok: true; slug: string; status: Status } | { ok: false; errors: string[] };

export async function savePost(id: number, input: PostInput, intent: SaveIntent): Promise<SaveResult> {
  return transaction(async (q): Promise<SaveResult> => {
    const [current] = await q<{ status: Status; slug: string; published_at: Date | null }>(
      "SELECT status, slug, published_at FROM posts WHERE id = $1",
      [id],
    );
    if (!current) return { ok: false, errors: ["Dieser Beitrag existiert nicht mehr."] };

    let status: Status;
    if (intent === "publish") status = "published";
    else if (intent === "unpublish") status = "draft";
    else if (current.status === "published") status = "published";
    else if (input.status === "published" || input.status === "new") status = "draft";
    else status = input.status;

    // Auch Änderungen an bereits veröffentlichten Beiträgen müssen vollständig sein.
    if (status === "published") {
      const errors = publishProblems(input);
      if (errors.length) return { ok: false, errors };
    }

    // Selbst gewählte Adresse hat Vorrang. Sonst folgt sie dem Titel,
    // bleibt aber nach der ersten Veröffentlichung stabil.
    let wanted = current.slug;
    if (input.slugEdited && input.slug) wanted = input.slug;
    else if (!current.published_at) wanted = input.title;
    const slug = await uniqueSlug(q, wanted, id);

    const content = sanitizeContent(input.contentHtml);
    const excerpt = input.excerpt || truncate(htmlToText(content), 170);
    const tags = [...new Set(input.tags.split(",").map((t) => t.trim()).filter(Boolean))].join(",");

    await q(
      `UPDATE posts SET title=$1, slug=$2, excerpt=$3, content_html=$4, cover_url=$5, tags=$6, status=$7,
         featured=$8, seasonal=$9, seo_title=$10, seo_description=$11, category_id=$12, updated_at = now()
       WHERE id = $13`,
      [
        input.title, slug, excerpt, content, input.coverUrl, tags, status,
        input.featured, input.seasonal, input.seoTitle, input.seoDescription, input.categoryId, id,
      ],
    );
    if (status === "published") {
      await q("UPDATE posts SET published_at = COALESCE(published_at, now()) WHERE id = $1", [id]);
    }

    await q("DELETE FROM affiliate_links WHERE post_id = $1", [id]);
    for (const [position, l] of input.links.entries()) {
      await q(
        `INSERT INTO affiliate_links (post_id, position, name, description, image_url, url, button_label, price)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [id, position, l.name, l.description, l.image_url, l.url, l.button_label, l.price],
      );
    }
    await q("DELETE FROM images WHERE post_id = $1", [id]);
    for (const [position, img] of input.images.entries()) {
      await q("INSERT INTO images (post_id, url, alt, position) VALUES ($1,$2,$3,$4)", [
        id, img.url, img.alt, position,
      ]);
    }
    return { ok: true, slug, status };
  });
}
