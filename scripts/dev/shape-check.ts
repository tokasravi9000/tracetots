import { ensureShaper, shape } from "@/lib/sheets/devanagari";
async function main() {
  await ensureShaper();
  for (const f of ["text", "trace"] as const) {
    const s = shape("स्वर अ – Hindi A 1", { size: 100, font: f });
    console.log(f, "missing glyphs:", s.glyphs.filter((g) => g.gid === 0).length, "of", s.glyphs.length);
  }
  for (const t of ["अः", "ङ", "क्ष", "ज्ञ", "ऋ", "औ", "ढ", "ठ"]) { const b = shape(t, { size: 174, font: "trace" }); console.log(t, (b.box.maxX - b.box.minX).toFixed(0), "pt wide"); }
}
main();
