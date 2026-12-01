import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

// HMAC signatures for local-driver file links: /api/files/<key>?exp=..&sig=..[&dl=name]

function sign(secret: string, key: string, exp: number, dl: string) {
  return createHmac("sha256", secret).update(`${key}\n${exp}\n${dl}`).digest("base64url");
}

export function createSignature(secret: string, key: string, exp: number, dl = "") {
  return sign(secret, key, exp, dl);
}

export function verifySignature(secret: string, key: string, exp: number, dl: string, sig: string) {
  if (!Number.isFinite(exp) || exp * 1000 < Date.now()) return false;
  const expected = Buffer.from(sign(secret, key, exp, dl));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
