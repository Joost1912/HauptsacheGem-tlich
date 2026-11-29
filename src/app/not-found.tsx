import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-page py-28 text-center">
      <p className="eyebrow">Fehler 404</p>
      <h1 className="mt-3 text-4xl sm:text-5xl">Diese Seite gibt es nicht</h1>
      <p className="mt-4 text-cocoa">Vielleicht wurde der Beitrag verschoben oder zurückgezogen.</p>
      <Link href="/" className="btn-primary mt-8">Zur Startseite</Link>
    </div>
  );
}
