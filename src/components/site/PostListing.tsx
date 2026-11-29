import Link from "next/link";
import { EmptyState, Picture, PostGrid } from "@/components/site/Cards";
import { countPublished, listPublished, type ListOptions } from "@/lib/posts";

const PAGE_SIZE = 12;

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** Gemeinsame Liste mit Suche, Sortierung und Filtern für Magazin und Kategorien. */
export async function PostListing({ basePath, searchParams, categorySlug, tags = [] }: {
  basePath: string;
  searchParams: SearchParams;
  categorySlug?: string;
  tags?: string[];
}) {
  const params = await searchParams;
  const search = first(params.suche).slice(0, 80).trim();
  const tag = first(params.thema).slice(0, 80);
  const sortRaw = first(params.sortierung);
  const sort = sortRaw === "alt" || sortRaw === "az" ? sortRaw : "neu";
  const withProducts = first(params.produkte) === "1";
  const page = Math.max(1, Math.min(500, Number(first(params.seite)) || 1));

  const options: ListOptions = { categorySlug, search, tag, sort, withProducts };
  const [posts, total] = await Promise.all([
    listPublished({ ...options, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }),
    countPublished(options),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const url = (changes: Record<string, string>) => {
    const next = new URLSearchParams();
    const merged = { suche: search, thema: tag, sortierung: sort === "neu" ? "" : sort, produkte: withProducts ? "1" : "", ...changes };
    for (const [key, value] of Object.entries(merged)) if (value) next.set(key, value);
    const qs = next.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  const filtered = Boolean(search || tag || withProducts);

  return (
    <div className="container-page">
      <form action={basePath} className="flex flex-col gap-3 md:flex-row md:items-center">
        <label htmlFor="suche" className="sr-only">Beiträge durchsuchen</label>
        <input id="suche" name="suche" defaultValue={search} placeholder="Beiträge durchsuchen …" className="input md:max-w-sm" />
        <label htmlFor="sortierung" className="sr-only">Sortierung</label>
        <select id="sortierung" name="sortierung" defaultValue={sort} className="input md:w-52">
          <option value="neu">Neueste zuerst</option>
          <option value="alt">Älteste zuerst</option>
          <option value="az">Von A bis Z</option>
        </select>
        <label className="flex min-h-11 items-center gap-2 text-sm font-medium">
          <input type="checkbox" name="produkte" value="1" defaultChecked={withProducts} className="size-4 accent-clay" />
          Nur mit Produktempfehlungen
        </label>
        {tag && <input type="hidden" name="thema" value={tag} />}
        <button type="submit" className="btn-dark md:ml-auto">Filtern</button>
      </form>

      {tags.length > 0 && (
        <ul className="mt-5 flex flex-wrap gap-2" aria-label="Themen">
          <li><Link href={url({ thema: "", seite: "" })} className={`chip ${!tag ? "chip-active" : ""}`}>Alle</Link></li>
          {tags.map((t) => (
            <li key={t}>
              <Link href={url({ thema: t, seite: "" })} className={`chip ${tag.toLowerCase() === t.toLowerCase() ? "chip-active" : ""}`}>{t}</Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-10">
        {posts.length ? (
          <PostGrid posts={posts} />
        ) : (
          <EmptyState title={filtered ? "Nichts gefunden" : "Noch keine Beiträge"}>
            {filtered ? <Link href={basePath} className="link">Filter zurücksetzen</Link> : "Schau bald wieder vorbei."}
          </EmptyState>
        )}
      </div>

      {pages > 1 && (
        <nav aria-label="Seiten" className="mt-14 flex items-center justify-center gap-4">
          {page > 1 && <Link href={url({ seite: String(page - 1) })} className="btn-outline">Zurück</Link>}
          <span className="text-sm text-cocoa">Seite {page} von {pages}</span>
          {page < pages && <Link href={url({ seite: String(page + 1) })} className="btn-outline">Weiter</Link>}
        </nav>
      )}
    </div>
  );
}

export function PageIntro({ eyebrow, title, text, image }: { eyebrow: string; title: string; text?: string; image?: string }) {
  return (
    <header className="container-page py-12 text-center sm:py-16">
      {image && <Picture src={image} alt="" eager className="mx-auto mb-8 h-52 w-full rounded-3xl sm:h-72" />}
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="mt-3 text-4xl sm:text-6xl">{title}</h1>
      {text && <p className="mx-auto mt-4 max-w-xl text-lg text-cocoa">{text}</p>}
    </header>
  );
}
