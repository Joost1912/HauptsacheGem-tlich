import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { listCategories } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [categories, settings] = await Promise.all([listCategories(), getSettings()]);
  const nav = categories.map(({ slug, name }) => ({ slug, name }));

  return (
    <>
      <a href="#inhalt" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-paper focus:p-3">
        Zum Inhalt springen
      </a>
      <Header categories={nav} tagline={settings.tagline} pinterest={settings.pinterest_profile} />
      <main id="inhalt">{children}</main>
      <Footer categories={nav} pinterest={settings.pinterest_profile} />
    </>
  );
}
