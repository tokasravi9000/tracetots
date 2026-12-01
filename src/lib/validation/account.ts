import { z } from "zod";
import { passwordSchema } from "./auth";

export const profileSchema = z.object({
  name: z.string().trim().min(1, "Please tell us your name.").max(80),
  childGrade: z.string().max(20).optional().or(z.literal("")),
  paperSize: z.enum(["A4", "LETTER"]),
});

export const changeEmailSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address.").max(254),
  currentPassword: z.string().max(128).optional().or(z.literal("")),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Please enter your current password.").max(128),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "The passwords don’t match.",
  });

export type ProfileInput = z.infer<typeof profileSchema>;
export type ChangeEmailInput = z.infer<typeof changeEmailSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
