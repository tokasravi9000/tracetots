import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";

/** Shared pieces for Open Graph images (1200×630). */
export const OG_SIZE = { width: 1200, height: 630 };

export async function ogFonts() {
  const dir = path.join(process.cwd(), "src/assets/fonts");
  const [regular, bold] = await Promise.all([
    readFile(path.join(dir, "Andika-Regular.ttf")),
    readFile(path.join(dir, "Andika-Bold.ttf")),
  ]);
  return [
    { name: "Andika", data: regular, weight: 400 as const, style: "normal" as const },
    { name: "Andika", data: bold, weight: 700 as const, style: "normal" as const },
  ];
}

/** The handwriting ruling behind the title: solid, dashed, solid, plus the margin line. */
export function Ruling({ top, height }: { top: number; height: number }) {
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top, height, display: "flex" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 2, background: "#9dbbea" }} />
      <div
        style={{ position: "absolute", left: 0, right: 0, top: height / 2, height: 0, borderTop: "2px dashed #9dbbea" }}
      />
      <div style={{ position: "absolute", left: 0, right: 0, top: height, height: 3, background: "#9dbbea" }} />
    </div>
  );
}
