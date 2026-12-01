import type { PaperSize, SheetDoc } from "@/lib/sheets/doc";
import type { LanguageCode, Script } from "@/config/languages";

export type AgeGroup = "3-4" | "4-5" | "5-6";
export type Difficulty = "EASY" | "MEDIUM" | "HARD";
export type CategorySlug = "drawing" | "tracing" | "counting" | "puzzles" | "skills";
export type SubjectSlug = "literacy" | "numeracy" | "art-motor" | "life-skills";

/** One unique sheet a generator can make. Its hash is what makes duplicates impossible. */
export type GenerateInput = {
  ageGroup: AgeGroup;
  theme: string;
  difficulty: Difficulty;
  variant: string;
};

export type SheetSpec = {
  title: string;
  /** English subtitle when the title is in another language, e.g. "Hindi vowel A tracing". */
  subtitle?: string;
  slug: string;
  description: string;
  tags: string[];
  skills: string[];
  /** All age groups the sheet suits (the input's ageGroup comes first). */
  grades: AgeGroup[];
  /** Content lists this sheet uses (e.g. Hindi word lists). Unreviewed lists keep the sheet in the review queue. */
  reviewLists?: string[];
  /** false = made from content that is not reviewed yet (e.g. a step drawing): stays in the review queue. */
  reviewed?: boolean;
  build: (paper: PaperSize) => SheetDoc;
};

export type Generator = {
  section: string;
  name: string;
  /** Section name in its own language ("स्वर"). */
  nativeName?: string;
  /** Content language (default "en"). Script comes from src/config/languages.ts. */
  language?: LanguageCode;
  description: string;
  category: CategorySlug;
  subject: SubjectSlug;
  /** How many sheets the first bulk run aims for. */
  target: number;
  /** Loads data the generator needs before combos()/spec() (e.g. Hindi lists and the text shaper). */
  prepare?: () => Promise<void>;
  /** Every combination this section can make (deterministic order). */
  combos: () => GenerateInput[];
  spec: (input: GenerateInput) => SheetSpec;
  /** Quality rules for this section: returns problems (empty = OK). A sheet with problems is not saved. */
  check?: (doc: SheetDoc) => string[];
};

export type GeneratedSheet = {
  pdf: Uint8Array;
  pdfLetter: Uint8Array;
  previewPng: Uint8Array;
  previewWidth: number;
  previewHeight: number;
  pageCount: number;
  title: string;
  subtitle: string | null;
  language: LanguageCode;
  script: Script;
  slug: string;
  description: string;
  tags: string[];
  skill: string[];
  ageGroup: AgeGroup[];
  category: CategorySlug;
  subject: SubjectSlug;
  section: string;
  difficulty: Difficulty;
  /** False when it uses content that a native speaker has not reviewed yet: never auto-publish. */
  reviewed: boolean;
  comboHash: string;
  params: GenerateInput & { section: string; reviewLists?: string[] };
};
