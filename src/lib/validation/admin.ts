import { z } from "zod";

export const worksheetMetaSchema = z.object({
  title: z.string().trim().min(3, "Give the sheet a title.").max(100),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes only.")
    .optional()
    .or(z.literal("")),
  description: z.string().trim().min(10, "Write a short description (at least 10 characters).").max(600),
  grades: z.array(z.string().max(20)).min(1, "Pick at least one age group."),
  category: z.string().min(1, "Pick an activity.").max(40),
  subject: z.string().min(1, "Pick a subject.").max(40),
  skills: z.array(z.string().max(40)).default([]),
  tags: z.string().max(300).default(""),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]),
  status: z.enum(["DRAFT", "PENDING_REVIEW", "PUBLISHED", "REJECTED"]),
});

export type WorksheetMetaInput = z.input<typeof worksheetMetaSchema>;

export const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

export const MAX_PDF_BYTES = 15 * 1024 * 1024;
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
