import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageIntro, PostListing, type SearchParams } from "@/components/site/PostListing";
import { getCategory, listProducts } from "@/lib/catalog";
import { categoryPicture } from "@/lib/pictures";
import { listTags } from "@/lib/posts";

type Props = { params: Promise<{ slug: string }>; searchParams: SearchParams };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = await getCategory((await params).slug);
  if (!category) return {};
  return {
    title: category.name,
    description: category.description,
    alternates: { canonical: `/kategorie/${category.slug}` },
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const category = await getCategory((await params).slug);
  if (!category) notFound();
  const [tags, products] = await Promise.all([
    listTags(category.slug),
    listProducts({ categorySlug: category.slug, limit: 1 }),
  ]);

  return (
    <>
      <PageIntro eyebrow="Kategorie" title={category.name} text={category.description} image={categoryPicture(category)} />
      <PostListing basePath={`/kategorie/${category.slug}`} searchParams={searchParams} categorySlug={category.slug} tags={tags} />
      {products.length > 0 && (
        <p className="container-page mt-12 text-center">
          <Link href={`/favoriten?kategorie=${category.slug}`} className="link">
            Meine Lieblingsprodukte aus „{category.name}“ ansehen
          </Link>
        </p>
      )}
    </>
  );
}
