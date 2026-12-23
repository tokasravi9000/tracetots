/** Search words, shared by the library search and the search box suggestions. */

/** Words that say nothing about which sheet ("free christmas worksheets for kids" → christmas). */
export const SEARCH_FILLER = new Set(
  "a an and the for of to with free kids kid children child printable printables worksheet worksheets sheet sheets activity activities".split(
    " ",
  ),
);

/**
 * The words of a search, as matched against sheet text ("contains"): filler dropped, US "color"
 * → "colour", a final "s" dropped ("pages" also finds "colouring page"; "christma" still finds
 * "Christmas", so this only ever widens the match).
 */
export function searchTerms(q: string): string[] {
  const words = q
    .toLowerCase()
    .split(/[^\p{L}\p{M}\p{N}-]+/u)
    .filter(Boolean)
    .map((w) => w.replace(/color/g, "colour"));
  const useful = words.filter((w) => !SEARCH_FILLER.has(w));
  return (useful.length ? useful : words.length ? words : [q.trim()])
    .map((w) => (w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w))
    .slice(0, 6);
}
