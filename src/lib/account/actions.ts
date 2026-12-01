"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { getCurrentUser } from "@/lib/auth/dal";
import { signOut } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { consumeAuthTokenWithData, createAuthToken } from "@/lib/auth/tokens";
import { sendEmail } from "@/lib/email/send";
import { confirmNewEmailTemplate, emailChangedNoticeTemplate } from "@/lib/email/templates-account";
import { checkLimit } from "@/lib/rate-limit";
import { changeEmailSchema, changePasswordSchema, profileSchema } from "@/lib/validation/account";
import type { ActionResult } from "@/lib/validation/auth";

const fieldErrors = (e: z.ZodError) => z.flattenError(e).fieldErrors as Record<string, string[]>;
const NOT_SIGNED_IN: ActionResult = { ok: false, message: "Please sign in again." };

export async function updateProfileAction(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return NOT_SIGNED_IN;
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) };

  const grade = parsed.data.childGrade
    ? await db.grade.findUnique({ where: { slug: parsed.data.childGrade }, select: { id: true } })
    : null;
  await db.user.update({
    where: { id: user.id },
    data: { name: parsed.data.name, paperSize: parsed.data.paperSize, childGradeId: grade?.id ?? null },
  });
  updateTag(`user:${user.id}`);
  return { ok: true, message: "Saved." };
}

export async function requestEmailChangeAction(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return NOT_SIGNED_IN;
  const parsed = changeEmailSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) };
  if (!(await checkLimit("accountChange", user.id)).ok)
    return { ok: false, message: "Too many changes. Please try again later." };

  const { email, currentPassword } = parsed.data;
  if (email === user.email) return { ok: false, fieldErrors: { email: ["That’s already your email."] } };

  if (user.hasPassword) {
    const row = await db.user.findUnique({ where: { id: user.id }, select: { passwordHash: true } });
    if (!currentPassword || !row?.passwordHash || !(await verifyPassword(row.passwordHash, currentPassword))) {
      return { ok: false, fieldErrors: { currentPassword: ["That password isn’t right."] } };
    }
  }
  // Don't reveal whether another account uses this address: check again when confirming.
  const token = await createAuthToken(user.id, "CHANGE_EMAIL", email);
  await sendEmail(confirmNewEmailTemplate(email, new URL(`/confirm-email?token=${token}`, env.APP_URL).toString()));
  await sendEmail(emailChangedNoticeTemplate(user.email, email));
  return { ok: true, message: `We’ve sent a link to ${email}. Open it to finish the change.` };
}

export async function confirmEmailChangeAction(token: string): Promise<ActionResult> {
  const result = await consumeAuthTokenWithData(token, "CHANGE_EMAIL");
  if (!result?.data) return { ok: false, message: "This link has expired or was already used." };
  const taken = await db.user.findUnique({ where: { email: result.data }, select: { id: true } });
  if (taken && taken.id !== result.userId)
    return { ok: false, message: "This email is already used by another account." };
  await db.user.update({
    where: { id: result.userId },
    data: { email: result.data, emailVerified: new Date(), sessionVersion: { increment: 1 } },
  });
  // Google sign-in is tied to the old address; unlink it so it can't sign in to the changed account.
  await db.account.deleteMany({ where: { userId: result.userId, provider: "google" } });
  return { ok: true };
}

export async function changePasswordAction(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return NOT_SIGNED_IN;
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) };
  if (!(await checkLimit("accountChange", user.id)).ok)
    return { ok: false, message: "Too many changes. Please try again later." };

  const row = await db.user.findUnique({ where: { id: user.id }, select: { passwordHash: true } });
  if (!row?.passwordHash || !(await verifyPassword(row.passwordHash, parsed.data.currentPassword))) {
    return { ok: false, fieldErrors: { currentPassword: ["That password isn’t right."] } };
  }
  await db.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(parsed.data.password), sessionVersion: { increment: 1 } },
  });
  // Every session ends, including this one: sign in again with the new password.
  await signOut({ redirectTo: "/login?notice=password-changed" });
  return { ok: true };
}
