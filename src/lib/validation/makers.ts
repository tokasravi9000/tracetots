import { z } from "zod";
import { COUNTING_PICTURES } from "@/lib/sheets/shapes";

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
