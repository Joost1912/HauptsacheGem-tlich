import { deleteCategoryAction, saveCategoryAction } from "@/app/admin/actions";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/admin/Forms";
import { ImageField } from "@/components/admin/ImageUpload";
import { PageTitle } from "@/components/admin/Ui";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import type { Category } from "@/lib/types";

type Row = Category & { posts: number; products: number };

function Fields({ category, position }: { category?: Row; position: number }) {
  const key = category?.id ?? "neu";
  return (
    <div className="space-y-4">
      {category && <input type="hidden" name="id" value={category.id} />}
      <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
        <div>
          <label htmlFor={`name-${key}`} className="label">Name</label>
          <input id={`name-${key}`} name="name" required maxLength={60} defaultValue={category?.name} className="input" />
        </div>
        <div>
          <label htmlFor={`pos-${key}`} className="label">Reihenfolge</label>
          <input id={`pos-${key}`} name="position" type="number" min={0} max={999} defaultValue={category?.position ?? position} className="input" />
        </div>
      </div>
      <div>
        <label htmlFor={`desc-${key}`} className="label">Beschreibung</label>
        <textarea id={`desc-${key}`} name="description" rows={2} maxLength={300} defaultValue={category?.description} className="input" />
      </div>
      <div>
        <span className="label">Bild für die Startseite (optional)</span>
        <ImageField name="image_url" defaultValue={category?.image_url} />
      </div>
    </div>
  );
}

export default async function CategoriesPage() {
  await requireAdmin();
  const categories = await query<Row>(
    `SELECT c.*, (SELECT count(*)::int FROM posts p WHERE p.category_id = c.id) AS posts,
            (SELECT count(*)::int FROM products x WHERE x.category_id = c.id) AS products
     FROM categories c ORDER BY position, name`,
  );

  return (
    <>
      <PageTitle title="Kategorien" text="Namen, Texte und Bilder anpassen. Eine Kategorie lässt sich nur löschen, wenn sie leer ist." />
      <div className="space-y-3">
        {categories.map((c) => (
          <details key={c.id} className="panel">
            <summary className="cursor-pointer">
              <span className="font-serif text-xl">{c.name}</span>{" "}
              <span className="text-sm text-cocoa">· {c.posts} Beiträge · {c.products} Produkte</span>
            </summary>
            <ActionForm action={saveCategoryAction} className="mt-5">
              <Fields category={c} position={c.position} />
              <SubmitButton className="btn-primary mt-4">Speichern</SubmitButton>
            </ActionForm>
            {c.posts === 0 && c.products === 0 && (
              <form action={deleteCategoryAction} className="mt-2">
                <input type="hidden" name="id" value={c.id} />
                <ConfirmButton question={`Kategorie „${c.name}“ löschen?`}>Kategorie löschen</ConfirmButton>
              </form>
            )}
          </details>
        ))}
        <details className="panel">
          <summary className="cursor-pointer font-semibold text-clay">+ Neue Kategorie</summary>
          <ActionForm action={saveCategoryAction} className="mt-5">
            <Fields position={categories.length} />
            <SubmitButton className="btn-primary mt-4">Kategorie anlegen</SubmitButton>
          </ActionForm>
        </details>
      </div>
    </>
  );
}
