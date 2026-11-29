import { PageIntro } from "@/components/site/PostListing";

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <PageIntro eyebrow="Informationen" title={title} />
      <div className="prose-magazine mx-auto max-w-2xl px-5 sm:px-8">{children}</div>
    </>
  );
}

/** Zeigt die Angabe – oder einen gut sichtbaren Platzhalter. Es wird nichts erfunden. */
export function Field({ value, placeholder }: { value: string; placeholder: string }) {
  return value ? <>{value}</> : <mark className="rounded bg-rose px-1">[{placeholder}]</mark>;
}
