import Link from "next/link";
import { syncNowAction } from "@/app/admin/actions";
import { ActionForm, SubmitButton } from "@/components/admin/Forms";
import { PageTitle, PostRows } from "@/components/admin/Ui";
import { EmptyState } from "@/components/site/Cards";
import { requireAdmin } from "@/lib/auth";
import { listAdmin } from "@/lib/posts";
import type { Status } from "@/lib/types";

const FILTERS: [string, string, Status[]][] = [
  ["offen", "Alle offenen", ["new", "draft", "in_progress"]],
  ["neu", "Neu importiert", ["new"]],
  ["entwurf", "Entwurf", ["draft"]],
  ["bearbeitung", "In Bearbeitung", ["in_progress"]],
  ["archiv", "Archiviert", ["archived"]],
];

export default async function DraftsPage({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  await requireAdmin();
  const { filter = "offen" } = await searchParams;
  const [key, , statuses] = FILTERS.find(([k]) => k === filter) ?? FILTERS[0];
  const posts = await listAdmin(statuses);

  return (
    <>
      <PageTitle title="Pinterest-Entwürfe" text="Neue Pins landen hier. Öffentlich wird erst, was du selbst veröffentlichst.">
        <ActionForm action={syncNowAction}>
          <SubmitButton busy="Pins werden geholt …">Jetzt nach neuen Pins suchen</SubmitButton>
        </ActionForm>
      </PageTitle>
      <ul className="mb-6 flex flex-wrap gap-2">
        {FILTERS.map(([k, label]) => (
          <li key={k}>
            <Link href={`/admin/entwuerfe?filter=${k}`} className={`chip ${k === key ? "chip-active" : ""}`}>{label}</Link>
          </li>
        ))}
      </ul>
      {posts.length ? (
        <PostRows posts={posts} origin="entwuerfe" />
      ) : (
        <EmptyState title="Hier ist alles erledigt">Sobald du einen neuen Pin veröffentlichst, erscheint er hier.</EmptyState>
      )}
    </>
  );
}
