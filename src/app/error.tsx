"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="container-page py-28 text-center">
      <h1 className="text-4xl">Da ist etwas schiefgelaufen</h1>
      <p className="mt-4 text-cocoa">Bitte versuche es noch einmal.</p>
      <button type="button" onClick={reset} className="btn-primary mt-8">Erneut versuchen</button>
    </div>
  );
}
