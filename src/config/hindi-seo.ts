/**
 * Hindi landing pages: URL slugs, titles and descriptions. Titles target what parents
 * and teachers search for ("hindi varnamala worksheet", "LKG hindi worksheet",
 * "अ से अनार worksheet"…). Keep them honest: every page lists real sheets.
 */

/** Class names used in Indian schools → our age groups. */
export const HINDI_GRADES = {
  nursery: { age: "3-4", name: "Nursery", ages: "3–4" },
  lkg: { age: "4-5", name: "LKG", ages: "4–5" },
  ukg: { age: "5-6", name: "UKG", ages: "5–6" },
} as const;
export type HindiGradeSlug = keyof typeof HINDI_GRADES;
export const isHindiGrade = (s: string): s is HindiGradeSlug => s in HINDI_GRADES;

type SeoEntry = { section: string; name: string; native: string; title: string; description: string };

/** URL slug (after /hindi/) → section. */
export const HINDI_PAGES: Record<string, SeoEntry> = {
  swar: {
    section: "hindi-swar",
    name: "Swar",
    native: "स्वर",
    title: "Hindi swar worksheets (अ to अः) – free printable vowel tracing",
    description: "Free printable Hindi swar worksheets: trace अ आ इ ई उ ऊ ऋ ए ऐ ओ औ अं अः on 4-line Hindi guides. Big letters for Nursery and LKG.",
  },
  vyanjan: {
    section: "hindi-vyanjan",
    name: "Vyanjan",
    native: "व्यंजन",
    title: "Hindi vyanjan worksheets (क to ज्ञ) – free consonant tracing",
    description: "Free printable Hindi vyanjan worksheets: trace every consonant from क to ज्ञ, including क्ष त्र ज्ञ श्र. For LKG and UKG.",
  },
  "letter-picture": {
    section: "hindi-letter-picture",
    name: "Letter and picture",
    native: "अ से अनार",
    title: "अ से अनार worksheets – Hindi letter and picture sheets",
    description: "अ से अनार style Hindi worksheets: a big letter, a picture to colour and the word to trace. Hindi varnamala practice for Nursery and LKG.",
  },
  matra: {
    section: "hindi-matra",
    name: "Matra",
    native: "मात्रा",
    title: "Hindi matra worksheets – aa, i, ee, u, oo ki matra practice",
    description: "Free Hindi matra worksheets: how each matra joins a letter (क + ा = का) and words to read and trace. Ideal for UKG.",
  },
  barakhadi: {
    section: "hindi-barakhadi",
    name: "Barakhadi",
    native: "बारहखड़ी",
    title: "Barakhadi worksheets – Hindi barakhadi chart to trace (क का कि की…)",
    description: "Printable Hindi barakhadi worksheets for every consonant: क का कि की कु कू के कै को कौ कं कः, to read aloud and trace.",
  },
  words: {
    section: "hindi-words",
    name: "Words without matra",
    native: "बिना मात्रा के शब्द",
    title: "Hindi words without matra worksheets (2 and 3 letter words)",
    description: "First Hindi words without matras, like घर, कमल and नमक: read, look at the picture and trace. Free worksheets for UKG.",
  },
  matching: {
    section: "hindi-matching",
    name: "Matching",
    native: "मिलान करो",
    title: "Hindi matching worksheets – match picture to word and letter",
    description: "Free Hindi matching worksheets: draw a line from each picture to its Hindi word or to the letter it starts with.",
  },
  "missing-letter": {
    section: "hindi-missing-letter",
    name: "Missing letter",
    native: "छूटा अक्षर",
    title: "Hindi missing letter worksheets – swar and vyanjan sequence",
    description: "Write the missing Hindi letter in each row of the varnamala. Swar sheets for LKG, vyanjan sheets for UKG.",
  },
  numbers: {
    section: "hindi-numbers",
    name: "Hindi numbers",
    native: "हिंदी अंक",
    title: "Hindi numbers worksheets – trace १ to २० and number names एक to सौ",
    description: "Free Hindi numbers worksheets: trace Hindi numerals १ to २०, learn number names एक to सौ, and count and write.",
  },
  colouring: {
    section: "hindi-colouring",
    name: "Colouring",
    native: "रंग भरो",
    title: "Hindi colouring worksheets with words – colour and trace",
    description: "Colouring pages with the Hindi word for each picture to read and trace. Free printable sheets for Nursery.",
  },
};

export const HINDI_HUB = {
  title: "Hindi worksheets for Nursery, LKG and UKG – free Hindi varnamala worksheets",
  description:
    "Free printable Hindi worksheets: swar and vyanjan tracing, अ से अनार, matra, barakhadi, Hindi numbers and words. Correct Devanagari, A4 and US Letter.",
};

export const gradeTitle = (g: HindiGradeSlug) =>
  `${HINDI_GRADES[g].name} Hindi worksheets – free printable Hindi sheets for age ${HINDI_GRADES[g].ages}`;
export const gradeDescription = (g: HindiGradeSlug) =>
  `Free ${HINDI_GRADES[g].name} Hindi worksheets: varnamala tracing, words, matras and Hindi numbers for children aged ${HINDI_GRADES[g].ages}.`;
export const sectionGradeTitle = (p: SeoEntry, g: HindiGradeSlug) => `${HINDI_GRADES[g].name} ${p.name} worksheets (${p.native}) – free Hindi worksheets`;
