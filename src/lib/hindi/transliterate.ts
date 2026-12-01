/**
 * Simple Latin → Devanagari transliteration for first names ("aarav" → "आरव").
 * Client-safe, no data stored. Names are ambiguous in Latin letters, so `suggestions`
 * returns a few spellings (e.g. कबिर / कबीर) and the parent picks or edits with the keyboard.
 */

const CONSONANTS: [string, string][] = [
  ["ksh", "क्ष"], ["chh", "छ"], ["gy", "ज्ञ"], ["kh", "ख"], ["gh", "घ"], ["ch", "च"], ["jh", "झ"],
  ["th", "थ"], ["dh", "ध"], ["ph", "फ"], ["bh", "भ"], ["sh", "श"],
  ["k", "क"], ["g", "ग"], ["c", "क"], ["j", "ज"], ["t", "त"], ["d", "द"], ["n", "न"], ["p", "प"],
  ["f", "फ"], ["b", "ब"], ["m", "म"], ["y", "य"], ["r", "र"], ["l", "ल"], ["v", "व"], ["w", "व"],
  ["s", "स"], ["h", "ह"], ["z", "ज"], ["q", "क"], ["x", "क्स"],
];
/** [latin, independent vowel, matra] */
const VOWELS: [string, string, string][] = [
  ["aa", "आ", "ा"], ["ai", "ऐ", "ै"], ["au", "औ", "ौ"], ["ee", "ई", "ी"], ["ii", "ई", "ी"], ["oo", "ऊ", "ू"], ["uu", "ऊ", "ू"],
  ["a", "अ", ""], ["i", "इ", "ि"], ["u", "उ", "ु"], ["e", "ए", "े"], ["o", "ओ", "ो"],
];
const HALANT = "्";
const NO_ANUSVARA_BEFORE = new Set(["य", "व", "ह", "न", "र", "ल"]);

function word(latin: string) {
  const s = latin.toLowerCase().replace(/[^a-z]/g, "");
  let out = "";
  let afterConsonant = false; // last thing written was a consonant with its inherent "a"
  for (let i = 0; i < s.length; ) {
    const v = VOWELS.find(([l]) => s.startsWith(l, i));
    if (v) {
      const atEnd = i + v[0].length === s.length;
      if (afterConsonant) out += v[0] === "a" && atEnd && out.length > 1 ? "ा" : v[2]; // final "a" in names is usually long (Riya → रिया)
      else out += v[1];
      afterConsonant = false;
      i += v[0].length;
      continue;
    }
    const c = CONSONANTS.find(([l]) => s.startsWith(l, i));
    if (!c) {
      i++;
      continue;
    }
    const next = CONSONANTS.find(([l]) => s.startsWith(l, i + c[0].length));
    // n/m before another consonant after a vowel sound → anusvara (Sanjay → संजय, Ankit → अंकित)
    if ((c[1] === "न" || c[1] === "म") && next && out && !afterConsonant && !NO_ANUSVARA_BEFORE.has(next[1])) {
      out += "ं";
    } else {
      if (afterConsonant) out += HALANT; // two consonants in a row join (Arjun → अर्जुन)
      out += c[1];
      afterConsonant = true;
    }
    i += c[0].length;
  }
  return out.normalize("NFC");
}

/** Best guess for a whole name (several words allowed). */
export const transliterate = (latin: string) => latin.trim().split(/\s+/).filter(Boolean).map(word).join(" ");

/**
 * The best guess plus common alternatives, best first (max 8). Latin spelling can't tell
 * अ from आ at the start, short from long i, or a final ा, so we vary exactly those.
 */
export function suggestions(latin: string): string[] {
  const best = transliterate(latin);
  if (!best) return [];
  const variants = (w: string) => {
    const lastI = w.lastIndexOf("ि");
    const lastII = w.lastIndexOf("ी");
    return [
      [w],
      w.endsWith("ा") ? [w.slice(0, -1)] : [],
      w.startsWith("अ") && !w.startsWith("अं") ? ["आ" + w.slice(1)] : [],
      lastI >= 0 ? [w.slice(0, lastI) + "ी" + w.slice(lastI + 1)] : lastII >= 0 ? [w.slice(0, lastII) + "ि" + w.slice(lastII + 1)] : [],
    ].flat();
  };
  // Apply every variation to every earlier result, breadth first.
  let out = [best];
  for (let round = 0; round < 3; round++) out = [...new Set([...out, ...out.flatMap(variants)])];
  return out.slice(0, 8);
}

export const isLatin = (s: string) => /[a-z]/i.test(s);
