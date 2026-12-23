/**
 * Page suggestions for the search box: activities, types of sheet, ages, makers, maths and
 * festival pages. Pure functions (no database): the route passes the taxonomy in.
 */
import { FESTIVALS } from "@/config/festivals";
import { MATHS_TOPICS } from "@/config/maths-pages";
import { AGE_NAV, MAKE_NAV } from "@/lib/content/nav";
import { SEARCH_FILLER } from "./terms";

export type SearchPage = {
  href: string;
  label: string;
  /** Grey second line ("Activity", "Make a sheet"). */
  sub: string;
  /** Extra words people search with that are not in the label. */
  words?: string;
};

type Taxonomy = {
  categories: { slug: string; name: string; description: string }[];
  sections: { slug: string; name: string; language: string; categorySlug: string }[];
};

/** Lower case, US "color" = UK "colour", punctuation to spaces. */
export const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/colou?r/g, "color")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export function buildPageIndex(t: Taxonomy, options: { hindi: boolean }): SearchPage[] {
  const categoryName = (slug: string) => t.categories.find((c) => c.slug === slug)?.name ?? "Worksheets";
  return [
    ...FESTIVALS.flatMap((f) => [
      {
        href: `/festivals/${f.slug}`,
        label: f.home.heading,
        sub: "Festival",
        words: `${f.h1} ${f.keywords.join(" ")}`,
      },
      // Collections only by their own name ("christmas colouring"); "snowman" alone finds the hub.
      ...f.collections.map((c) => ({ href: `/festivals/${f.slug}/${c.slug}`, label: c.h1, sub: f.name })),
    ]),
    ...t.categories.map((c) => ({
      href: c.slug === "skills" ? "/skills/fine-motor" : `/worksheets/${c.slug}`,
      label: c.name,
      sub: "Activity",
      words: c.description,
    })),
    ...t.sections
      .filter((s) => s.language === "en" && !FESTIVALS.some((f) => s.slug.startsWith(`${f.slug}-`)))
      .map((s) => ({
        href: s.categorySlug === "skills" ? `/skills/${s.slug}` : `/worksheets/${s.categorySlug}/${s.slug}`,
        label: s.name,
        sub: categoryName(s.categorySlug),
      })),
    ...AGE_NAV.map((a) => ({
      href: a.href,
      label: `Worksheets for ${a.label.toLowerCase()}`,
      sub: a.sub,
      words: a.sub,
    })),
    ...MAKE_NAV.map((m) => ({ href: m.href, label: m.label, sub: "Make a sheet", words: `${m.sub} maker generator` })),
    { href: "/maths", label: "Maths worksheets", sub: "Nursery to Class 5", words: "math worksheets answers" },
    ...MATHS_TOPICS.map((m) => ({ href: `/maths/${m.slug}`, label: m.h1, sub: "Maths", words: "math" })),
    { href: "/how-to-draw", label: "How to Draw", sub: "Step-by-step drawing", words: "drawing steps" },
    { href: "/workbooks", label: "Workbooks", sub: "Ready-made printable books", words: "book" },
    { href: "/new", label: "New sheets", sub: "The latest sheets", words: "latest" },
    { href: "/parents", label: "Parent Corner", sub: "Ideas for learning at home", words: "articles tips" },
    ...(options.hindi
      ? [{ href: "/hindi", label: "Hindi worksheets", sub: "हिंदी", words: "swar vyanjan matra barakhadi" }]
      : []),
  ];
}

/**
 * Pages whose words start with every word of the search ("col pag" → Colouring pages).
 * Best first: label starts with the search, then all words in the label, then extra words only.
 */
export function matchPages(q: string, pages: SearchPage[], limit = 4): SearchPage[] {
  const query = normalize(q);
  if (query.length < 2) return [];
  const words = query.split(" ");
  const useful = words.filter((w) => !SEARCH_FILLER.has(w));
  const tokens = useful.length ? useful : words;
  const hits: { page: SearchPage; score: number }[] = [];
  for (const page of pages) {
    const label = normalize(page.label);
    const labelWords = label.split(" ");
    const allWords = labelWords.concat(normalize(page.words ?? "").split(" "));
    const has = (words: string[]) => tokens.every((t) => words.some((w) => w.startsWith(t)));
    if (!has(allWords)) continue;
    hits.push({ page, score: label.startsWith(query) ? 3 : has(labelWords) ? 2 : 1 });
  }
  const seen = new Set<string>();
  return hits
    .sort((a, b) => b.score - a.score || a.page.label.length - b.page.label.length)
    .map((h) => h.page)
    .filter((p) => !seen.has(p.href) && seen.add(p.href))
    .slice(0, limit);
}
