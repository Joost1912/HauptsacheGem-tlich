import Link from "next/link";
import { createPostAction, syncNowAction } from "@/app/admin/actions";
import { ActionForm, SubmitButton } from "@/components/admin/Forms";
import { PageTitle, PostRows } from "@/components/admin/Ui";
import { requireAdmin } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import { lastSync, pinCount } from "@/lib/pinterest/sync";
import { listAdmin } from "@/lib/posts";
import { getSettings } from "@/lib/settings";
import { formatDateTime } from "@/lib/text";

export default async function DashboardPage() {
  await requireAdmin();
  const [counts, pins, recent, sync, settings] = await Promise.all([
    queryOne<{ published: number; open: number }>(
      `SELECT count(*) FILTER (WHERE status = 'published')::int AS published,
              count(*) FILTER (WHERE status IN ('new','draft','in_progress'))::int AS open
       FROM posts`,
    ),
    pinCount(),
    listAdmin(["new", "draft", "in_progress", "published"], "", 5),
    lastSync(),
    getSettings(),
  ]);
  const stats = [
    ["Veröffentlichte Beiträge", counts?.published ?? 0, "/admin/beitraege?status=published"],
    ["Offene Entwürfe", counts?.open ?? 0, "/admin/entwuerfe"],
    ["Importierte Pinterest-Pins", pins, "/admin/pinterest"],
  ] as const;

  return (
    <>
      <PageTitle title="Dashboard" text="Schön, dass du da bist.">
        <form action={createPostAction}>
          <SubmitButton className="btn-outline">+ Neuer Beitrag ohne Pin</SubmitButton>
        </form>
      </PageTitle>

      <ul className="grid gap-4 sm:grid-cols-3">
        {stats.map(([label, value, href]) => (
          <li key={label}>
            <Link href={href} className="panel block h-full transition-shadow hover:shadow-soft">
              <span className="block font-serif text-5xl text-clay">{value}</span>
              <span className="mt-2 block text-sm font-semibold">{label}</span>
            </Link>
          </li>
        ))}
      </ul>

      <section className="panel mt-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl">Pinterest</h2>
            <p className="hint">
              {sync ? `Zuletzt geprüft: ${formatDateTime(sync.at)} – ${sync.message}` : "Noch nie geprüft. Hole jetzt deine ersten Pins."}
            </p>
            {sync && !sync.ok && <p className="hint">Deine Website läuft trotzdem ganz normal weiter.</p>}
          </div>
          <ActionForm action={syncNowAction}>
            <SubmitButton busy="Pins werden geholt …">Jetzt nach neuen Pins suchen</SubmitButton>
          </ActionForm>
        </div>
      </section>

      {(!settings.legal_owner || !settings.legal_email) && (
        <p className="mt-6 rounded-2xl bg-blush px-5 py-4 text-sm">
          <strong>Vor dem Livegang:</strong> Im Impressum stehen noch Platzhalter.{" "}
          Die Angaben stehen in der Datei <code className="rounded bg-paper px-1">src/content/impressum.ts</code>.
        </p>
      )}

      <section className="mt-8">
        <h2 className="mb-4 text-2xl">Zuletzt bearbeitet</h2>
        {recent.length ? <PostRows posts={recent} origin="beitraege" /> : <p className="text-cocoa">Noch keine Beiträge.</p>}
      </section>
    </>
  );
}
