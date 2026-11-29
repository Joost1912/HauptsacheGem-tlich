import { XMLParser } from "fast-xml-parser";

export type IncomingPin = {
  pinId: string;
  title: string;
  description: string;
  /** Bild-URLs, beste Qualität zuerst */
  imageCandidates: string[];
  pinUrl: string;
  targetLink: string;
  pinnedAt: Date | null;
};

export function pinIdFromUrl(url: string): string | null {
  return /\/pin\/(?:[^/?]*--)?(\d{5,25})(?:\/|$|\?)/.exec(url)?.[1] ?? null;
}

const ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  auml: "ä", ouml: "ö", uuml: "ü", Auml: "Ä", Ouml: "Ö", Uuml: "Ü", szlig: "ß",
  bdquo: "„", ldquo: "“", rdquo: "”", ndash: "–", mdash: "—", hellip: "…", rsquo: "’", euro: "€",
};

function decodeEntities(value: string): string {
  return value.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (match, entity: string) => {
    if (entity.startsWith("#")) {
      const code = entity[1] === "x" ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    return ENTITIES[entity] ?? match;
  });
}

/** Pinterest liefert im Feed nur kleine Vorschaubilder – zuerst größere Varianten probieren. */
export function largerVariants(url: string): string[] {
  const match = /^https:\/\/i\.pinimg\.com\/\d+x\/(.+)$/.exec(url);
  if (!match) return [url];
  return [`https://i.pinimg.com/originals/${match[1]}`, `https://i.pinimg.com/736x/${match[1]}`, url];
}

/** Liest den öffentlichen RSS-Feed eines Pinterest-Profils. */
export function parseFeed(xml: string): IncomingPin[] {
  // Entities werden selbst dekodiert (ohne DTD-Auswertung).
  const parser = new XMLParser({ processEntities: false, parseTagValue: false, trimValues: true });
  const doc = parser.parse(xml);
  if (!doc?.rss?.channel) throw new Error("Die Antwort ist kein RSS-Feed.");
  const items = [doc.rss.channel.item ?? []].flat() as Record<string, unknown>[];

  const text = (value: unknown) => {
    const raw = String(value ?? "");
    const cdata = /^<!\[CDATA\[([\s\S]*)\]\]>$/.exec(raw);
    return cdata ? cdata[1] : decodeEntities(raw);
  };

  const pins: IncomingPin[] = [];
  for (const item of items) {
    const pinId = pinIdFromUrl(text(item.link) || text(item.guid));
    if (!pinId) continue;
    const html = text(item.description);
    const image = /<img[^>]+src=["']([^"']+)["']/i.exec(html)?.[1] ?? "";
    const description = decodeEntities(html.replace(/<br\s*\/?>|<\/p>/gi, "\n").replace(/<[^>]+>/g, ""))
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    const date = new Date(text(item.pubDate));
    // Ohne eigenen Pin-Titel schreibt Pinterest die Beschreibung in das Titelfeld.
    const title = text(item.title).trim();
    const flat = (value: string) => value.replace(/\s+/g, " ").trim();
    const repeatsDescription = flat(description).startsWith(flat(title).replace(/(…|\.\.\.)$/, ""));
    pins.push({
      pinId,
      title: title.length > 60 && repeatsDescription ? "" : title,
      description,
      imageCandidates: image ? largerVariants(decodeEntities(image)) : [],
      pinUrl: `https://de.pinterest.com/pin/${pinId}/`,
      targetLink: "",
      pinnedAt: Number.isNaN(date.getTime()) ? null : date,
    });
  }
  return pins;
}
