/**
 * Datenbankschema (PostgreSQL). Wird beim Start automatisch angelegt.
 * Row Level Security ist überall aktiv und hat bewusst KEINE Policies:
 * So kommt über die öffentliche Supabase-REST-Schnittstelle niemand an die Daten,
 * nur der Server mit der direkten Datenbankverbindung.
 */
export const TABLES = [
  "users",
  "sessions",
  "login_attempts",
  "settings",
  "categories",
  "pinterest_pins",
  "posts",
  "images",
  "affiliate_links",
  "products",
  "subscribers",
] as const;

export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS login_attempts (
  id SERIAL PRIMARY KEY,
  key TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  position INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS pinterest_pins (
  id SERIAL PRIMARY KEY,
  pin_id TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  source_image_url TEXT NOT NULL DEFAULT '',
  pin_url TEXT NOT NULL,
  target_link TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL,
  pinned_at TIMESTAMPTZ,
  imported_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS posts (
  id SERIAL PRIMARY KEY,
  pin_ref INTEGER UNIQUE REFERENCES pinterest_pins(id) ON DELETE SET NULL,
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  excerpt TEXT NOT NULL DEFAULT '',
  content_html TEXT NOT NULL DEFAULT '',
  cover_url TEXT NOT NULL DEFAULT '',
  tags TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('new','draft','in_progress','published','archived')),
  featured BOOLEAN NOT NULL DEFAULT false,
  seasonal BOOLEAN NOT NULL DEFAULT false,
  seo_title TEXT NOT NULL DEFAULT '',
  seo_description TEXT NOT NULL DEFAULT '',
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS posts_status_idx ON posts(status, published_at DESC);

CREATE TABLE IF NOT EXISTS images (
  id SERIAL PRIMARY KEY,
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  alt TEXT NOT NULL DEFAULT '',
  position INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS affiliate_links (
  id SERIAL PRIMARY KEY,
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  position INTEGER NOT NULL DEFAULT 0,
  name TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL DEFAULT '',
  button_label TEXT NOT NULL DEFAULT '',
  price TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL,
  button_label TEXT NOT NULL DEFAULT '',
  price TEXT NOT NULL DEFAULT '',
  visible BOOLEAN NOT NULL DEFAULT true,
  popular BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS subscribers (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  token TEXT NOT NULL UNIQUE,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  confirmed_at TIMESTAMPTZ
);

${TABLES.map((t) => `ALTER TABLE ${t} ENABLE ROW LEVEL SECURITY;`).join("\n")}
`;

export const DEFAULT_CATEGORIES = [
  ["wohnen-dekoration", "Wohnen & Dekoration", "Kleine Veränderungen, die aus vier Wänden ein Zuhause machen."],
  ["baby-familie", "Baby & Familie", "Ideen für den Familienalltag – vom ersten Lächeln bis zum Sonntagsfrühstück."],
  ["schwangerschaft-geburt", "Schwangerschaft & Geburt", "Liebevolle Begleiter für die Zeit des Wartens und Ankommens."],
  ["geschenkideen", "Geschenkideen", "Geschenke, die von Herzen kommen und wirklich Freude machen."],
  ["kueche-backen", "Küche & Backen", "Schöne Helfer und süße Ideen für Herd und Backofen."],
  ["selfcare-beauty", "Selfcare & Beauty", "Kleine Auszeiten und Pflege, die einfach guttut."],
  ["saisonale-ideen", "Saisonale Ideen", "Von Frühlingsfrische bis Adventszauber – passend zur Jahreszeit."],
] as const;
