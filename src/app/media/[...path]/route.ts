import { readImage } from "@/lib/storage";

export async function GET(_: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const data = await readImage((await params).path.join("/"));
  if (!data) return new Response("Nicht gefunden", { status: 404 });
  return new Response(data as Uint8Array<ArrayBuffer>, {
    headers: {
      "Content-Type": "image/webp",
      // Dateinamen sind eindeutig – darf dauerhaft (auch vom CDN) zwischengespeichert werden
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
    },
  });
}
