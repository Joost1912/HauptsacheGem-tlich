import "server-only";
import path from "node:path";

const isProd = process.env.NODE_ENV === "production";

export const env = {
  isProd,
  siteUrl: (
    process.env.SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000")
  ).replace(/\/+$/, ""),
  databaseUrl: process.env.DATABASE_URL || "",
  dataDir: path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.DATA_DIR || "data"),
  supabaseUrl: (process.env.SUPABASE_URL || "").replace(/\/+$/, ""),
  supabaseKey: process.env.SUPABASE_SERVICE_ROLE_KEY || "",
  supabaseBucket: process.env.SUPABASE_BUCKET || "media",
  setupToken: process.env.SETUP_TOKEN || "",
  appSecret: process.env.APP_SECRET || "",
  cronSecret: process.env.CRON_SECRET || "",
  pinterestClientId: process.env.PINTEREST_CLIENT_ID || "",
  pinterestClientSecret: process.env.PINTEREST_CLIENT_SECRET || "",
  webhookSecret: process.env.PINTEREST_WEBHOOK_SECRET || "",
  brevoApiKey: process.env.BREVO_API_KEY || "",
  newsletterFrom: process.env.NEWSLETTER_FROM_EMAIL || "",
};
