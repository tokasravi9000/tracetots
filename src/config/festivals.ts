/**
 * Festivals and seasonal events. Each one has a page at /festivals/<slug> with its sheets, and
 * a block on the home page while it is "showing". Sheets belong to a festival by tag: every
 * sheet made from a festival's pictures (public/art/<theme>/) carries the theme as a tag.
 *
 * To add a festival: draw its pictures into public/art/<theme>/, add the theme to SEASONAL_THEMES
 * (src/lib/art/library.ts), generate its sheets, then add an entry here. See /admin/docs/festivals.
 */

export type FestivalCollection = {
  /** URL part: /festivals/christmas/<slug>. */
  slug: string;
  /** Short name for links and chips ("Tracing"). */
  label: string;
  /** H1 (British spelling: the page shows "coloring" to US visitors). */
  h1: string;
  /** <title>: the words people search for. */
  metaTitle: string;
  description: string;
  intro: string;
  /** Which of the festival's sheets: one activity (category slug). */
  category: string;
};

export type Festival = {
  slug: string;
  name: string;
  /** Sheets with any of these tags belong to the festival. */
  tags: string[];
  /**
   * When the home page shows the festival. "MM-DD" repeats every year (a window may run over
   * New Year, e.g. 12-20 to 01-06); "YYYY-MM-DD" is for one year only (festivals that move,
   * like Diwali or Easter). Both ends are included. The festival page itself is always online.
   */
  show: { from: string; to: string }[];
  h1: string;
  metaTitle: string;
  description: string;
  /** First paragraph under the H1. */
  intro: string;
  /** Text under "About these printables". */
  about: string[];
  /** Home page heading and one line under it. */
  home: { heading: string; text: string };
  /** Pictures from public/art shown beside the heading ("christmas/snowman"). The first is the menu icon. */
  pictures: string[];
  /** Top menu link while the festival is on ("Christmas"). */
  navLabel: string;
  /** Slim banner on every page while the festival is on (the sheet count and a link follow it). */
  banner: string;
  /** Search words that show a "See all … printables" box above the results (lower case, whole words). */
  keywords: string[];
  collections: FestivalCollection[];
};

