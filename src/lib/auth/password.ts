import "server-only";
import { hash, verify } from "@node-rs/argon2";

// Argon2id with OWASP-recommended parameters (19 MiB, 2 iterations).
const OPTIONS = { memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;

export const hashPassword = (password: string) => hash(password, OPTIONS);

export async function verifyPassword(passwordHash: string, password: string) {
  try {
    return await verify(passwordHash, password);
  } catch {
    return false;
  }
}

// A real hash of a random string, so failed lookups take as long as real checks.
const DUMMY_HASH = hash("tracetots-timing-equaliser", OPTIONS);
export async function burnPasswordCheck(password: string) {
  await verifyPassword(await DUMMY_HASH, password);
}
