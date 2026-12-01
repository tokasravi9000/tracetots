import "server-only";
import { headers } from "next/headers";

/** Best-effort client IP for rate limiting. Behind a proxy, the first x-forwarded-for entry. */
export async function getClientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return h.get("x-real-ip") ?? "unknown";
}
