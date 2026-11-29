import type { MetadataRoute } from "next";
import { listCategories } from "@/lib/catalog";
import { env } from "@/lib/env";
import { listPublished } from "@/lib/posts";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, posts] = await Promise.all([listCategories(), listPublished({ limit: 5000 })]);
  return [
    ...["", "/blog", "/favoriten", "/kontakt", "/affiliate-hinweise"].map((p) => ({ url: `${env.siteUrl}${p}` })),
    ...categories.map((c) => ({ url: `${env.siteUrl}/kategorie/${c.slug}` })),
    ...posts.map((p) => ({ url: `${env.siteUrl}/blog/${p.slug}`, lastModified: new Date(p.updated_at) })),
  ];
}
