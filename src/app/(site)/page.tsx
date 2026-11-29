import Link from "next/link";
import { EmptyState, Picture, PinWall, PostCard, PostGrid, ProductCard, SectionHeading } from "@/components/site/Cards";
import { NewsletterForm } from "@/components/site/NewsletterForm";
import { listCategories, listProducts } from "@/lib/catalog";
import { newsletterAvailable } from "@/lib/newsletter";
import { categoryPicture, HERO_PICTURE, MOOD_PICTURES } from "@/lib/pictures";
import { listPublished } from "@/lib/posts";
import { getSettings } from "@/lib/settings";

export default async function HomePage() {
  const [settings, categories, featured, latest, pins, favorites, seasonal, gifts] = await Promise.all([
    getSettings(),
    listCategories(),
    listPublished({ featured: true, limit: 1 }),
    listPublished({ limit: 7 }),
    listPublished({ fromPinterest: true, limit: 8 }),
    listProducts({ popular: true, limit: 4 }),
    listPublished({ seasonal: true, limit: 3 }),
    listPublished({ categorySlug: "geschenkideen", limit: 3 }),
  ]);

  const lead = featured[0] ?? latest[0];
  const recent = latest.filter((p) => p.id !== lead?.id).slice(0, 6);

  return (
    <>
      {/* Hero */}
      <section className="container-page grid items-center gap-10 py-8 lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:py-14">
        <div className="fade-in order-2 lg:order-1">
          <p className="eyebrow">Willkommen</p>
          <h1 className="mt-4 text-5xl leading-[1.05] sm:text-6xl lg:text-7xl">{settings.hero_title}</h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-cocoa">{settings.hero_text}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/blog" className="btn-primary">Ins Magazin stöbern</Link>
            <Link href="/favoriten" className="btn-outline">Meine Lieblingsprodukte</Link>
          </div>
        </div>
        <div className="order-1 overflow-hidden rounded-t-[12rem] rounded-b-3xl lg:order-2">
          <Picture src={settings.hero_image || HERO_PICTURE} alt="Gemütlich dekoriertes Zuhause" eager className="aspect-square w-full lg:aspect-[5/6]" />
        </div>
      </section>

      {/* Bilderband */}
      <a href={settings.pinterest_profile} target="_blank" rel="noopener noreferrer" aria-label="Mehr Inspirationen auf Pinterest" className="container-page group block">
        <span className="grid grid-cols-3 gap-3 md:grid-cols-5 md:gap-4">
          {MOOD_PICTURES.map((src, i) => (
            <span key={src} className={`overflow-hidden rounded-2xl ${i > 2 ? "hidden md:block" : ""} ${i % 2 ? "md:mt-8" : "md:mb-8"}`}>
              <Picture src={src} alt="" className="aspect-[3/4] w-full transition-transform duration-700 group-hover:scale-[1.03]" />
            </span>
          ))}
        </span>
        <span className="link mt-3 block text-center text-sm">Mehr Inspirationen auf Pinterest</span>
      </a>

      {/* Aktuelle Beiträge */}
      <section className="container-page mt-14">
        <SectionHeading eyebrow="Frisch im Magazin" title="Aktuelle Beiträge" href={lead ? "/blog" : undefined} />
        {lead && recent.length === 0 ? (
          <PostCard post={lead} wide />
        ) : lead ? (
          <div className="grid gap-10 lg:grid-cols-[1fr_1.35fr]">
            <PostCard post={lead} large />
            <div className="grid content-start gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {recent.map((post) => <PostCard key={post.id} post={post} />)}
            </div>
          </div>
        ) : (
          <EmptyState title="Hier wird gerade eingerichtet">
            Die ersten Beiträge erscheinen bald. Bis dahin findest du viele Ideen auf{" "}
            <a href={settings.pinterest_profile} className="link" target="_blank" rel="noopener noreferrer">Pinterest</a>.
          </EmptyState>
        )}
      </section>

      {pins.length > 0 && (
        <section className="container-page mt-24">
          <SectionHeading eyebrow="Von Pinterest ins Magazin" title="Neueste Pinterest-Inspirationen" />
          <PinWall posts={pins} />
        </section>
      )}

      {/* Kategorien */}
      <section className="mt-24 bg-beige/60 py-16">
        <div className="container-page">
          <SectionHeading eyebrow="Worauf hast du Lust?" title="Kategorien" />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((c, i) => (
              <li key={c.id} className={i === 0 ? "sm:col-span-2" : ""}>
                <Link href={`/kategorie/${c.slug}`} className="group relative flex h-full min-h-72 flex-col justify-end overflow-hidden rounded-3xl bg-paper p-6 transition-shadow hover:shadow-soft">
                  {categoryPicture(c) && (
                    <>
                      <Picture src={categoryPicture(c)} alt="" className={`absolute inset-0 size-full ${["selfcare-beauty", "schwangerschaft-geburt"].includes(c.slug) && !c.image_url ? "object-top" : ""} transition-transform duration-700 group-hover:scale-105`} />
                      <span className="absolute inset-0 bg-gradient-to-t from-brown/90 via-brown/45 to-transparent" />
                    </>
                  )}
                  <span className={`relative ${categoryPicture(c) ? "text-cream" : ""}`}>
                    <span className={`font-serif text-sm italic ${categoryPicture(c) ? "text-rose" : "text-clay"}`}>{String(i + 1).padStart(2, "0")}</span>
                    <span className="mt-1 block font-serif text-2xl leading-tight">{c.name}</span>
                    <span className={`mt-2 block text-sm ${categoryPicture(c) ? "text-sand" : "text-cocoa"}`}>{c.description}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {favorites.length > 0 && (
        <section className="container-page mt-24">
          <SectionHeading eyebrow="Beliebt" title="Meine Produktfavoriten" href="/favoriten" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {favorites.map((p) => <ProductCard key={p.id} product={p} category={p.category_name} />)}
          </div>
          <p className="mt-4 text-xs text-cocoa">* Affiliate-Link – mehr dazu in den <Link href="/affiliate-hinweise" className="underline">Affiliate-Hinweisen</Link>.</p>
        </section>
      )}

      {seasonal.length > 0 && (
        <section className="container-page mt-24">
          <SectionHeading eyebrow="Passend zur Jahreszeit" title="Saisonale Empfehlungen" href="/kategorie/saisonale-ideen" />
          <PostGrid posts={seasonal} />
        </section>
      )}

      {gifts.length > 0 && (
        <section className="container-page mt-24">
          <SectionHeading eyebrow="Freude schenken" title="Geschenkideen" href="/kategorie/geschenkideen" />
          <PostGrid posts={gifts} />
        </section>
      )}

      {/* Über + Newsletter */}
      <section className="container-page mt-24 grid gap-6 lg:grid-cols-2">
        <div className="panel">
          <Picture src={settings.about_image || "/logo.webp"} alt="" className={settings.about_image ? "mb-6 aspect-[3/2] w-full rounded-2xl" : "mb-6 size-36 rounded-full"} />
          <p className="eyebrow">Wer hier schreibt</p>
          <h2 className="mt-2 text-3xl">{settings.about_title}</h2>
          <p className="mt-4 whitespace-pre-line leading-relaxed text-cocoa">{settings.about_text}</p>
          <a href={settings.pinterest_profile} target="_blank" rel="noopener noreferrer" className="btn-outline mt-6">Zu meinem Pinterest</a>
        </div>
        <div id="newsletter" className="rounded-3xl bg-blush p-6 sm:p-9">
          <p className="eyebrow">Newsletter</p>
          <h2 className="mt-2 text-3xl sm:text-4xl">Gemütliche Post für dich</h2>
          {newsletterAvailable() ? (
            <>
              <p className="mt-4 text-cocoa">Neue Ideen und Lieblingsstücke direkt in dein Postfach.</p>
              <NewsletterForm />
            </>
          ) : (
            <>
              <p className="mt-4 text-cocoa">Der Newsletter ist noch in Vorbereitung. Neue Ideen siehst du zuerst auf Pinterest.</p>
              <a href={settings.pinterest_profile} target="_blank" rel="noopener noreferrer" className="btn-dark mt-6">Auf Pinterest folgen</a>
            </>
          )}
        </div>
      </section>
    </>
  );
}
