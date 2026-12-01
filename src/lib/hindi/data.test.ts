/** Checks on the Hindi default data in /data/hindi (runs in npm test). */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

const words = JSON.parse(readFileSync(path.join(process.cwd(), "data/hindi/words.json"), "utf8"));
type W = { word: string; meaning: string; art: string | null };

describe("Hindi word lists", () => {
  it("every word in a matra list contains that matra", () => {
    const bad = Object.entries(words.byMatra.items as Record<string, W[]>).flatMap(([m, ws]) => ws.filter((w) => !w.word.includes(m)).map((w) => `${m}: ${w.word}`));
    assert.deepEqual(bad, []);
  });
  it("every picture word starts with its letter", () => {
    const bad = Object.entries(words.byLetter.items as Record<string, W[]>).flatMap(([l, ws]) => ws.filter((w) => !w.word.startsWith(l)).map((w) => `${l}: ${w.word}`));
    assert.deepEqual(bad, []);
  });
  it("words without matra really have no matra", () => {
    const MATRA = /[ा-ौंःँ]/;
    const bad = [...words.noMatra2.items, ...words.noMatra3.items].filter((w: W) => MATRA.test(w.word)).map((w: W) => w.word);
    assert.deepEqual(bad, []);
  });
  it("only Devanagari inside Hindi words", () => {
    const all: W[] = [...Object.values(words.byLetter.items as Record<string, W[]>).flat(), ...Object.values(words.byMatra.items as Record<string, W[]>).flat(), ...words.noMatra2.items, ...words.noMatra3.items];
    assert.deepEqual(all.filter((w) => !/^[ऀ-ॿ ]+$/.test(w.word)).map((w) => w.word), []);
  });
});
