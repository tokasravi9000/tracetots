import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import type { AuthTokenType } from "@/generated/prisma/client";

const TTL_MINUTES: Record<AuthTokenType, number> = {
  VERIFY_EMAIL: 24 * 60,
  RESET_PASSWORD: 60,
  CHANGE_EMAIL: 24 * 60,
};

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

/** Creates a one-time token, replacing older unused tokens of the same type. Returns the raw token. */
export async function createAuthToken(userId: string, type: AuthTokenType, data?: string) {
  const raw = randomBytes(32).toString("base64url");
  await db.$transaction([
    db.authToken.deleteMany({ where: { userId, type, usedAt: null } }),
    db.authToken.create({
      data: {
        userId,
        type,
        tokenHash: sha256(raw),
        data,
        expiresAt: new Date(Date.now() + TTL_MINUTES[type] * 60_000),
      },
    }),
  ]);
  return raw;
}

/** Marks a token as used and returns its userId, or null when invalid/expired/used. */
export async function consumeAuthToken(raw: string, type: AuthTokenType) {
  return (await consumeAuthTokenWithData(raw, type))?.userId ?? null;
}

/** Like consumeAuthToken, but also returns the token's payload (e.g. the new email). */
export async function consumeAuthTokenWithData(raw: string, type: AuthTokenType) {
  const token = await db.authToken.findUnique({ where: { tokenHash: sha256(raw) } });
  if (!token || token.type !== type || token.usedAt || token.expiresAt < new Date()) return null;

  // Conditional update so the same token can't be used twice concurrently.
  const { count } = await db.authToken.updateMany({
    where: { id: token.id, usedAt: null },
    data: { usedAt: new Date() },
  });
  return count === 1 ? { userId: token.userId, data: token.data } : null;
}

/** Checks a token without using it (to show the reset form only for valid links). */
export async function isAuthTokenValid(raw: string, type: AuthTokenType) {
  const token = await db.authToken.findUnique({ where: { tokenHash: sha256(raw) } });
  return Boolean(token && token.type === type && !token.usedAt && token.expiresAt > new Date());
}
