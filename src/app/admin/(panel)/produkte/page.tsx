/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { PageTitle } from "@/components/admin/Ui";
import { EmptyState, Placeholder } from "@/components/site/Cards";
import { requireAdmin } from "@/lib/auth";
import { listProducts } from "@/lib/catalog";

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ gespeichert?: string }> }) {
  await requireAdmin();
  const products = await listProducts({ all: true });
  const saved = (await searchParams).gespeichert;

  return (
    <>
      <PageTitle title="Produkte" text="Deine Lieblingsprodukte für die öffentliche Seite „Lieblingsprodukte“. Du kannst sie auch in Beiträge einfügen.">
        <Link href="/admin/produkte/neu" className="btn-primary">+ Neues Produkt</Link>
      </PageTitle>
      {saved && <p role="status" className="mb-4 rounded-xl bg-beige px-4 py-3 text-sm font-semibold text-sage">Produkt gespeichert.</p>}
      {products.length ? (
        <ul className="space-y-3">
          {products.map((p) => (
            <li key={p.id}>
              <Link href={`/admin/produkte/${p.id}`} className="flex items-center gap-4 rounded-2xl border border-sand/70 bg-paper p-3 hover:shadow-soft">
                {p.image_url ? <img src={p.image_url} alt="" className="size-16 rounded-xl object-cover" /> : <Placeholder className="size-16 rounded-xl" />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{p.name}</span>
                  <span className="text-sm text-cocoa">
                    {p.category_name ?? "Ohne Kategorie"}
                    {p.popular && " · Auf der Startseite"}
                    {!p.visible && " · Ausgeblendet"}
                  </span>
                </span>
                <span className="link pr-2 text-sm">Bearbeiten</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="Noch keine Produkte">Lege dein erstes Lieblingsprodukt an.</EmptyState>
      )}
    </>
  );
}
