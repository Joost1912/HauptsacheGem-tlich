/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { archivePostAction, deletePostAction, restorePostAction } from "@/app/admin/actions";
import { ConfirmButton } from "@/components/admin/Forms";
import { Placeholder } from "@/components/site/Cards";
import { formatDate } from "@/lib/text";
import { STATUS_LABELS, type PostSummary, type Status } from "@/lib/types";

export function PageTitle({ title, text, children }: { title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl sm:text-4xl">{title}</h1>
        {text && <p className="mt-2 max-w-2xl text-cocoa">{text}</p>}
      </div>
      {children}
    </div>
  );
}

const STATUS_STYLE: Record<Status, string> = {
  new: "bg-clay text-white",
  draft: "bg-beige text-brown",
  in_progress: "bg-rose text-brown",
  published: "bg-sage text-white",
  archived: "bg-sand text-cocoa",
};

export function StatusBadge({ status }: { status: Status }) {
  return <span className={`inline-block rounded-full px-3 py-0.5 text-xs font-bold ${STATUS_STYLE[status]}`}>{STATUS_LABELS[status]}</span>;
}

export function PostRows({ posts, origin }: { posts: PostSummary[]; origin: "entwuerfe" | "beitraege" }) {
  return (
    <ul className="space-y-3">
      {posts.map((post) => (
        <li key={post.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-sand/70 bg-paper p-3 sm:flex-nowrap">
          <Link href={`/admin/beitraege/${post.id}`} className="flex min-w-0 flex-1 basis-full items-center gap-4 sm:basis-auto">
            {post.cover_url ? (
              <img src={post.cover_url} alt="" loading="lazy" className="h-20 w-16 shrink-0 rounded-xl object-cover" />
            ) : (
              <Placeholder className="h-20 w-16 shrink-0 rounded-xl" />
            )}
            <span className="min-w-0">
              <span className="block truncate font-semibold">{post.title}</span>
              <span className="mt-1 flex flex-wrap items-center gap-2 text-sm text-cocoa">
                <StatusBadge status={post.status} />
                <span>{post.category_name ?? "Ohne Kategorie"}</span>
                <span>· {post.link_count} {post.link_count === 1 ? "Produkt" : "Produkte"}</span>
                <span>· bearbeitet {formatDate(post.updated_at)}</span>
              </span>
            </span>
          </Link>
          <div className="ml-auto flex shrink-0 gap-1">
            <Link href={`/admin/beitraege/${post.id}`} className="btn-outline">Bearbeiten</Link>
            {post.status === "published" && <Link href={`/blog/${post.slug}`} target="_blank" className="btn-quiet">Ansehen</Link>}
            {post.status !== "published" && post.status !== "archived" && (
              <form action={archivePostAction}>
                <input type="hidden" name="id" value={post.id} />
                <button type="submit" className="btn-quiet">Archivieren</button>
              </form>
            )}
            {post.status === "archived" && (
              <>
                <form action={restorePostAction}>
                  <input type="hidden" name="id" value={post.id} />
                  <button type="submit" className="btn-quiet">Wiederherstellen</button>
                </form>
                <form action={deletePostAction}>
                  <input type="hidden" name="id" value={post.id} />
                  <input type="hidden" name="zurueck" value={origin} />
                  <ConfirmButton question={`„${post.title}“ endgültig löschen?`}>Löschen</ConfirmButton>
                </form>
              </>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
