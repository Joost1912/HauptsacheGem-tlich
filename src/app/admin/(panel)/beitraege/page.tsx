import Link from "next/link";
import { createPostAction } from "@/app/admin/actions";
import { SubmitButton } from "@/components/admin/Forms";
import { PageTitle, PostRows } from "@/components/admin/Ui";
import { EmptyState } from "@/components/site/Cards";
import { requireAdmin } from "@/lib/auth";
import { listAdmin } from "@/lib/posts";
import { STATUS_LABELS, type Status } from "@/lib/types";

const ALL = Object.keys(STATUS_LABELS) as Status[];

export default async function PostsPage({ searchParams }: { searchParams: Promise<{ status?: string; suche?: string }> }) {
  await requireAdmin();
  const { status = "", suche = "" } = await searchParams;
  const selected = ALL.includes(status as Status) ? (status as Status) : "";
  const posts = await listAdmin(selected ? [selected] : ALL, suche.slice(0, 80));

  return (
    <>
      <PageTitle title="Beiträge">
        <form action={createPostAction}>
          <SubmitButton>+ Neuer Beitrag</SubmitButton>
        </form>
      </PageTitle>
      <form className="mb-4 flex gap-2">
        {selected && <input type="hidden" name="status" value={selected} />}
        <label htmlFor="suche" className="sr-only">Nach Titel suchen</label>
        <input id="suche" name="suche" defaultValue={suche} placeholder="Nach Titel suchen …" className="input" />
        <button type="submit" className="btn-dark">Suchen</button>
      </form>
      <ul className="mb-6 flex flex-wrap gap-2">
        <li><Link href="/admin/beitraege" className={`chip ${!selected ? "chip-active" : ""}`}>Alle</Link></li>
        {ALL.map((s) => (
          <li key={s}>
            <Link href={`/admin/beitraege?status=${s}`} className={`chip ${selected === s ? "chip-active" : ""}`}>{STATUS_LABELS[s]}</Link>
          </li>
        ))}
      </ul>
      {posts.length ? <PostRows posts={posts} origin="beitraege" /> : <EmptyState title="Keine Beiträge gefunden" />}
    </>
  );
}
