import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { suggestions, transliterate } from "./transliterate";

describe("name transliteration", () => {
  const best: [string, string][] = [
    ["aarav", "आरव"], ["arjun", "अर्जुन"], ["rohan", "रोहन"], ["ishaan", "इशान"], ["riya", "रिया"], ["priya", "प्रिया"],
    ["ananya", "अनन्या"], ["sanjay", "संजय"], ["ankit", "अंकित"], ["vihaan", "विहान"], ["diya", "दिया"], ["neha", "नेहा"],
    ["aditya", "अदित्या"], ["meera", "मीरा"], ["kavya", "कव्या"], ["Aarav Sharma", "आरव शर्मा"],
  ];
  for (const [latin, hindi] of best) it(`${latin} → ${hindi}`, () => assert.equal(transliterate(latin), hindi));
  it("offers the long ई for names like Kabir and Saanvi", () => {
    assert.ok(suggestions("kabir").includes("कबीर"));
    assert.ok(suggestions("saanvi").includes("सान्वी"));
  });
  it("offers आ at the start and the short final a (Aditya → आदित्य)", () => assert.ok(suggestions("aditya").includes("आदित्य")));
  it("ignores digits and symbols", () => assert.equal(transliterate("ar1jun!"), "अर्जुन"));
});