export const FESTIVALS: Festival[] = [
  {
    slug: "christmas",
    name: "Christmas",
    tags: ["christmas"],
    show: [{ from: "11-01", to: "12-26" }],
    h1: "Free Christmas printables",
    metaTitle: "Free Christmas Printables for Kids (Ages 3–6)",
    description:
      "Free Christmas printables for ages 3 to 6: Christmas tracing worksheets, colouring pages, colour by number, dot-to-dot, counting and picture sums. A4 and US Letter PDFs.",
    intro:
      "Snowmen, reindeer, candy canes and Christmas trees: festive worksheets for Nursery, LKG and UKG that practise real skills while the excitement builds.",
    about: [
      "Every sheet is made for little hands: big pictures with thick lines, letters with green start dots and arrows, and only a few things to do on each page.",
      "Tracing sheets build pencil control and letter formation. Colouring pages and colour by number practise colours and staying inside the lines. Counting sheets, picture sums and dot-to-dots practise numbers up to 20.",
      "Download a PDF in A4 or US Letter with a free account, print at actual size, and keep a few in the bag for the holidays.",
    ],
    home: {
      heading: "Christmas printables",
      text: "Christmas tracing, colouring pages, counting and dot-to-dot for ages 3–6.",
    },
    pictures: ["christmas/christmas-tree", "christmas/snowman", "christmas/reindeer"],
    navLabel: "Christmas",
    banner: "Christmas printables are here:",
    keywords: [
      "christmas",
      "xmas",
      "santa",
      "snowman",
      "snowmen",
      "reindeer",
      "gingerbread",
      "candy cane",
      "stocking",
      "sleigh",
      "wreath",
      "holly",
      "ornament",
      "bauble",
      "snowflake",
      "mitten",
      "merry christmas",
      "festive",
    ],
    collections: [
      {
        slug: "tracing-worksheets",
        label: "Tracing",
        h1: "Christmas tracing worksheets",
        metaTitle: "Christmas Tracing Worksheets for Preschool and Kindergarten (Free)",
        description:
          "Free Christmas tracing worksheets: trace snowman, bell, reindeer and “Merry Christmas”, Christmas words to write, and festive pre-writing lines. Ages 3–6.",
        intro:
          "Christmas words to trace with green start dots and arrows, “Merry Christmas” for a first card, and wavy, zigzag and loopy lines from one Christmas picture to the next.",
        category: "tracing",
      },
      {
        slug: "coloring-pages",
        label: "Colouring pages",
        h1: "Christmas colouring pages for kids",
        metaTitle: "Christmas Coloring Pages for Kids – Free Printable Colouring Sheets",
        description:
          "Free Christmas coloring pages for kids aged 3–6: Santa, snowman, reindeer, Christmas tree, stocking and more, plus colour by number. Big pictures with thick lines.",
        intro:
          "Big Christmas pictures with thick, clear lines that are easy to colour inside: Santa, a snowman, a reindeer, a Christmas tree and more. Some have the word to trace, and colour by number sheets practise numbers and colour names.",
        category: "drawing",
      },
      {
        slug: "counting-worksheets",
        label: "Counting & maths",
        h1: "Christmas counting worksheets",
        metaTitle: "Christmas Counting and Maths Worksheets for Kids (Free)",
        description:
          "Free Christmas counting worksheets: count and circle, count and write, which group has more, and picture addition and subtraction up to 10. Ages 4–6.",
        intro:
          "Count bells, stockings and snowflakes; find the group with more; and add or take away Christmas pictures up to 10.",
        category: "counting",
      },
      {
        slug: "puzzles",
        label: "Puzzles",
        h1: "Christmas puzzles for kids",
        metaTitle: "Christmas Dot-to-Dot and Matching Puzzles for Kids (Free)",
        description:
          "Free Christmas puzzles for ages 4–6: dot-to-dot 1–10 and 1–20 with a hidden Christmas picture, and count-and-match worksheets.",
        intro:
          "Join the dots to find a hidden reindeer, bell or stocking, then colour it. Or count the Christmas pictures and match them to the numbers.",
        category: "puzzles",
      },
    ],
  },
];

export const festivalBySlug = (slug: string) => FESTIVALS.find((f) => f.slug === slug);

export const collectionBySlug = (festival: Festival, slug: string) => festival.collections.find((c) => c.slug === slug);

/** "2026-12-23" for a date (UTC). */
const isoDay = (d: Date) => d.toISOString().slice(0, 10);

/** True when `date` falls inside one of the festival's show windows. */
export function isShowing(festival: Pick<Festival, "show">, date: Date): boolean {
  const day = isoDay(date);
  const md = day.slice(5);
  return festival.show.some(({ from, to }) => {
    if (from.length === 10 && to.length === 10) return day >= from && day <= to;
    // Yearly window ("MM-DD"); it may run over New Year.
    return from <= to ? md >= from && md <= to : md >= from || md <= to;
  });
}

/** Festivals the home page shows on `date`. */
export const showingFestivals = (date: Date) => FESTIVALS.filter((f) => isShowing(f, date));

/** What the header, menus and banner need about a festival that is on now (plain data for client components). */
export type FestivalLink = { slug: string; label: string; href: string; banner: string; icon: string; total: number };

/** The festival a search is about: "santa", "Christmas colouring", "xmas tree". */
export function festivalForQuery(q: string | undefined): Festival | undefined {
  const text = ` ${(q ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()} `;
  if (text.trim().length < 3) return undefined;
  return FESTIVALS.find((f) => f.keywords.some((k) => text.includes(` ${k} `) || text.includes(` ${k}s `)));
}

/** The festival a sheet belongs to, from its tags. */
export const festivalForTags = (tags: string[]) => FESTIVALS.find((f) => f.tags.some((t) => tags.includes(t)));
