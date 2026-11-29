import { z } from "zod";
import { isHttpUrl } from "@/lib/text";

const text = (max: number) => z.string().trim().max(max, `Höchstens ${max} Zeichen`);
/** Eigene Bilder (/media/…) oder leer – fremde Bild-URLs werden nicht eingebunden. */
export const imagePath = z
  .string()
  .regex(/^(\/media\/[0-9]{4}-[0-9]{2}\/[a-f0-9-]{36}\.webp)?$/, "Ungültiges Bild");
export const optionalUrl = z
  .string()
  .trim()
  .max(2000)
  .refine((v) => v === "" || isHttpUrl(v), "Der Link muss mit https:// beginnen");

export const productLinkSchema = z.object({
  name: text(160),
  description: text(600),
  image_url: imagePath,
  url: optionalUrl,
  button_label: text(40),
  price: text(40),
});

export const postSchema = z.object({
  title: text(160).min(1, "Bitte gib einen Titel ein"),
  slug: text(100),
  slugEdited: z.boolean(),
  excerpt: text(300),
  contentHtml: z.string().max(100_000, "Der Text ist zu lang"),
  coverUrl: imagePath,
  tags: text(300),
  categoryId: z.number().int().positive().nullable(),
  status: z.enum(["new", "draft", "in_progress", "published", "archived"]),
  featured: z.boolean(),
  seasonal: z.boolean(),
  seoTitle: text(80),
  seoDescription: text(200),
  links: z.array(productLinkSchema).max(100),
  images: z.array(z.object({ url: imagePath.refine(Boolean, "Ungültiges Bild"), alt: text(200) })).max(60),
});

export type PostInput = z.infer<typeof postSchema>;

export const productSchema = z.object({
  name: text(160).min(1, "Bitte gib einen Produktnamen ein"),
  description: text(600),
  image_url: imagePath,
  url: z.string().trim().max(2000).refine(isHttpUrl, "Bitte gib den Affiliate-Link mit https:// ein"),
  button_label: text(40),
  price: text(40),
  category_id: z.number().int().positive().nullable(),
  visible: z.boolean(),
  popular: z.boolean(),
});

export type ProductInput = z.infer<typeof productSchema>;

export const emailSchema = z.email("Bitte gib eine gültige E-Mail-Adresse ein").max(200);

export function zodMessages(error: z.ZodError): string[] {
  return error.issues.map((issue) => {
    const [first, index] = issue.path;
    const prefix =
      first === "links" && typeof index === "number"
        ? `Produkt ${index + 1}: `
        : first === "images" && typeof index === "number"
          ? `Bild ${index + 1}: `
          : "";
    return prefix + issue.message;
  });
}
