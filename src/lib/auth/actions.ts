"use server";

import { AuthError } from "next-auth";
import { z } from "zod";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { sendEmail } from "@/lib/email/send";
import { alreadyRegisteredTemplate, resetPasswordTemplate, verifyEmailTemplate } from "@/lib/email/templates";
import { checkLimit } from "@/lib/rate-limit";
import { REGION_COOKIE, defaultPaperSize, detectRegion, parseRegion, requestCountry } from "@/lib/region";
import { getClientIp } from "@/lib/request";
import {
  type ActionResult,
  deleteAccountSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  welcomeSchema,
} from "@/lib/validation/auth";
import { auth, signIn, signOut, unstable_update } from "./index";
import { providerById } from "@/lib/payments";
import { getCurrentUser, safeCallbackUrl } from "./dal";
import { burnPasswordCheck, hashPassword, verifyPassword } from "./password";
import { consumeAuthToken, createAuthToken } from "./tokens";

const fieldErrors = (error: z.ZodError) => z.flattenError(error).fieldErrors as Record<string, string[]>;
const TOO_MANY: ActionResult = { ok: false, message: "Too many attempts. Please wait a little and try again." };
const url = (path: string) => new URL(path, env.APP_URL).toString();

async function sendVerification(user: { id: string; email: string; name: string | null }, next?: string) {
  const token = await createAuthToken(user.id, "VERIFY_EMAIL");
  const back = next && next !== "/" ? `&next=${encodeURIComponent(next)}` : "";
  await sendEmail(verifyEmailTemplate(user.email, user.name, url(`/verify-email?token=${token}${back}`)));
}

// ───────── Register ─────────

export async function registerAction(input: unknown, callbackUrl?: string): Promise<ActionResult> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) };
  if (!(await checkLimit("register", await getClientIp())).ok) return TOO_MANY;

  const { name, email, password, role } = parsed.data;
  const existing = await db.user.findUnique({ where: { email } });

  // Same response either way, so the form can't be used to find out who has an account.
  if (existing) {
    if (existing.emailVerified) {
      await sendEmail(alreadyRegisteredTemplate(email, url("/login"), url("/forgot-password")));
    } else {
      await sendVerification(existing, safeCallbackUrl(callbackUrl));
    }
    return { ok: true };
  }

  const region = await visitorRegion();
  const user = await db.user.create({
    data: {
      name,
      email,
      role,
      passwordHash: await hashPassword(password),
      adultConfirmedAt: new Date(),
      region,
      paperSize: defaultPaperSize(region),
    },
  });
  await sendVerification(user, safeCallbackUrl(callbackUrl));
  return { ok: true };
}

/** The region the visitor is browsing with (switcher cookie or geo). */
async function visitorRegion() {
  const [c, h] = await Promise.all([cookies(), headers()]);
  return detectRegion({ cookie: c.get(REGION_COOKIE)?.value, country: requestCountry((n) => h.get(n)), acceptLanguage: h.get("accept-language") });
}

// ───────── Login / logout ─────────

export type LoginResult = ActionResult & { unverified?: boolean };

export async function loginAction(input: unknown, callbackUrl?: string): Promise<LoginResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) };
  const { email, password } = parsed.data;

  const [byIp, byEmail] = await Promise.all([
    checkLimit("loginIp", await getClientIp()),
    checkLimit("loginEmail", email),
  ]);
  if (!byIp.ok || !byEmail.ok) return TOO_MANY;

  const wrong: LoginResult = { ok: false, message: "That email and password don’t match. Please try again." };
  const user = await db.user.findUnique({ where: { email } });
  if (!user?.passwordHash) {
    await burnPasswordCheck(password);
    return wrong;
  }
  if (!(await verifyPassword(user.passwordHash, password))) return wrong;
  if (!user.emailVerified) {
    return { ok: false, unverified: true, message: "Please confirm your email first. Check your inbox for our link." };
  }

  try {
    await signIn("credentials", { email, password, redirectTo: safeCallbackUrl(callbackUrl) });
  } catch (error) {
    if (error instanceof AuthError) return wrong;
    throw error; // the redirect after a successful sign-in
  }
  return { ok: true };
}

