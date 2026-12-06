import { z } from "zod";
import { COUNTING_PICTURES } from "@/lib/sheets/shapes";
import { GRADES, OPERATIONS, type Grade } from "@/lib/maths/generate";
import { MATHS_LANGUAGES, mathsLanguages } from "@/lib/maths/text";

export const paperSchema = z.enum(["A4", "LETTER"]);

export const nameSheetSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Type a first name.")
    .max(20, "Use 20 letters or fewer.")
    .refine((v) => /[A-Za-z]/.test(v.normalize("NFD")), "Use English letters (A–Z) for now."),
  size: z.enum(["small", "medium", "large"]),
  rows: z.number().int().min(2).max(12),
  letterCase: z.enum(["as-typed", "upper"]),
  paper: paperSchema,
});

export const countingSheetSchema = z.object({
  max: z.union([z.literal(5), z.literal(10), z.literal(20)]),
  picture: z.enum(COUNTING_PICTURES as [string, ...string[]]),
  seed: z.number().int().min(0).max(1_000_000),
  paper: paperSchema,
});

export type NameSheetInput = z.infer<typeof nameSheetSchema>;
export type CountingSheetInput = z.infer<typeof countingSheetSchema>;

/** Hindi name sheet: Devanagari only (no Latin or Urdu letters inside the tracing). */
export const hindiNameSheetSchema = z.object({
  name: z
    .string()
    .transform((v) => v.normalize("NFC").trim().replace(/\s+/g, " "))
    .pipe(
      z
        .string()
        .min(1, "Type a first name.")
        .max(20, "Use 20 letters or fewer.")
        .regex(/^[ऀ-ॿ ]+$/, "Use Hindi (Devanagari) letters only. Type in English to get a Hindi suggestion."),
    ),
  size: z.enum(["small", "medium", "large"]),
  rows: z.number().int().min(2).max(8),
  paper: paperSchema,
});
export type HindiNameSheetInput = z.infer<typeof hindiNameSheetSchema>;

/** Blank handwriting paper: fixed choices only (nothing typed). */
export const blankPaperSchema = z.object({
  size: z.enum(["xl", "large", "medium", "small"]),
  ruling: z.enum(["dashed", "four", "plain"]),
  top: z.enum(["name", "picture", "none"]),
  colour: z.enum(["blue", "grey"]),
  margin: z.boolean(),
  paper: paperSchema,
});
export type BlankPaperInput = z.infer<typeof blankPaperSchema>;

/** Maths sheet maker. Hindi instructions are refused until they are reviewed (src/lib/maths/text.ts). */
export const mathsSheetSchema = z.object({
  op: z.enum([...OPERATIONS, "mixed"]),
  level: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.literal(6)]),
  grade: z.enum(GRADES.map((g) => g.slug) as [Grade, ...Grade[]]),
  mixedOps: z.array(z.enum(OPERATIONS)).max(4),
  tables: z.array(z.number().int().min(2).max(10)).min(1).max(9),
  count: z.union([z.literal(10), z.literal(20), z.literal(30)]),
  layout: z.enum(["horizontal", "vertical"]),
  wordProblems: z.boolean(),
  nameLine: z.boolean(),
  language: z.enum(MATHS_LANGUAGES).refine((l) => mathsLanguages().includes(l), "Hindi instructions are not available yet."),
  seed: z.number().int().min(0).max(1_000_000),
  avoid: z.array(z.string().regex(/^(add|subtract|multiply|divide):\d{1,6}(,\d{1,6}){1,3}$/)).max(60).default([]),
  paper: paperSchema,
});
export type MathsSheetInput = z.infer<typeof mathsSheetSchema>;
