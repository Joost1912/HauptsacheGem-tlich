"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { logoutAction } from "@/app/admin/actions";

const ITEMS = [
  ["/admin", "Dashboard"],
  ["/admin/entwuerfe", "Pinterest-Entwürfe"],
  ["/admin/beitraege", "Beiträge"],
  ["/admin/produkte", "Produkte"],
  ["/admin/kategorien", "Kategorien"],
  ["/admin/pinterest", "Pinterest-Verbindung"],
  ["/admin/einstellungen", "Einstellungen"],
];

export function AdminNav({ openDrafts }: { openDrafts: number }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  return (
    <aside className="border-b border-sand bg-paper lg:fixed lg:inset-y-0 lg:w-64 lg:overflow-y-auto lg:border-b-0 lg:border-r">
      <div className="flex items-center justify-between p-4 lg:block lg:p-6">
        <Link href="/admin" className="font-serif text-xl italic">Hauptsache gemütlich</Link>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="btn-outline lg:hidden">
          {open ? "Schließen" : "Menü"}
        </button>
      </div>
      <nav aria-label="Verwaltung" className={`${open ? "block" : "hidden"} px-3 pb-5 lg:block`}>
        <ul className="space-y-1">
          {ITEMS.map(([href, label]) => {
            const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center justify-between rounded-xl px-4 py-2.5 font-medium ${active ? "bg-brown text-cream" : "hover:bg-beige"}`}
                >
                  {label}
                  {href === "/admin/entwuerfe" && openDrafts > 0 && (
                    <span className="rounded-full bg-clay px-2 py-0.5 text-xs font-bold text-white">{openDrafts}</span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="mt-5 border-t border-sand pt-4">
          <Link href="/" target="_blank" className="block rounded-xl px-4 py-2.5 hover:bg-beige">Website ansehen</Link>
          <form action={logoutAction}>
            <button type="submit" className="block w-full rounded-xl px-4 py-2.5 text-left hover:bg-beige">Abmelden</button>
          </form>
        </div>
      </nav>
    </aside>
  );
}
