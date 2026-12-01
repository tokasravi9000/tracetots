import "server-only";
import { createHash } from "node:crypto";
import { shape, type DevaFont } from "@/lib/sheets/devanagari";

/**
 * Devanagari shaping checks, used by /admin/hindi/test and the unit tests.
 * They fail when shaping breaks: matras not reordered, conjuncts falling apart,
 * half forms missing, or a glyph missing from the font (shown as an empty box).
 * Call `await ensureShaper()` first.
 */

export const SWAR = ["अ", "आ", "इ", "ई", "उ", "ऊ", "ऋ", "ए", "ऐ", "ओ", "औ", "अं", "अः"];
export const VYANJAN = "क ख ग घ ङ च छ ज झ ञ ट ठ ड ढ ण त थ द ध न प फ ब भ म य र ल व श ष स ह क्ष त्र ज्ञ श्र".split(" ");
export const MATRAS = ["ा", "ि", "ी", "ु", "ू", "ृ", "े", "ै", "ो", "ौ", "ं", "ः"];
export const BARAKHADI_K = ["क", ...MATRAS.map((m) => "क" + m)];
export const CONJUNCTS = ["क्ष", "त्र", "ज्ञ", "श्र"];
export const WORDS = ["स्वर", "व्यंजन", "मात्रा", "कर्म", "बिल्ली", "पत्ता", "हिंदी", "चिड़िया", "प्रातः", "१२३४५६७८९०"];

export type Check = { name: string; ok: boolean; detail: string };
const FONTS: DevaFont[] = ["text", "trace"];
const gid = (t: string, font: DevaFont) => shape(t, { size: 100, font }).glyphs.map((g) => g.gid);

export function runShapingChecks(): Check[] {
  const out: Check[] = [];
  for (const font of FONTS) {
    const ka = gid("क", font)[0];
    // 1. Nothing missing from the font.
    const all = [...SWAR, ...VYANJAN, ...BARAKHADI_K, ...CONJUNCTS, ...(font === "text" ? WORDS : WORDS.slice(0, -1))];
    const missing = all.filter((t) => gid(t, font).includes(0));
    out.push({ name: `${font}: every test string has glyphs`, ok: !missing.length, detail: missing.length ? `missing: ${missing.join(" ")}` : `${all.length} strings` });
    // 2. ि is drawn before the consonant.
    const ki = shape("कि", { size: 100, font }).glyphs;
    out.push({ name: `${font}: ि moves before क (कि)`, ok: ki.length === 2 && ki[0]!.gid !== ka && ki[1]!.gid === ka && ki[0]!.x <= ki[1]!.x, detail: `glyphs ${ki.map((g) => g.gid).join(",")}` });
    // 3. Conjuncts become one glyph (ligature), not क + ् + ष.
    for (const c of CONJUNCTS) {
      const g = gid(c, font);
      out.push({ name: `${font}: ${c} is one conjunct glyph`, ok: g.length === 1, detail: `${g.length} glyph(s)` });
    }
    // 4. Half form: स् in स्वर is not a full स.
    const sv = gid("स्व", font);
    out.push({ name: `${font}: half स in स्व`, ok: sv.length <= 2 && sv[0] !== gid("स", font)[0], detail: `glyphs ${sv.join(",")}` });
    // 5. Reph: र् in कर्म turns into the reph mark (fewer glyphs than characters).
    const karm = gid("कर्म", font);
    out.push({ name: `${font}: reph in कर्म`, ok: karm.length < "कर्म".length && !karm.includes(gid("र", font)[0]!), detail: `${karm.length} glyphs for ${"कर्म".length} characters` });
  }
  return out;
}

/** Fingerprint of the shaped outlines of every test string (for the snapshot test). */
export function shapingFingerprint() {
  const strings = [...SWAR, ...VYANJAN, ...BARAKHADI_K, ...CONJUNCTS, ...WORDS];
  return Object.fromEntries(
    FONTS.map((font) => [font, Object.fromEntries(strings.map((t) => [t, createHash("sha1").update(shape(t, { size: 100, font }).d).digest("hex").slice(0, 12)]))]),
  );
}
