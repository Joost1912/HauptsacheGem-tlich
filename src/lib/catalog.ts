import "server-only";
import { cache } from "react";
import { query, queryOne } from "@/lib/db";
import type { ProductInput } from "@/lib/validation";
import type { Category, Product } from "@/lib/types";

export const listCategories = cache(() =>
  query<Category>("SELECT * FROM categories ORDER BY position, name"),
);

export const getCategory = (slug: string) =>
  queryOne<Category>("SELECT * FROM categories WHERE slug = $1", [slug]);

const PRODUCT_SELECT = `SELECT p.*, c.name AS category_name, c.slug AS category_slug
  FROM products p LEFT JOIN categories c ON c.id = p.category_id`;

export async function listProducts(
  o: { all?: boolean; categorySlug?: string; popular?: boolean; limit?: number } = {},
): Promise<Product[]> {
  const where: string[] = [];
  const params: unknown[] = [];
  if (!o.all) where.push("p.visible");
  if (o.popular) where.push("p.popular");
  if (o.categorySlug) {
    params.push(o.categorySlug);
    where.push(`c.slug = $${params.length}`);
  }
  params.push(o.limit ?? 500);
  return query<Product>(
    `${PRODUCT_SELECT} ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
     ORDER BY p.popular DESC, p.created_at DESC, p.id DESC LIMIT $${params.length}`,
    params,
  );
}

export const getProduct = (id: number) => queryOne<Product>(`${PRODUCT_SELECT} WHERE p.id = $1`, [id]);

export async function saveProduct(id: number | null, p: ProductInput): Promise<void> {
  const values = [
    p.category_id, p.name, p.description, p.image_url, p.url, p.button_label, p.price, p.visible, p.popular,
  ];
  if (id) {
    await query(
      `UPDATE products SET category_id=$1, name=$2, description=$3, image_url=$4, url=$5,
         button_label=$6, price=$7, visible=$8, popular=$9 WHERE id=$10`,
      [...values, id],
    );
  } else {
    await query(
      `INSERT INTO products (category_id, name, description, image_url, url, button_label, price, visible, popular)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      values,
    );
  }
}
