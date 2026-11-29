/* eslint-disable @next/next/no-img-element -- Bilder werden beim Upload bereits verkleinert */
import Link from "next/link";
import type { PostSummary, ProductLink } from "@/lib/types";
import { formatDate } from "@/lib/text";

export function Placeholder({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center bg-beige ${className}`} aria-hidden="true">
      <span className="font-serif text-4xl italic text-cocoa/40">Hg</span>
    </div>
  );
}

export function Picture({ src, alt, className, eager }: { src: string; alt: string; className: string; eager?: boolean }) {
  if (!src) return <Placeholder className={className} />;
  return <img src={src} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" className={`object-cover ${className}`} />;
}

/** `wide`: Bild und Text nebeneinander, solange es nur diesen einen Beitrag gibt. */
export function PostCard({ post, large, wide }: { post: PostSummary; large?: boolean; wide?: boolean }) {
  return (
    <article className="group">
      <Link href={`/blog/${post.slug}`} className={wide ? "grid items-center gap-x-12 md:grid-cols-2" : "block"}>
        {/* 2:3 wie bei Pinterest, damit Schrift im Bild nicht abgeschnitten wird */}
        <div className={`overflow-hidden rounded-3xl ${wide ? "mx-auto w-full max-w-sm" : ""}`}>
          <Picture src={post.cover_url} alt="" className="aspect-[2/3] w-full transition-transform duration-700 group-hover:scale-[1.03]" />
        </div>
        <div>
          <p className="eyebrow mt-4">{post.category_name ?? "Magazin"}</p>
          <h3 className={`mt-1.5 leading-snug group-hover:text-clay ${large || wide ? "text-3xl sm:text-4xl" : "text-xl"}`}>
            {post.title}
          </h3>
          {post.excerpt && (
            <p className={`mt-2 text-cocoa ${large || wide ? "line-clamp-3 text-base" : "line-clamp-2 text-sm"}`}>{post.excerpt}</p>
          )}
          <p className="mt-2 text-xs text-cocoa/80">{formatDate(post.published_at)}</p>
        </div>
      </Link>
    </article>
  );
}

export function PostGrid({ posts }: { posts: PostSummary[] }) {
  return (
    <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
    </div>
  );
}

/** Pinterest-typische Kacheln in unterschiedlicher Höhe. */
export function PinWall({ posts }: { posts: PostSummary[] }) {
  return (
    <div className="columns-2 gap-4 md:columns-3 lg:columns-4">
      {posts.map((post) => (
        <Link key={post.id} href={`/blog/${post.slug}`} className="group relative mb-4 block break-inside-avoid overflow-hidden rounded-2xl">
          {post.pin_image || post.cover_url ? (
            <img src={post.pin_image || post.cover_url} alt="" loading="lazy" className="w-full transition-transform duration-700 group-hover:scale-[1.03]" />
          ) : (
            <Placeholder className="aspect-[2/3]" />
          )}
          <span className="absolute inset-x-2 bottom-2 rounded-xl bg-paper/95 px-3 py-2 text-sm font-semibold leading-snug">
            <span className="line-clamp-2">{post.title}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

export function ProductCard({ product, category }: { product: ProductLink; category?: string | null }) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-3xl border border-sand/70 bg-paper transition-shadow hover:shadow-soft">
      <Picture src={product.image_url} alt={product.name} className="aspect-square w-full" />
      <div className="flex flex-1 flex-col p-5">
        <p className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-cocoa">
          Anzeige{category ? ` · ${category}` : ""}
        </p>
        <h3 className="mt-2 text-xl leading-snug">{product.name}</h3>
        {product.description && <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-cocoa">{product.description}</p>}
        <div className="mt-auto pt-4">
          {product.price && <p className="mb-3 font-serif text-lg">{product.price}</p>}
          <a href={product.url} target="_blank" rel="sponsored nofollow noopener" className="btn-primary w-full">
            {product.button_label || "Produkt ansehen"}
            <span aria-hidden="true">*</span>
            <span className="sr-only"> (Affiliate-Link, öffnet in neuem Tab)</span>
          </a>
        </div>
      </div>
    </article>
  );
}

export function SectionHeading({ eyebrow, title, href, linkLabel }: { eyebrow: string; title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-3 border-b border-sand pb-4">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="mt-1.5 text-3xl sm:text-4xl">{title}</h2>
      </div>
      {href && (
        <Link href={href} className="link text-sm">
          {linkLabel ?? "Alle ansehen"}
        </Link>
      )}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-3xl border border-dashed border-sand bg-paper px-6 py-14 text-center">
      <p className="font-serif text-2xl">{title}</p>
      {children && <div className="mx-auto mt-3 max-w-md text-cocoa">{children}</div>}
    </div>
  );
}
