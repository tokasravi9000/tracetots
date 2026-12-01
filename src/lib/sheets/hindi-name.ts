import "server-only";
import { MARGIN, contentWidth, header } from "./blocks";
import { createDoc, type PaperSize, type SheetDoc } from "./doc";
import { BODY, devaWidth, practiceRowHi, rowHeight } from "./hindi-blocks";
import { sizeForBodyHeight } from "./devanagari";

/** Letter body per size choice (Big = the 40 mm Nursery minimum). */
const SIZES = { large: BODY["3-4"], medium: BODY["4-5"], small: BODY["5-6"] } as const;
const GAP = 16;
const bottom = (doc: SheetDoc) => doc.height - 48;

/**
 * Hindi name tracing sheet. The name is only drawn, never stored or logged.
 * Call `await ensureShaper()` first. Long names shrink to fit one copy per row.
 */
export function hindiNameSheet(paper: PaperSize, name: string, opts: { size: keyof typeof SIZES; rows: number }): SheetDoc {
  const doc = createDoc(paper, "Hindi name tracing sheet");
  const top = header(doc, "मेरा नाम  ·  Practise writing my name", "Trace the dotted name. Keep the top line on the blue line. Then write it on your own.");
  const width = contentWidth(doc);
  let size = sizeForBodyHeight(SIZES[opts.size]);
  const w = devaWidth(name, size);
  if (w > width - 20) size *= (width - 20) / w; // always at least one full copy per row
  const step = rowHeight(size) + GAP;
  const rows = Math.max(1, Math.min(opts.rows, Math.floor((bottom(doc) - top - 6) / step)));
  let y = top + 6;
  for (let r = 0; r < rows; r++) {
    const last = r === rows - 1 && rows > 2;
    practiceRowHi(doc, name, MARGIN, y, width, size, { model: r === 0, blank: last });
    y += step;
  }
  return doc;
}

/** How many rows fit for a size (for the maker's "lines" picker). */
export function maxHindiNameRows(paper: PaperSize, size: keyof typeof SIZES) {
  const doc = createDoc(paper, "");
  const step = rowHeight(sizeForBodyHeight(SIZES[size])) + GAP;
  return Math.max(2, Math.min(8, Math.floor((bottom(doc) - 142 - 6) / step)));
}
