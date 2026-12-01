import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { auth } from "./index";

/**
 * Data access layer: the ONLY place pages and actions get the current user from.
 * proxy.ts does fast optimistic redirects; this is the authoritative check.
 */
export const getCurrentUser = cache(async () => {
  // Session reads are per-request; tell Next before Auth.js touches crypto.
  await connection();
  const session = await auth();
  if (!session?.user?.id) return null;

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      role: true,
      emailVerified: true,
      adultConfirmedAt: true,
      region: true,
      paperSize: true,
      childGrade: { select: { slug: true, name: true } },
      sessionVersion: true,
      passwordHash: true,
      createdAt: true,
    },
  });
  // Session was revoked (password reset, deleted account).
  if (!user || user.sessionVersion !== session.user.sv) return null;

  const { passwordHash, sessionVersion, ...safe } = user;
  void sessionVersion;
  return { ...safe, hasPassword: Boolean(passwordHash) };
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

/** For pages/actions that need a signed-in, adult-confirmed user. */
export async function requireUser(returnTo = "/") {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?callbackUrl=${encodeURIComponent(returnTo)}`);
  if (!user.adultConfirmedAt) redirect("/welcome");
  return user;
}

/** Admin-only areas look like they don't exist to everyone else. */
export async function requireAdmin() {
  const user = await requireUser("/admin");
  if (user.role !== "ADMIN") notFound();
  return user;
}

/** Only allow local paths as post-login destinations (prevents open redirects). */
export function safeCallbackUrl(value: unknown, fallback = "/") {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.includes("\\"))
    return fallback;
  return value;
}
