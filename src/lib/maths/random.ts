/** Client-safe seeded random numbers: the same seed always gives the same sheet (and answer key). */

export type Rand = () => number;

/** Deterministic pseudo-random numbers in [0, 1) (mulberry32). */
export function seeded(seed: number): Rand {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/** Whole number from min to max, both included. */
export const int = (rand: Rand, min: number, max: number) => min + Math.floor(rand() * (max - min + 1));

export const pickOne = <T>(rand: Rand, items: readonly T[]): T => items[Math.floor(rand() * items.length)]!;

/** Fisher–Yates shuffle (returns a new array). */
export function shuffled<T>(rand: Rand, items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}
