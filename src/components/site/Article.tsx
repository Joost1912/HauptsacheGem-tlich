/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { Picture, PostGrid, ProductCard, SectionHeading } from "@/components/site/Cards";
import { sanitizeContent } from "@/lib/html";
import { formatDate } from "@/lib/text";
import type { Post, PostSummary } from "@/lib/types";

export function pinterestSaveUrl(pageUrl: string, imageUrl: string, description: string) {
  // Reiner Link statt Pinterest-Skript: kein Tracking, kein Cookie-Banner nötig.
  const params = new URLSearchParams({ url: pageUrl, media: imageUrl, description });
  return `https://www.pinterest.com/pin/create/button/?${params}`;
}

function SaveButton({ href, className = "btn-dark" }: { href: string; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M6 3h12v18l-6-4-6 4z" strokeLinejoin="round" />
      </svg>
      Auf Pinterest merken
    </a>
  );
}

/** Magazinartikel – wird öffentlich und in der Admin-Vorschau verwendet. */
export function Article({ post, siteUrl, related = [] }: { post: Post; siteUrl: string; related?: PostSummary[] }) {
  const pageUrl = `${siteUrl}/blog/${post.slug}`;
  const save = (image: string) => pinterestSaveUrl(pageUrl, `${siteUrl}${image}`, post.title);
  const hasAffiliate = post.links.length > 0 || post.content_html.includes('rel="sponsored');
  const tags = post.tags ? post.tags.split(",") : [];

  return (
    <article>
      <header className="container-page grid items-center gap-8 py-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:py-14">
        <div className="order-2 lg:order-1">
          {post.category_slug && (
            <Link href={`/kategorie/${post.category_slug}`} className="eyebrow hover:underline">{post.category_name}</Link>
          )}
          <h1 className="mt-4 text-4xl leading-[1.1] sm:text-5xl lg:text-6xl">{post.title}</h1>
          {post.excerpt && <p className="mt-5 font-serif text-xl italic leading-relaxed text-cocoa">{post.excerpt}</p>}
          <p className="mt-6 text-sm text-cocoa">
            {post.published_at ? <time dateTime={new Date(post.published_at).toISOString()}>{formatDate(post.published_at)}</time> : "Noch nicht veröffentlicht"}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            {post.cover_url && <SaveButton href={save(post.cover_url)} />}
            {post.links.length > 0 && <a href="#produkte" className="btn-outline">Zu den Produkten</a>}
          </div>
        </div>
        <div className="order-1 lg:order-2">
          <Picture src={post.cover_url} alt={post.title} eager className="mx-auto max-h-[44rem] w-full rounded-3xl" />
        </div>
      </header>

      <div className="mx-auto max-w-2xl px-5 sm:px-8">
        {hasAffiliate && (
          <p className="mb-10 rounded-2xl bg-blush px-5 py-3.5 text-sm">
            <strong>Anzeige:</strong> Dieser Beitrag enthält Affiliate-Links (*). Kaufst du darüber ein, erhalte ich eine
            Provision – der Preis bleibt für dich gleich. <Link href="/affiliate-hinweise" className="underline">Mehr erfahren</Link>
          </p>
        )}
        {/* erneut gereinigt, auch wenn beim Speichern bereits geschehen */}
        <div className="prose-magazine" dangerouslySetInnerHTML={{ __html: sanitizeContent(post.content_html) }} />
        {tags.length > 0 && (
          <ul className="mt-10 flex flex-wrap gap-2" aria-label="Themen">
            {tags.map((t) => (
              <li key={t}>
                <Link href={`/blog?thema=${encodeURIComponent(t)}`} className="chip">{t}</Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {post.images.length > 0 && (
        <section className="container-page mt-16" aria-label="Bildergalerie">
          <div className="columns-1 gap-5 sm:columns-2 lg:columns-3">
            {post.images.map((image) => (
              <figure key={image.url} className="group relative mb-5 break-inside-avoid">
                <img src={image.url} alt={image.alt} loading="lazy" className="w-full rounded-2xl" />
                <SaveButton href={save(image.url)} className="btn absolute right-3 top-3 bg-paper/95 text-brown hover:bg-paper lg:opacity-0 lg:focus:opacity-100 lg:group-hover:opacity-100" />
                {image.alt && <figcaption className="mt-2 text-sm text-cocoa">{image.alt}</figcaption>}
              </figure>
            ))}
          </div>
        </section>
      )}

      {post.links.length > 0 && (
        <section id="produkte" className="container-page mt-20 scroll-mt-6">
          <SectionHeading eyebrow="Anzeige · Affiliate-Links" title="Meine Empfehlungen" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {post.links.filter((l) => l.url).map((link, i) => <ProductCard key={i} product={link} />)}
          </div>
        </section>
      )}

      {post.pin && (
        <aside className="container-page mt-20">
          <div className="grid items-center gap-8 rounded-3xl bg-beige p-6 sm:grid-cols-[14rem_1fr] sm:p-9">
            <Picture src={post.pin.image_url} alt={post.pin.title || "Pinterest-Pin"} className="mx-auto aspect-[2/3] w-56 rounded-2xl" />
            <div>
              <p className="eyebrow">Der Pin zum Beitrag</p>
              <h2 className="mt-2 text-3xl">{post.pin.title || post.title}</h2>
              <div className="mt-6 flex flex-wrap gap-3">
                <a href={post.pin.pin_url} target="_blank" rel="noopener noreferrer" className="btn-primary">Pin auf Pinterest ansehen</a>
                {post.pin.image_url && <SaveButton href={save(post.pin.image_url)} className="btn-outline" />}
              </div>
            </div>
          </div>
        </aside>
      )}

      {related.length > 0 && (
        <section className="container-page mt-24">
          <SectionHeading eyebrow="Weiterlesen" title="Das könnte dir auch gefallen" />
          <PostGrid posts={related} />
        </section>
      )}
    </article>
  );
}
