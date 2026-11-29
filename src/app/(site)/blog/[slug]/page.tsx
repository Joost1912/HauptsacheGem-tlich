import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Article } from "@/components/site/Article";
import { env } from "@/lib/env";
import { getPublishedBySlug, listPublished } from "@/lib/posts";

type Props = { params: Promise<{ slug: string }> };

const load = cache(getPublishedBySlug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await load((await params).slug);
  if (!post) return {};
  const title = post.seo_title || post.title;
  const description = post.seo_description || post.excerpt;
  return {
    title,
    description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title,
      description,
      url: `/blog/${post.slug}`,
      images: post.cover_url ? [post.cover_url] : [],
      publishedTime: post.published_at ? new Date(post.published_at).toISOString() : undefined,
    },
  };
}

export default async function PostPage({ params }: Props) {
  const post = await load((await params).slug);
  if (!post) notFound();

  let related = post.category_slug
    ? await listPublished({ categorySlug: post.category_slug, excludeId: post.id, limit: 3 })
    : [];
  if (!related.length) related = await listPublished({ excludeId: post.id, limit: 3 });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.seo_description || post.excerpt,
    image: post.cover_url ? [`${env.siteUrl}${post.cover_url}`] : undefined,
    datePublished: post.published_at ? new Date(post.published_at).toISOString() : undefined,
    dateModified: new Date(post.updated_at).toISOString(),
    mainEntityOfPage: `${env.siteUrl}/blog/${post.slug}`,
    publisher: { "@type": "Organization", name: "Hauptsache gemütlich" },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Article post={post} siteUrl={env.siteUrl} related={related} />
    </>
  );
}
