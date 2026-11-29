import Link from "next/link";
import { notFound } from "next/navigation";
import { deletePostAction } from "@/app/admin/actions";
import { ConfirmButton } from "@/components/admin/Forms";
import { PostEditor } from "@/components/admin/PostEditor";
import { PageTitle, StatusBadge } from "@/components/admin/Ui";
import { requireAdmin } from "@/lib/auth";
import { listCategories, listProducts } from "@/lib/catalog";
import { getPostById } from "@/lib/posts";
import { formatDateTime } from "@/lib/text";

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const postId = Number((await params).id);
  if (!Number.isInteger(postId) || postId <= 0 || postId > 2_000_000_000) notFound();
  const post = await getPostById(postId);
  if (!post) notFound();
  const [categories, products] = await Promise.all([listCategories(), listProducts({ all: true })]);
  const back = post.status === "published" || !post.pin ? "beitraege" : "entwuerfe";

  return (
    <>
      <Link href={`/admin/${back}`} className="link text-sm">← Zurück zur Liste</Link>
      <div className="mt-3">
        <PageTitle title={post.pin && post.status !== "published" ? "Entwurf bearbeiten" : "Beitrag bearbeiten"}>
          <StatusBadge status={post.status} />
        </PageTitle>
      </div>

      <PostEditor
        key={post.id}
        postId={post.id}
        publishedAt={Boolean(post.published_at)}
        categories={categories}
        favorites={products.map(({ name, description, image_url, url, button_label, price }) => ({
          name, description, image_url, url, button_label, price,
        }))}
        pin={
          post.pin && {
            title: post.pin.title,
            description: post.pin.description,
            image: post.pin.image_url,
            url: post.pin.pin_url,
            target: /^https?:\/\//.test(post.pin.target_link) ? post.pin.target_link : "",
            imported: formatDateTime(post.pin.imported_at),
          }
        }
        initial={{
          title: post.title,
          slug: post.slug,
          slugEdited: false,
          excerpt: post.excerpt,
          contentHtml: post.content_html,
          coverUrl: post.cover_url,
          tags: post.tags.split(",").filter(Boolean).join(", "),
          categoryId: post.category_id,
          status: post.status,
          featured: post.featured,
          seasonal: post.seasonal,
          seoTitle: post.seo_title,
          seoDescription: post.seo_description,
          links: post.links,
          images: post.images,
        }}
      />

      <form action={deletePostAction} className="-mt-36 mb-44 text-center sm:-mt-24 sm:mb-32">
        <input type="hidden" name="id" value={post.id} />
        <input type="hidden" name="zurueck" value={back} />
        <ConfirmButton question="Diesen Beitrag endgültig löschen? Das lässt sich nicht rückgängig machen.">
          Beitrag endgültig löschen
        </ConfirmButton>
      </form>
    </>
  );
}
