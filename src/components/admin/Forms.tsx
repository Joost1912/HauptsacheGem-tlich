"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/app/admin/actions";

export function SubmitButton({ children, className = "btn-primary", busy = "Bitte warten …" }: {
  children: React.ReactNode;
  className?: string;
  busy?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? busy : children}
    </button>
  );
}

/** Formular, das die Rückmeldung der Server-Aktion anzeigt. */
export function ActionForm({ action, children, className }: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  children: React.ReactNode;
  className?: string;
}) {
  const [state, formAction] = useActionState(action, null);
  return (
    // onReset verhindern: React leert Formulare sonst nach jedem Absenden
    <form action={formAction} onReset={(e) => e.preventDefault()} className={className}>
      {children}
      {state && (
        <p role={state.ok ? "status" : "alert"} className={`mt-4 rounded-xl px-4 py-3 text-sm font-semibold ${state.ok ? "bg-beige text-sage" : "bg-blush text-clay-dark"}`}>
          {state.message}
        </p>
      )}
    </form>
  );
}

/** Fragt vor endgültigen Aktionen nach. */
export function ConfirmButton({ question, children, className = "btn-danger" }: {
  question: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button type="submit" className={className} onClick={(e) => { if (!window.confirm(question)) e.preventDefault(); }}>
      {children}
    </button>
  );
}
