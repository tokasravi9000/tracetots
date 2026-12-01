/**
 * Devanagari shaping regression test.
 *   npm test                          # fails if matras, conjuncts or glyph shapes change
 *   UPDATE_SNAPSHOTS=1 npm test       # accept a deliberate change (new font version)
 */
import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { ensureShaper } from "@/lib/sheets/devanagari";
import { runShapingChecks, shapingFingerprint } from "./checks";

const SNAP = path.join(process.cwd(), "src/lib/hindi/__snapshots__/shaping.json");

describe("Devanagari shaping", () => {
  before(async () => {
    await ensureShaper();
  });
  it("passes every structural check (matras, conjuncts, half forms, reph, no missing glyphs)", () => {
    const failed = runShapingChecks().filter((c) => !c.ok);
    assert.deepEqual(failed, []);
  });
  it("draws exactly the same outlines as the approved snapshot", () => {
    const now = shapingFingerprint();
    if (process.env.UPDATE_SNAPSHOTS === "1" || !existsSync(SNAP)) {
      writeFileSync(SNAP, JSON.stringify(now, null, 2) + "\n");
      return;
    }
    const was = JSON.parse(readFileSync(SNAP, "utf8")) as typeof now;
    const changed = Object.keys(now).flatMap((font) => Object.keys(now[font]!).filter((t) => now[font]![t] !== was[font]?.[t]).map((t) => `${font}:${t}`));
    assert.deepEqual(changed, [], `Glyph outlines changed for: ${changed.join(" ")}. Check /admin/hindi/test, then UPDATE_SNAPSHOTS=1 npm test if it is intended.`);
  });
});
