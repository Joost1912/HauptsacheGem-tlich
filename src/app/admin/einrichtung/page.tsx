import { redirect } from "next/navigation";
import { setupAction } from "@/app/admin/actions";
import { ActionForm, SubmitButton } from "@/components/admin/Forms";
import { hasAdmin, MIN_PASSWORD } from "@/lib/auth";
import { env } from "@/lib/env";

export default async function SetupPage() {
  if (await hasAdmin()) redirect("/admin/login");
  return (
    <main className="mx-auto max-w-md px-5 py-16">
      <img src="/logo.webp" alt="" width={112} height={112} className="mx-auto mb-4 size-28 rounded-full" />
      <p className="text-center font-serif text-3xl italic">Hauptsache gemütlich</p>
      <div className="panel mt-8">
        <h1 className="text-2xl">Einmalige Einrichtung</h1>
        <p className="hint">Lege dein Konto an. Danach kann sich niemand sonst mehr registrieren.</p>
        <ActionForm action={setupAction} className="mt-5 space-y-4">
          {env.setupToken && (
            <div>
              <label htmlFor="token" className="label">Einrichtungs-Code (SETUP_TOKEN)</label>
              <input id="token" name="token" type="password" required autoComplete="off" className="input" />
            </div>
          )}
          <div>
            <label htmlFor="email" className="label">E-Mail</label>
            <input id="email" name="email" type="email" required autoComplete="username" className="input" />
          </div>
          <div>
            <label htmlFor="password" className="label">Passwort (mindestens {MIN_PASSWORD} Zeichen)</label>
            <input id="password" name="password" type="password" required minLength={MIN_PASSWORD} autoComplete="new-password" className="input" />
          </div>
          <div>
            <label htmlFor="password2" className="label">Passwort wiederholen</label>
            <input id="password2" name="password2" type="password" required autoComplete="new-password" className="input" />
          </div>
          <SubmitButton className="btn-primary w-full">Konto anlegen</SubmitButton>
        </ActionForm>
      </div>
    </main>
  );
}
