import { htmlText } from "./content";

/** Search (SEO) helpers for Parent Corner. Client-safe; used by the editor and the page metadata. */

export const SEO_TITLE_MAX = 60;
export const SEO_DESCRIPTION_MAX = 160;

/** The full page title Google shows: the SEO title exactly as typed, or "<title> – Parent Corner · TraceTots". */
export const seoTitleFor = (a: { title: string; seoTitle?: string | null }) => a.seoTitle?.trim() || `${a.title} – Parent Corner · TraceTots`;
/** The description Google shows. */
export const seoDescriptionFor = (a: { excerpt: string; seoDescription?: string | null }) => a.seoDescription?.trim() || a.excerpt;

/** "pencil grip, Pencil Grip ,, tracing" → ["pencil grip", "tracing"] (max 8, 60 chars each). */
export function parseKeywords(s: string): string[] {
  const out = new Map<string, string>(); // first spelling wins
  for (const k of s.split(",").map((x) => x.trim().replace(/\s+/g, " ").slice(0, 60)).filter(Boolean)) if (!out.has(k.toLowerCase())) out.set(k.toLowerCase(), k);
  return [...out.values()].slice(0, 8);
}

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const has = (text: string, kw: string) => ` ${norm(text)} `.includes(` ${norm(kw)} `);

export type KeywordCheck = { keyword: string; title: boolean; description: boolean; slug: boolean; intro: boolean; heading: boolean; count: number };

/** Where each focus keyword appears: title, description, link name, first paragraph, a heading, and how often in the text. */
export function checkKeywords(a: { title: string; seoTitle?: string | null; excerpt: string; seoDescription?: string | null; slug: string; body: string }, keywords: string[]): KeywordCheck[] {
  const firstPara = /<p>([\s\S]*?)<\/p>/.exec(a.body)?.[1] ?? "";
  const headings = [...a.body.matchAll(/<h[2-4][^>]*>([\s\S]*?)<\/h[2-4]>/g)].map((m) => htmlText(m[1]!)).join(" | ");
  const text = ` ${norm(htmlText(a.body))} `;
  return keywords.map((k) => ({
    keyword: k,
    title: has(seoTitleFor(a), k),
    description: has(seoDescriptionFor(a), k),
    slug: has(a.slug.replace(/-/g, " "), k),
    intro: has(htmlText(firstPara), k),
    heading: has(headings, k),
    count: norm(k) ? text.split(` ${norm(k)} `).length - 1 : 0,
  }));
}

/** Length advice: "ok" in the sweet spot, "short" or "long" otherwise. */
export const lengthState = (n: number, min: number, max: number) => (n < min ? "short" : n > max ? "long" : "ok");
