import sanitizeHtml from "sanitize-html";

/**
 * Parent Corner article content (HTML from the TinyMCE editor). Client-safe.
 * - Everything goes through sanitize-html with a short allowlist: no scripts, iframes,
 *   styles, event handlers or javascript: links, whatever is pasted into the editor.
 * - h1 becomes h2 (the page title is the only h1); h5/h6 become h4.
 * - A paragraph holding only [[worksheet:slug]], [[pack:slug]], [[workbook:slug]] or
 *   [[drawing:slug]] becomes a card (rendered by the page, not as HTML).
 */

export const EMBED_KINDS = ["worksheet", "pack", "workbook", "drawing"] as const;
export type EmbedKind = (typeof EMBED_KINDS)[number];
export type EmbedRef = { kind: EmbedKind; slug: string };
export type ArticlePart = { type: "html"; html: string } | ({ type: "embed" } & EmbedRef);

const SANITIZE: sanitizeHtml.IOptions = {
  allowedTags: ["h2", "h3", "h4", "p", "br", "hr", "strong", "b", "em", "i", "s", "del", "sub", "sup", "a", "ul", "ol", "li", "blockquote", "img", "figure", "figcaption", "table", "caption", "thead", "tbody", "tfoot", "tr", "th", "td", "code"],
  allowedAttributes: { a: ["href", "title", "target", "rel"], img: ["src", "alt", "title", "width", "height", "loading"], th: ["colspan", "rowspan", "scope"], td: ["colspan", "rowspan"], ol: ["start"] },
  allowedSchemes: ["https", "http", "mailto"],
  allowedSchemesByTag: { img: ["https", "http"] },
  allowedSchemesAppliedToAttributes: ["href", "src"],
  allowProtocolRelative: false,
  transformTags: {
    h1: "h2",
    h5: "h4",
    h6: "h4",
    b: "strong",
    i: "em",
    // Own pages open in place; other sites open in a new tab and get no ranking credit.
    a: (_tag, a): sanitizeHtml.Tag => {
      const href = a.href ?? "";
      return { tagName: "a", attribs: href.startsWith("/") ? { href } : { ...a, target: "_blank", rel: "noopener noreferrer nofollow" } };
    },
    img: (_tag, a): sanitizeHtml.Tag => ({ tagName: "img", attribs: { ...a, loading: "lazy" } }),
  },
  // Drop empty paragraphs TinyMCE leaves behind.
  exclusiveFilter: (frame) => frame.tag === "p" && !frame.text.replace(/ /g, " ").trim() && !frame.mediaChildren?.length,
};

export function sanitizeArticleHtml(html: string): string {
  return sanitizeHtml(html, SANITIZE).trim();
}

const EMBED_PARA = /<p>(?:\s|&nbsp;)*\[\[(worksheet|pack|workbook|drawing):([a-z0-9]+(?:-[a-z0-9]+)*)\]\](?:\s|&nbsp;)*<\/p>/g;

/** Splits an article into HTML chunks and card embeds, in order. */
export function articleParts(html: string): ArticlePart[] {
  const clean = sanitizeArticleHtml(html);
  const parts: ArticlePart[] = [];
  let last = 0;
  for (const m of clean.matchAll(EMBED_PARA)) {
    const before = clean.slice(last, m.index).trim();
    if (before) parts.push({ type: "html", html: before });
    parts.push({ type: "embed", kind: m[1] as EmbedKind, slug: m[2]! });
    last = m.index! + m[0].length;
  }
  const rest = clean.slice(last).trim();
  if (rest) parts.push({ type: "html", html: rest });
  return parts;
}

export const embedRefs = (html: string): EmbedRef[] =>
  articleParts(html).flatMap((p) => (p.type === "embed" ? [{ kind: p.kind, slug: p.slug }] : []));

const decode = (s: string) => s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

/** Plain text of some HTML (for word counts and SEO checks). */
export const htmlText = (html: string) => decode(html.replace(/\[\[[^\]]+\]\]/g, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

/** About 200 words a minute, at least 1. */
export function readMinutes(html: string): number {
  const words = htmlText(html).split(" ").filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

/** Lowercase-dash slug from a title ("How to hold a pencil?" → "how-to-hold-a-pencil"). */
export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
