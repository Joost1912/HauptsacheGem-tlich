import "server-only";
import sanitizeHtml from "sanitize-html";

/** Lässt nur die Formatierungen des Editors durch – alles andere wird entfernt. */
export function sanitizeContent(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: ["p", "h2", "h3", "ul", "ol", "li", "strong", "em", "u", "s", "a", "blockquote", "br", "hr"],
    allowedAttributes: { a: ["href", "rel", "target"] },
    allowedSchemes: ["http", "https", "mailto"],
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => {
        const href = attribs.href ?? "";
        const attrs: Record<string, string> = /^https?:\/\//i.test(href)
          ? { href, target: "_blank", rel: "sponsored nofollow noopener" }
          : { href };
        return { tagName, attribs: attrs };
      },
    },
  }).trim();
}

export function htmlToText(html: string): string {
  return sanitizeHtml(html.replace(/<\/(p|h2|h3|li|blockquote)>|<br\s*\/?>/g, "$& "), {
    allowedTags: [],
    allowedAttributes: {},
  })
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}
