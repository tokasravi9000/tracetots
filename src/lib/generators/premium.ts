import type { GenerateInput } from "./types";

/**
 * Which generated sheets are Premium (about 1 in 5). The basics a family needs first
 * always stay free, so the free library is genuinely useful on its own.
 */
export function isPremiumSheet(section: string, input: GenerateInput, hash: string) {
  const [first, mode] = input.variant.split(":");
  if (section === "numbers" && Number(first) > 20) return true; // 21–50: Numbers pack / Premium
  if (section === "capital-letters" && mode === "trace") return false;
  if (section === "numbers" && Number(first) <= 10) return false;
  if (section === "pre-writing" && input.difficulty === "EASY") return false;
  if (section === "colouring-pages" && input.variant.endsWith(":plain")) return false;
  if (section === "shapes") return false;
  return parseInt(hash[0]!, 16) < 3; // stable: 3 of 16 hash prefixes ≈ 19%
}