export async function googleSignInAction(callbackUrl?: string) {
  await signIn("google", { redirectTo: safeCallbackUrl(callbackUrl) });
}

export async function logoutAction() {
  await signOut({ redirectTo: "/" });
}

// ───────── Email verification ─────────

export async function verifyEmailAction(token: string): Promise<ActionResult> {
  const userId = await consumeAuthToken(token, "VERIFY_EMAIL");
  if (!userId) return { ok: false, message: "This link has expired or was already used." };
  await db.user.update({ where: { id: userId }, data: { emailVerified: new Date() } });
  return { ok: true };
}

export async function resendVerificationAction(input: unknown): Promise<ActionResult> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) };
  const limited = await checkLimit("resendVerification", parsed.data.email);
  if (!limited.ok) return TOO_MANY;

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (user && !user.emailVerified) await sendVerification(user);
  return { ok: true };
}

// ───────── Password reset ─────────

export async function forgotPasswordAction(input: unknown): Promise<ActionResult> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) };
  const [byEmail, byIp] = await Promise.all([
    checkLimit("forgotPassword", parsed.data.email),
    checkLimit("forgotPassword", await getClientIp()),
  ]);
  if (!byEmail.ok || !byIp.ok) return TOO_MANY;

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (user) {
    const token = await createAuthToken(user.id, "RESET_PASSWORD");
    await sendEmail(resetPasswordTemplate(user.email, url(`/reset-password?token=${token}`)));
  }
  return { ok: true };
}

export async function resetPasswordAction(input: unknown): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) };

  const userId = await consumeAuthToken(parsed.data.token, "RESET_PASSWORD");
  if (!userId) return { ok: false, message: "This link has expired or was already used. Please ask for a new one." };

  const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
  await db.user.update({
    where: { id: userId },
    data: {
      passwordHash: await hashPassword(parsed.data.password),
      // Opening the emailed link proves they own the address.
      emailVerified: user.emailVerified ?? new Date(),
      // Signs out every other device.
      sessionVersion: { increment: 1 },
    },
  });
  return { ok: true };
}

// ───────── First visit after Google sign-in ─────────

export async function completeWelcomeAction(input: unknown): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const parsed = welcomeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) };

  const current = await db.user.findUnique({ where: { id: session.user.id }, select: { region: true } });
  const region = parseRegion(current?.region) ?? (await visitorRegion());
  await db.user.update({
    where: { id: session.user.id },
    data: {
      role: parsed.data.role,
      adultConfirmedAt: new Date(),
      region,
      paperSize: defaultPaperSize(region),
    },
  });
  await unstable_update({}); // refresh the JWT so proxy.ts sees adultConfirmed
  redirect("/");
}

// ───────── Delete account (GDPR) ─────────

export async function deleteAccountAction(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const parsed = deleteAccountSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) };

  // Stop future charges first: a deleted account must never keep paying.
  const live = await db.subscription.findMany({
    where: { userId: user.id, provider: { in: ["STRIPE", "RAZORPAY"] }, status: { in: ["ACTIVE", "TRIALING", "PAST_DUE", "INCOMPLETE"] }, cancelAtPeriodEnd: false },
  });
  for (const sub of live) {
    try {
      await providerById(sub.provider)?.cancelAtPeriodEnd(sub.providerId);
    } catch (e) {
      console.error("Could not cancel subscription before account deletion", sub.id, e);
      return { ok: false, message: "We couldn’t stop your subscription automatically. Please cancel it in Billing first, then delete your account." };
    }
  }
  // Cascades remove accounts, tokens, favourites, download history, children, packs and usage.
  await db.user.delete({ where: { id: user.id } });
  await signOut({ redirectTo: "/?accountDeleted=1" });
  return { ok: true };
}
