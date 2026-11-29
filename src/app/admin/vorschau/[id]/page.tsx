import Link from "next/link";
import { notFound } from "next/navigation";
import { Article } from "@/components/site/Article";
import { requireAdmin } from "@/lib/auth";
import { env } from "@/lib/env";
import { getPostById } from "@/lib/posts";

export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const postId = Number((await params).id);
  if (!Number.isInteger(postId) || postId <= 0 || postId > 2_000_000_000) notFound();
  const post = await getPostById(postId);
  if (!post) notFound();

  return (
    <>
      <div className="sticky top-0 z-30 flex flex-wrap items-center justify-center gap-4 bg-brown px-4 py-3 text-sm text-cream">
        <span>Vorschau – nur du kannst diese Seite sehen.</span>
        <Link href={`/admin/beitraege/${post.id}`} className="btn bg-cream text-brown">Zurück zum Bearbeiten</Link>
      </div>
      <main className="pb-20">
        <Article post={post} siteUrl={env.siteUrl} />
      </main>
    </>
  );
}
