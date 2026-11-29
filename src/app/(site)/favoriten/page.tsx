import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, ProductCard } from "@/components/site/Cards";
import { PageIntro, type SearchParams } from "@/components/site/PostListing";
import { listProducts } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Lieblingsprodukte",
  description: "Ausgesuchte Produktfavoriten für Zuhause und Familie.",
  alternates: { canonical: "/favoriten" },
};

export default async function FavoritesPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = (await searchParams).kategorie;
  const selected = typeof raw === "string" ? raw : "";
  const all = await listProducts();
  const categories = new Map(
    all.filter((p) => p.category_slug).map((p) => [p.category_slug!, p.category_name!]),
  );
  const products = selected ? all.filter((p) => p.category_slug === selected) : all;

  return (
    <>
      <PageIntro eyebrow="Von mir ausgesucht" title="Lieblingsprodukte" text="Dinge, die das Zuhause wärmer und den Alltag leichter machen." />
      <div className="container-page">
        <p className="mx-auto mb-8 max-w-2xl rounded-2xl bg-blush px-5 py-3 text-center text-sm">
          Anzeige: Die Links auf dieser Seite sind Affiliate-Links (*). Kaufst du darüber ein, erhalte ich eine Provision.
          Für dich bleibt der Preis gleich.{" "}
          <Link href="/affiliate-hinweise" className="underline">Mehr erfahren</Link>
        </p>
        {categories.size > 0 && (
          <ul className="mb-10 flex flex-wrap justify-center gap-2" aria-label="Nach Kategorie filtern">
            <li><Link href="/favoriten" className={`chip ${!selected ? "chip-active" : ""}`}>Alle</Link></li>
            {[...categories].map(([slug, name]) => (
              <li key={slug}>
                <Link href={`/favoriten?kategorie=${slug}`} className={`chip ${selected === slug ? "chip-active" : ""}`}>{name}</Link>
              </li>
            ))}
          </ul>
        )}
        {products.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((p) => <ProductCard key={p.id} product={p} category={p.category_name} />)}
          </div>
        ) : (
          <EmptyState title="Noch keine Favoriten">Hier sammle ich bald meine Lieblingsstücke.</EmptyState>
        )}
      </div>
    </>
  );
}
