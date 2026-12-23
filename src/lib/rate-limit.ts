import "server-only";
import { db } from "@/lib/db";

export type RateLimitResult = { ok: boolean; remaining: number; retryAfterSeconds: number };

/**
 * Fixed-window rate limiter stored in Postgres (no extra service needed).
 * One atomic upsert per call: the counter resets when its window has expired.
 */
export async function rateLimit(key: string, limit: number, windowSeconds: number): Promise<RateLimitResult> {
  const rows = await db.$queryRaw<{ count: number; expiresAt: Date }[]>`
    INSERT INTO "RateLimit" ("key", "count", "expiresAt")
    VALUES (${key}, 1, now() + make_interval(secs => ${windowSeconds}))
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."expiresAt" < now() THEN 1 ELSE "RateLimit"."count" + 1 END,
      "expiresAt" = CASE WHEN "RateLimit"."expiresAt" < now()
        THEN now() + make_interval(secs => ${windowSeconds}) ELSE "RateLimit"."expiresAt" END
    RETURNING "count", "expiresAt"`;

  const { count, expiresAt } = rows[0]!;
  return {
    ok: count <= limit,
    remaining: Math.max(0, limit - count),
    retryAfterSeconds: Math.max(0, Math.ceil((expiresAt.getTime() - Date.now()) / 1000)),
  };
}

/** Named limits so every route uses the same numbers. */
export const LIMITS = {
  register: { limit: 5, window: 60 * 60 },
  loginIp: { limit: 20, window: 15 * 60 },
  loginEmail: { limit: 8, window: 15 * 60 },
  forgotPassword: { limit: 3, window: 60 * 60 },
  resendVerification: { limit: 3, window: 60 * 60 },
  download: { limit: 60, window: 60 * 60 },
  view: { limit: 300, window: 60 * 60 },
  blankPaper: { limit: 60, window: 60 * 60 },
  /** Search box suggestions: one request per pause in typing. */
  suggest: { limit: 600, window: 60 * 60 },
  contact: { limit: 5, window: 60 * 60 },
  accountChange: { limit: 10, window: 60 * 60 },
} as const;

export async function checkLimit(name: keyof typeof LIMITS, id: string) {
  const { limit, window } = LIMITS[name];
  return rateLimit(`${name}:${id}`, limit, window);
}

/** Delete expired counters. Safe to call occasionally (e.g. from the seed or a cron). */
export async function pruneRateLimits() {
  await db.rateLimit.deleteMany({ where: { expiresAt: { lt: new Date() } } });
}
