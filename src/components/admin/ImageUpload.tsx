"use client";
/* eslint-disable @next/next/no-img-element */

import { useId, useState } from "react";
import { uploadImageAction } from "@/app/admin/actions";

const MAX_DIRECT = 2.5 * 1024 * 1024;

/** Große Handyfotos werden schon im Browser verkleinert – das spart Wartezeit. */
async function prepare(file: File): Promise<File> {
  if (file.size <= MAX_DIRECT && ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) return file;
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.86));
  if (!blob) throw new Error("Umwandlung fehlgeschlagen");
  return new File([blob], "bild.jpg", { type: "image/jpeg" });
}

export async function uploadFile(file: File): Promise<{ url?: string; error?: string }> {
  try {
    const form = new FormData();
    form.set("file", await prepare(file));
    return await uploadImageAction(form);
  } catch {
    return { error: `„${file.name}“ konnte nicht geladen werden. Bitte als JPG oder PNG speichern.` };
  }
}

export function UploadButton({ label, multiple, onUploaded, className = "btn-outline" }: {
  label: string;
  multiple?: boolean;
  onUploaded: (url: string) => void;
  className?: string;
}) {
  const inputId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handle(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const files = [...(input.files ?? [])];
    setBusy(true);
    setError("");
    for (const file of files) {
      const result = await uploadFile(file);
      if (result.url) onUploaded(result.url);
      else setError(result.error ?? "Hochladen fehlgeschlagen.");
    }
    input.value = "";
    setBusy(false);
  }

  return (
    <div>
      <label htmlFor={inputId} className={`${className} cursor-pointer focus-within:ring-2 focus-within:ring-clay`}>
        {busy ? "Wird hochgeladen …" : label}
        <input id={inputId} type="file" accept="image/*" multiple={multiple} disabled={busy} onChange={handle} className="sr-only" />
      </label>
      {error && <p role="alert" className="mt-2 text-sm font-semibold text-clay-dark">{error}</p>}
    </div>
  );
}

/** Ein einzelnes Bild mit Vorschau – funktioniert in Formularen (name) oder gesteuert. */
export function ImageField({ name, value, defaultValue = "", onChange, label = "Bild hochladen", aspect = "aspect-square w-32" }: {
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (url: string) => void;
  label?: string;
  aspect?: string;
}) {
  const [own, setOwn] = useState(defaultValue);
  const current = value ?? own;
  const set = (url: string) => {
    setOwn(url);
    onChange?.(url);
  };

  return (
    <div className="flex flex-wrap items-center gap-4">
      {current ? (
        <img src={current} alt="Vorschau" className={`rounded-2xl object-cover ${aspect}`} />
      ) : (
        <div className={`flex items-center justify-center rounded-2xl border border-dashed border-sand bg-cream text-xs text-cocoa ${aspect}`}>
          Kein Bild
        </div>
      )}
      <div className="flex flex-col items-start gap-1">
        <UploadButton label={current ? "Bild ersetzen" : label} onUploaded={set} />
        {current && (
          <button type="button" onClick={() => set("")} className="btn-danger">Bild entfernen</button>
        )}
      </div>
      {name && <input type="hidden" name={name} value={current} />}
    </div>
  );
}
