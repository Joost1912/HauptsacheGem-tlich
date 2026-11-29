"use client";

import Link from "next/link";
import { useActionState } from "react";
import { subscribeAction } from "@/app/(site)/actions";

export function NewsletterForm() {
  const [state, action, pending] = useActionState(subscribeAction, null);

  if (state?.ok) {
    return <p role="status" className="mt-6 rounded-2xl bg-paper px-5 py-4 font-medium">{state.message}</p>;
  }

  return (
    <form action={action} className="mt-6">
      <div className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="newsletter-email" className="sr-only">E-Mail-Adresse</label>
        <input id="newsletter-email" name="email" type="email" required autoComplete="email" placeholder="Deine E-Mail-Adresse" className="input rounded-full px-5" />
        {/* Honigtopf gegen Spam-Bots */}
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
        <button type="submit" disabled={pending} className="btn-dark shrink-0">
          {pending ? "Wird gesendet …" : "Anmelden"}
        </button>
      </div>
      <label className="mt-3 flex items-start gap-2.5 text-sm text-cocoa">
        <input type="checkbox" name="consent" required className="mt-1 size-4 accent-clay" />
        <span>
          Ich möchte den Newsletter erhalten und habe die{" "}
          <Link href="/datenschutz" className="underline">Datenschutzerklärung</Link> gelesen. Abmelden ist jederzeit möglich.
        </span>
      </label>
      {state && !state.ok && <p role="alert" className="mt-3 text-sm font-semibold text-clay-dark">{state.message}</p>}
    </form>
  );
}
