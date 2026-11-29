import { redirect } from "next/navigation";
import { loginAction } from "@/app/admin/actions";
import { ActionForm, SubmitButton } from "@/components/admin/Forms";
import { getUser, hasAdmin } from "@/lib/auth";

export default async function LoginPage() {
  if (!(await hasAdmin())) redirect("/admin/einrichtung");
  if (await getUser()) redirect("/admin");
  return (
    <main className="mx-auto max-w-md px-5 py-20">
      <img src="/logo.webp" alt="" width={112} height={112} className="mx-auto mb-4 size-28 rounded-full" />
      <p className="text-center font-serif text-3xl italic">Hauptsache gemütlich</p>
      <div className="panel mt-8">
        <h1 className="text-2xl">Anmelden</h1>
        <ActionForm action={loginAction} className="mt-5 space-y-4">
          <div>
            <label htmlFor="email" className="label">E-Mail</label>
            <input id="email" name="email" type="email" required autoComplete="username" className="input" />
          </div>
          <div>
            <label htmlFor="password" className="label">Passwort</label>
            <input id="password" name="password" type="password" required autoComplete="current-password" className="input" />
          </div>
          <SubmitButton className="btn-primary w-full">Anmelden</SubmitButton>
        </ActionForm>
      </div>
    </main>
  );
}
