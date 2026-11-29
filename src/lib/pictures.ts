/**
 * Mitgelieferte Bilder (Ausschnitte aus eigenen Pins). Sie gelten nur, solange im
 * Admin-Bereich kein eigenes Bild hochgeladen wurde.
 */
export const HERO_PICTURE = "/bilder/hero.webp";

const CATEGORY_SLUGS = new Set([
  "wohnen-dekoration", "baby-familie", "schwangerschaft-geburt", "geschenkideen",
  "kueche-backen", "selfcare-beauty", "saisonale-ideen",
]);

export function categoryPicture(category: { slug: string; image_url: string }): string {
  return category.image_url || (CATEGORY_SLUGS.has(category.slug) ? `/bilder/${category.slug}.webp` : "");
}

export const MOOD_PICTURES = [
  "/bilder/fussmatte.webp", "/bilder/saisonale-ideen.webp", "/bilder/hero.webp",
  "/bilder/hundebett.webp", "/bilder/kueche-backen.webp",
];
