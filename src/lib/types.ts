export const STATUS_LABELS = {
  new: "Neu importiert",
  draft: "Entwurf",
  in_progress: "In Bearbeitung",
  published: "Veröffentlicht",
  archived: "Archiviert",
} as const;

export type Status = keyof typeof STATUS_LABELS;

export type Category = {
  id: number;
  slug: string;
  name: string;
  description: string;
  image_url: string;
  position: number;
};

export type PostSummary = {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  cover_url: string;
  tags: string;
  status: Status;
  published_at: Date | string | null;
  updated_at: Date | string;
  category_id: number | null;
  category_name: string | null;
  category_slug: string | null;
  pin_url: string | null;
  pin_image: string | null;
  link_count: number;
};

export type ProductLink = {
  name: string;
  description: string;
  image_url: string;
  url: string;
  button_label: string;
  price: string;
};

export type GalleryImage = { url: string; alt: string };

export type Pin = {
  pin_id: string;
  title: string;
  description: string;
  image_url: string;
  pin_url: string;
  target_link: string;
  source: string;
  pinned_at: Date | string | null;
  imported_at: Date | string;
};

export type Post = PostSummary & {
  content_html: string;
  featured: boolean;
  seasonal: boolean;
  seo_title: string;
  seo_description: string;
  created_at: Date | string;
  pin: Pin | null;
  links: ProductLink[];
  images: GalleryImage[];
};

export type Product = ProductLink & {
  id: number;
  category_id: number | null;
  category_name: string | null;
  category_slug: string | null;
  visible: boolean;
  popular: boolean;
};
