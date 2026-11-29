"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

type Props = { categories: { slug: string; name: string }[]; tagline: string; pinterest: string };

export function Header({ categories, tagline, pinterest }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const main = [
    { href: "/blog", label: "Magazin" },
    { href: "/favoriten", label: "Lieblingsprodukte" },
  ];
  const linkClass = (href: string) =>
    `transition-colors hover:text-clay ${pathname === href ? "text-clay" : "text-brown"}`;

  return (
    <header className="select-none border-b border-sand/70 bg-cream">
      <div className="container-page grid grid-cols-[1fr_auto] items-center gap-4 py-5 lg:grid-cols-[1fr_auto_1fr]">
        <nav aria-label="Hauptmenü" className="hidden gap-7 text-sm font-semibold lg:flex">
          {main.map((item) => (
            <Link key={item.href} href={item.href} className={linkClass(item.href)}>
              {item.label}
            </Link>
          ))}
        </nav>
        <Link href="/" className="flex items-center gap-3 lg:justify-center">
          <img src="/logo.webp" alt="" width={72} height={72} className="size-14 shrink-0 rounded-full sm:size-[4.5rem]" />
          <span className="min-w-0">
          <span className="block font-serif text-[1.35rem] italic leading-none sm:text-4xl">
            Hauptsache gemütlich
          </span>
          <span className="mt-1.5 block text-[0.62rem] font-semibold uppercase tracking-[0.12em] sm:tracking-[0.26em] text-cocoa sm:text-[0.68rem]">
            {tagline}
          </span>
          </span>
        </Link>
        <div className="hidden justify-end lg:flex">
          <a href={pinterest} target="_blank" rel="noopener noreferrer" className="btn-outline">
            Folge mir auf Pinterest
          </a>
        </div>
        <button
          type="button"
          className="btn-outline justify-self-end px-4 lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen(!open)}
        >
          {open ? "Schließen" : "Menü"}
        </button>
      </div>

      <nav aria-label="Kategorien" className="hidden border-t border-sand/60 lg:block">
        <ul className="container-page flex flex-wrap justify-center gap-x-8 gap-y-1 py-3 text-sm font-medium">
          {categories.map((c) => (
            <li key={c.slug}>
              <Link href={`/kategorie/${c.slug}`} className={linkClass(`/kategorie/${c.slug}`)}>
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {open && (
        <nav id="mobile-menu" aria-label="Menü" className="fade-in border-t border-sand/60 lg:hidden">
          <div className="container-page py-4">
            <ul className="divide-y divide-sand/60">
              {[...main, ...categories.map((c) => ({ href: `/kategorie/${c.slug}`, label: c.name }))].map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={`block py-3 font-medium ${linkClass(item.href)}`}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            <a href={pinterest} target="_blank" rel="noopener noreferrer" className="btn-dark mt-4 w-full">
              Folge mir auf Pinterest
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
