"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { savePostAction } from "@/app/admin/actions";
import { ImageField, UploadButton } from "@/components/admin/ImageUpload";
import { RichText } from "@/components/admin/RichText";
import type { SaveIntent } from "@/lib/posts";
import type { PostInput } from "@/lib/validation";
import { STATUS_LABELS, type Category, type ProductLink, type Status } from "@/lib/types";

type LinkRow = ProductLink & { key: string };
type State = Omit<PostInput, "links"> & { links: LinkRow[] };

export type PinInfo = {
  title: string;
  description: string;
  image: string;
  url: string;
  imported: string;
  target: string;
};

const BUTTON_LABELS = ["Produkt ansehen", "Bei Amazon ansehen", "Zum Produkt", "Zum Shop"];

let counter = 0;
const nextKey = () => `neu-${++counter}`;

export function PostEditor({ postId, initial, categories, favorites, pin, publishedAt }: {
  postId: number;
  initial: PostInput;
  categories: Category[];
  favorites: ProductLink[];
  pin: PinInfo | null;
  publishedAt: boolean;
}) {
  const router = useRouter();
  const [data, setData] = useState<State>(() => ({
    ...initial,
    links: initial.links.map((l, i) => ({ ...l, key: `alt-${i}` })),
  }));
  const [savedStatus, setSavedStatus] = useState<Status>(initial.status);
  const [savedSlug, setSavedSlug] = useState(initial.slug);
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [pending, startTransition] = useTransition();
  const focusKey = useRef("");
  const isPublished = savedStatus === "published";

  const update = (changes: Partial<State>) => {
    setData((d) => ({ ...d, ...changes }));
    setDirty(true);
    setNotice("");
  };
  const updateWith = (fn: (d: State) => Partial<State>) => {
    setData((d) => ({ ...d, ...fn(d) }));
    setDirty(true);
    setNotice("");
  };

  // Nichts geht verloren: Warnung beim Verlassen mit ungespeicherten Änderungen
  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    const click = (e: MouseEvent) => {
      const anchor = (e.target as HTMLElement).closest("a");
      if (!anchor || anchor.target === "_blank" || anchor.closest(".prose-magazine")) return;
      if (!window.confirm("Deine Änderungen sind noch nicht gespeichert. Trotzdem die Seite verlassen?")) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", click, true);
    };
  }, [dirty]);

  function submit(intent: SaveIntent, thenPreview = false) {
    setErrors([]);
    setNotice("");
    const payload: PostInput = { ...data, links: data.links.map(({ key: _key, ...link }) => link) };
    startTransition(async () => {
      const result = await savePostAction(postId, payload, intent);
      if (!result.ok) {
        setErrors(result.errors);
        return;
      }
      setDirty(false);
      setSavedStatus(result.status);
      setSavedSlug(result.slug);
      setData((d) => ({ ...d, status: result.status, slug: result.slug }));
      if (thenPreview) {
        router.push(`/admin/vorschau/${postId}`);
        return;
      }
      setNotice(
        intent === "publish"
          ? "Geschafft! Dein Beitrag ist jetzt online."
          : intent === "unpublish"
            ? "Der Beitrag ist nicht mehr öffentlich."
            : "Gespeichert.",
      );
      router.refresh();
    });
  }

  /* ----- Produktlinks ----- */
  function addLink(base?: ProductLink) {
    const row: LinkRow = {
      name: "", description: "", image_url: "", url: "", price: "",
      button_label: "Produkt ansehen", ...base, key: nextKey(),
    };
    focusKey.current = row.key;
    updateWith((d) => ({ links: [...d.links, row] }));
  }
  const setLink = (key: string, changes: Partial<ProductLink>) =>
    updateWith((d) => ({ links: d.links.map((l) => (l.key === key ? { ...l, ...changes } : l)) }));
  const removeLink = (row: LinkRow, index: number) => {
    const filled = row.name || row.url || row.description || row.image_url;
    if (filled && !window.confirm(`Produkt ${index + 1} wirklich entfernen?`)) return;
    updateWith((d) => ({ links: d.links.filter((l) => l.key !== row.key) }));
  };
  function move<T>(list: T[], index: number, offset: number): T[] {
    const copy = [...list];
    const [item] = copy.splice(index, 1);
    copy.splice(index + offset, 0, item);
    return copy;
  }

  return (
    <form onSubmit={(e) => e.preventDefault()} className="space-y-6 pb-44 sm:pb-32">
      {pin && (
        <section className="panel" aria-labelledby="pin-titel">
          <h2 id="pin-titel" className="text-2xl">Pinterest-Daten</h2>
          <p className="hint">Automatisch übernommen – zum Nachschauen. Ändern kannst du alles weiter unten.</p>
          <div className="mt-5 grid gap-5 sm:grid-cols-[10rem_1fr]">
            {pin.image ? (
              <img src={pin.image} alt="Pinterest-Bild" className="w-40 rounded-2xl" />
            ) : (
              <p className="hint">Kein Bild verfügbar</p>
            )}
            <dl className="space-y-3 text-sm">
              <div><dt className="font-semibold">Pinterest-Titel</dt><dd className="text-cocoa">{pin.title || "– (Pinterest hat keinen Titel geliefert)"}</dd></div>
              <div><dt className="font-semibold">Pinterest-Beschreibung</dt><dd className="whitespace-pre-line text-cocoa">{pin.description || "–"}</dd></div>
              <div><dt className="font-semibold">Importiert am</dt><dd className="text-cocoa">{pin.imported}</dd></div>
              <div className="flex flex-wrap gap-4">
                <a href={pin.url} target="_blank" rel="noopener noreferrer" className="link">Originalen Pin öffnen</a>
                {pin.target && <a href={pin.target} target="_blank" rel="noopener noreferrer" className="link">Ziel-Link des Pins</a>}
              </div>
            </dl>
          </div>
        </section>
      )}

      <section className="panel space-y-5" aria-labelledby="text-titel">
        <h2 id="text-titel" className="text-2xl">Titel und Text</h2>
        <div>
          <label htmlFor="title" className="label">Titel auf der Website</label>
          <input id="title" value={data.title} maxLength={160} onChange={(e) => update({ title: e.target.value })} onFocus={(e) => { if (e.target.value === "Neuer Beitrag") e.target.select(); }} className="input font-serif text-2xl" />
        </div>
        <div>
          <span className="label">Ausführliche Beschreibung</span>
          <RichText initial={initial.contentHtml} onChange={(contentHtml) => update({ contentHtml })} />
          <p className="hint">Mit „Enter“ beginnt ein neuer Absatz. Für Überschriften und Listen die Knöpfe oben nutzen.</p>
        </div>
        <div>
          <label htmlFor="excerpt" className="label">Kurzer Anreißer <span className="font-normal text-cocoa">(optional)</span></label>
          <textarea id="excerpt" rows={2} maxLength={300} value={data.excerpt} onChange={(e) => update({ excerpt: e.target.value })} className="input" />
          <p className="hint">Erscheint in den Übersichten. Bleibt das Feld leer, nehmen wir den Anfang deines Textes.</p>
        </div>
      </section>

      <section className="panel space-y-6" aria-labelledby="bilder-titel">
        <h2 id="bilder-titel" className="text-2xl">Bilder</h2>
        <div>
          <span className="label">Titelbild</span>
          <ImageField value={data.coverUrl} onChange={(coverUrl) => update({ coverUrl })} aspect="aspect-[4/5] w-32" />
          {pin?.image && data.coverUrl !== pin.image && (
            <button type="button" onClick={() => update({ coverUrl: pin.image })} className="btn-quiet mt-2">Pinterest-Bild als Titelbild verwenden</button>
          )}
        </div>
        <div>
          <span className="label">Galerie – zusätzliche Bilder</span>
          {data.images.length > 0 && (
            <ul className="mb-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.images.map((image, i) => (
                <li key={image.url} className="rounded-2xl border border-sand p-3">
                  <img src={image.url} alt="" className="aspect-square w-full rounded-xl object-cover" />
                  <input
                    aria-label={`Bildbeschreibung für Bild ${i + 1}`}
                    placeholder="Bildbeschreibung (optional)"
                    value={image.alt}
                    maxLength={200}
                    onChange={(e) => updateWith((d) => ({ images: d.images.map((x) => (x.url === image.url ? { ...x, alt: e.target.value } : x)) }))}
                    className="input mt-2 text-sm"
                  />
                  <div className="mt-2 flex flex-wrap gap-1 text-sm">
                    <button type="button" disabled={i === 0} onClick={() => updateWith((d) => ({ images: move(d.images, i, -1) }))} className="btn-quiet px-3" aria-label={`Bild ${i + 1} nach vorne`}>←</button>
                    <button type="button" disabled={i === data.images.length - 1} onClick={() => updateWith((d) => ({ images: move(d.images, i, 1) }))} className="btn-quiet px-3" aria-label={`Bild ${i + 1} nach hinten`}>→</button>
                    <button type="button" onClick={() => update({ coverUrl: image.url })} className="btn-quiet px-3">Als Titelbild</button>
                    <button type="button" onClick={() => updateWith((d) => ({ images: d.images.filter((x) => x.url !== image.url) }))} className="btn-danger px-3">Entfernen</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <UploadButton label="+ Bilder hochladen" multiple onUploaded={(url) => updateWith((d) => ({ images: [...d.images, { url, alt: "" }] }))} />
        </div>
      </section>

      <section className="panel" aria-labelledby="produkte-titel">
        <h2 id="produkte-titel" className="text-2xl">Produktlinks</h2>
        <p className="hint">Jedes Produkt erscheint im Beitrag als eigene Karte mit Button. Die Kennzeichnung als Anzeige passiert automatisch.</p>

        <ol className="mt-5 space-y-5">
          {data.links.map((link, i) => (
            <li key={link.key} className="rounded-2xl border border-sand bg-cream p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xl">Produkt {i + 1}</h3>
                <div className="flex gap-1">
                  <button type="button" disabled={i === 0} onClick={() => updateWith((d) => ({ links: move(d.links, i, -1) }))} className="btn-quiet px-3" aria-label={`Produkt ${i + 1} nach oben`}>↑</button>
                  <button type="button" disabled={i === data.links.length - 1} onClick={() => updateWith((d) => ({ links: move(d.links, i, 1) }))} className="btn-quiet px-3" aria-label={`Produkt ${i + 1} nach unten`}>↓</button>
                  <button type="button" onClick={() => removeLink(link, i)} className="btn-danger">Entfernen</button>
                </div>
              </div>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor={`${link.key}-name`} className="label">Produktname</label>
                  <input
                    id={`${link.key}-name`}
                    ref={(el) => { if (el && focusKey.current === link.key) { focusKey.current = ""; el.focus(); } }}
                    value={link.name}
                    maxLength={160}
                    onChange={(e) => setLink(link.key, { name: e.target.value })}
                    className="input"
                  />
                </div>
                <div>
                  <label htmlFor={`${link.key}-url`} className="label">Affiliate-Link</label>
                  <input id={`${link.key}-url`} type="url" inputMode="url" placeholder="https://…" value={link.url} onChange={(e) => setLink(link.key, { url: e.target.value })} className="input" />
                </div>
                <div>
                  <label htmlFor={`${link.key}-button`} className="label">Button-Beschriftung</label>
                  <input id={`${link.key}-button`} list="button-labels" value={link.button_label} maxLength={40} onChange={(e) => setLink(link.key, { button_label: e.target.value })} className="input" />
                </div>
                <div>
                  <label htmlFor={`${link.key}-price`} className="label">Preis <span className="font-normal text-cocoa">(optional)</span></label>
                  <input id={`${link.key}-price`} placeholder="z. B. ab 19,99 €" value={link.price} maxLength={40} onChange={(e) => setLink(link.key, { price: e.target.value })} className="input" />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor={`${link.key}-desc`} className="label">Kurze Beschreibung</label>
                  <textarea id={`${link.key}-desc`} rows={2} maxLength={600} value={link.description} onChange={(e) => setLink(link.key, { description: e.target.value })} className="input" />
                </div>
                <div className="sm:col-span-2">
                  <span className="label">Produktbild</span>
                  <ImageField value={link.image_url} onChange={(image_url) => setLink(link.key, { image_url })} />
                </div>
              </div>
            </li>
          ))}
        </ol>
        <datalist id="button-labels">
          {BUTTON_LABELS.map((l) => <option key={l} value={l} />)}
        </datalist>

        <button type="button" onClick={() => addLink()} className="mt-5 flex min-h-16 w-full items-center justify-center rounded-2xl border-2 border-dashed border-clay bg-blush/50 text-lg font-bold text-clay transition-colors hover:bg-blush">
          + Produkt hinzufügen
        </button>
        {favorites.length > 0 && (
          <div className="mt-3">
            <label htmlFor="favorite" className="sr-only">Gespeichertes Produkt einfügen</label>
            <select
              id="favorite"
              value=""
              onChange={(e) => { if (e.target.value !== "") addLink(favorites[Number(e.target.value)]); }}
              className="input text-sm"
            >
              <option value="">… oder ein gespeichertes Produkt aus deinen Favoriten einfügen</option>
              {favorites.map((f, i) => <option key={i} value={i}>{f.name}</option>)}
            </select>
          </div>
        )}
      </section>

      <section className="panel space-y-5" aria-labelledby="einordnung-titel">
        <h2 id="einordnung-titel" className="text-2xl">Einordnung</h2>
        <div>
          <label htmlFor="category" className="label">Kategorie</label>
          <select id="category" value={data.categoryId ?? ""} onChange={(e) => update({ categoryId: Number(e.target.value) || null })} className="input">
            <option value="">Bitte wählen …</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="tags" className="label">Themen <span className="font-normal text-cocoa">(optional, mit Komma trennen)</span></label>
          <input id="tags" value={data.tags} maxLength={300} placeholder="z. B. Advent, DIY, Kinderzimmer" onChange={(e) => update({ tags: e.target.value })} className="input" />
        </div>
        <div className="space-y-2">
          <label className="flex items-center gap-3">
            <input type="checkbox" checked={data.featured} onChange={(e) => update({ featured: e.target.checked })} className="size-5 accent-clay" />
            <span>Auf der Startseite groß hervorheben</span>
          </label>
          <label className="flex items-center gap-3">
            <input type="checkbox" checked={data.seasonal} onChange={(e) => update({ seasonal: e.target.checked })} className="size-5 accent-clay" />
            <span>Als saisonale Empfehlung zeigen</span>
          </label>
        </div>

        <details className="rounded-2xl border border-sand px-4 py-3">
          <summary className="cursor-pointer font-semibold">Für Google &amp; Adresse (optional – wird sonst automatisch erstellt)</summary>
          <div className="mt-4 space-y-4">
            <div>
              <label htmlFor="slug" className="label">Adresse des Beitrags</label>
              <div className="flex items-center gap-1">
                <span className="text-cocoa">/blog/</span>
                <input id="slug" value={data.slug} maxLength={100} onChange={(e) => update({ slug: e.target.value, slugEdited: true })} className="input" />
              </div>
              {publishedAt && <p className="hint">Achtung: Wenn du die Adresse änderst, funktionieren bereits geteilte Links nicht mehr.</p>}
            </div>
            <div>
              <label htmlFor="seoTitle" className="label">SEO-Titel</label>
              <input id="seoTitle" value={data.seoTitle} maxLength={80} placeholder={data.title} onChange={(e) => update({ seoTitle: e.target.value })} className="input" />
            </div>
            <div>
              <label htmlFor="seoDescription" className="label">Meta-Beschreibung</label>
              <textarea id="seoDescription" rows={2} maxLength={200} value={data.seoDescription} placeholder={data.excerpt || "Anfang deines Textes"} onChange={(e) => update({ seoDescription: e.target.value })} className="input" />
            </div>
          </div>
        </details>
      </section>

      {/* Aktionsleiste */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-sand bg-paper/95 backdrop-blur lg:left-64">
        <div className="mx-auto max-w-4xl px-4 py-3 sm:px-8">
          {errors.length > 0 && (
            <ul role="alert" className="mb-3 max-h-32 overflow-auto rounded-xl bg-blush px-4 py-2 text-sm font-semibold text-clay-dark">
              {errors.map((e) => <li key={e}>{e}</li>)}
            </ul>
          )}
          {notice && (
            <p role="status" className="mb-3 rounded-xl bg-beige px-4 py-2 text-sm font-semibold text-sage">
              {notice}{" "}
              {isPublished && <Link href={`/blog/${savedSlug}`} target="_blank" className="link">Beitrag ansehen</Link>}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            {isPublished ? (
              <span className="mr-auto text-sm font-semibold text-sage">● Veröffentlicht{dirty && " – Änderungen noch nicht online"}</span>
            ) : (
              <label className="mr-auto flex items-center gap-2 text-sm font-semibold">
                Status
                <select value={data.status === "new" ? "new" : data.status} onChange={(e) => update({ status: e.target.value as Status })} className="input w-auto py-1.5 text-sm">
                  {(["new", "draft", "in_progress", "archived"] as const)
                    .filter((s) => s !== "new" || savedStatus === "new")
                    .map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                </select>
              </label>
            )}
            {isPublished && (
              <>
                <Link href={`/blog/${savedSlug}`} target="_blank" className="btn-quiet">Ansehen</Link>
                <button type="button" disabled={pending} onClick={() => { if (window.confirm("Beitrag offline nehmen?")) submit("unpublish"); }} className="btn-quiet">Zurückziehen</button>
              </>
            )}
            {!isPublished && (
              <>
                <button type="button" disabled={pending} onClick={() => submit("save", true)} className="btn-quiet">Vorschau</button>
                <button type="button" disabled={pending} onClick={() => submit("save")} className="btn-outline">Speichern</button>
              </>
            )}
            <button type="button" disabled={pending} onClick={() => submit(isPublished ? "save" : "publish")} className="btn-primary">
              {pending ? "Bitte warten …" : isPublished ? "Änderungen veröffentlichen" : "Veröffentlichen"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
