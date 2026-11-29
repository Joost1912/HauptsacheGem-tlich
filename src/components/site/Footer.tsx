import Link from "next/link";

type Props = { categories: { slug: string; name: string }[]; pinterest: string };

export function Footer({ categories, pinterest }: Props) {
  const legal = [
    ["/impressum", "Impressum"],
    ["/datenschutz", "Datenschutzerklärung"],
    ["/affiliate-hinweise", "Affiliate-Hinweise"],
    ["/kontakt", "Kontakt"],
    ["/cookie-einstellungen", "Cookie-Einstellungen"],
  ];
  return (
    <footer className="mt-24 bg-brown text-cream">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <img src="/logo.webp" alt="" width={96} height={96} loading="lazy" className="mb-4 size-24 rounded-full" />
          <p className="font-serif text-3xl italic">Hauptsache gemütlich</p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-sand">
            Ideen für Zuhause &amp; Familie. Mit * oder „Anzeige“ gekennzeichnete Links sind Affiliate-Links: Kaufst
            du darüber ein, erhalte ich eine kleine Provision – für dich ändert sich am Preis nichts.
          </p>
          <a href={pinterest} target="_blank" rel="noopener noreferrer" className="btn mt-5 bg-cream text-brown hover:bg-rose">
            Pinterest-Profil ansehen
          </a>
        </div>
        <nav aria-label="Kategorien im Fußbereich">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-rose">Entdecken</p>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link href="/blog" className="hover:underline">Alle Beiträge</Link></li>
            {categories.map((c) => (
              <li key={c.slug}>
                <Link href={`/kategorie/${c.slug}`} className="hover:underline">{c.name}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Rechtliches">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-rose">Rechtliches</p>
          <ul className="mt-4 space-y-2 text-sm">
            {legal.map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="hover:underline">{label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/10">
        <p className="container-page py-5 text-xs text-sand">
          © {new Date().getFullYear()} Hauptsache gemütlich
        </p>
      </div>
    </footer>
  );
}
