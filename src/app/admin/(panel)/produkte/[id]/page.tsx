import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteProductAction, saveProductAction } from "@/app/admin/actions";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/admin/Forms";
import { ImageField } from "@/components/admin/ImageUpload";
import { PageTitle } from "@/components/admin/Ui";
import { requireAdmin } from "@/lib/auth";
import { getProduct, listCategories } from "@/lib/catalog";

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const product = /^\d{1,9}$/.test(id) ? await getProduct(Number(id)) : null;
  if (!product && id !== "neu") notFound();
  const categories = await listCategories();

  return (
    <>
      <Link href="/admin/produkte" className="link text-sm">← Zurück zu den Produkten</Link>
      <div className="mt-3">
        <PageTitle title={product ? "Produkt bearbeiten" : "Neues Produkt"} />
      </div>
      <ActionForm action={saveProductAction} className="panel space-y-5">
        {product && <input type="hidden" name="id" value={product.id} />}
        <div>
          <span className="label">Produktbild</span>
          <ImageField name="image_url" defaultValue={product?.image_url} />
        </div>
        <div>
          <label htmlFor="name" className="label">Produktname</label>
          <input id="name" name="name" required maxLength={160} defaultValue={product?.name} className="input" />
        </div>
        <div>
          <label htmlFor="description" className="label">Kurze Beschreibung</label>
          <textarea id="description" name="description" rows={3} maxLength={600} defaultValue={product?.description} className="input" />
        </div>
        <div>
          <label htmlFor="url" className="label">Affiliate-Link</label>
          <input id="url" name="url" type="url" required placeholder="https://…" defaultValue={product?.url} className="input" />
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          <div>
            <label htmlFor="button_label" className="label">Button-Beschriftung</label>
            <input id="button_label" name="button_label" maxLength={40} defaultValue={product?.button_label ?? "Zum Shop"} className="input" />
          </div>
          <div>
            <label htmlFor="price" className="label">Preis (optional)</label>
            <input id="price" name="price" maxLength={40} defaultValue={product?.price} className="input" />
          </div>
          <div>
            <label htmlFor="category_id" className="label">Kategorie</label>
            <select id="category_id" name="category_id" defaultValue={product?.category_id ?? ""} className="input">
              <option value="">Ohne Kategorie</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>
        <div className="space-y-2">
          <label className="flex items-center gap-3">
            <input type="checkbox" name="visible" defaultChecked={product?.visible ?? true} className="size-5 accent-clay" />
            <span>Öffentlich anzeigen</span>
          </label>
          <label className="flex items-center gap-3">
            <input type="checkbox" name="popular" defaultChecked={product?.popular} className="size-5 accent-clay" />
            <span>Als beliebten Favoriten auf der Startseite zeigen</span>
          </label>
        </div>
        <SubmitButton busy="Wird gespeichert …">Produkt speichern</SubmitButton>
      </ActionForm>
      {product && (
        <form action={deleteProductAction} className="mt-6 text-center">
          <input type="hidden" name="id" value={product.id} />
          <ConfirmButton question={`„${product.name}“ endgültig löschen?`}>Produkt löschen</ConfirmButton>
        </form>
      )}
    </>
  );
}
