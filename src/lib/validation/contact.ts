import { z } from "zod";

export const contactSchema = z.object({
  name: z.string().trim().min(1, "Please tell us your name.").max(80),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address.").max(254),
  topic: z.enum(["question", "idea", "problem", "school", "other"]),
  message: z.string().trim().min(10, "Please write a little more (at least 10 characters).").max(4000),
  /** Honeypot: hidden from people, bots fill it in. */
  website: z.string().max(0).optional().or(z.literal("")),
});

export type ContactInput = z.infer<typeof contactSchema>;
