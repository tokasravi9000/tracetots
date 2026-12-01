import { z } from "zod";

// Shared by client forms (React Hook Form) and server actions.

const email = z.string().trim().toLowerCase().email("Please enter a valid email address.").max(254);

export const passwordSchema = z.string().min(8, "Use at least 8 characters.").max(128, "Use 128 characters or fewer.");

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Please tell us your name.").max(80),
  email,
  password: passwordSchema,
  role: z.enum(["PARENT", "TEACHER"], { message: "Please choose parent or teacher." }),
  adultConfirmed: z.boolean().refine((v) => v, "You must be 18 or older to create an account."),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Please enter your password.").max(128),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({
    token: z.string().min(10),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "The passwords don’t match.",
  });

export const welcomeSchema = z.object({
  role: z.enum(["PARENT", "TEACHER"], { message: "Please choose parent or teacher." }),
  adultConfirmed: z.boolean().refine((v) => v, "You must be 18 or older to use TraceTots."),
});

export const deleteAccountSchema = z.object({
  confirm: z.string().refine((v) => v.trim() === "DELETE", "Type DELETE (in capital letters) to confirm."),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type WelcomeInput = z.infer<typeof welcomeSchema>;
export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>;

/** Shape every form action returns. */
export type ActionResult = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};
