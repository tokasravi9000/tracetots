import { makerResponse } from "@/lib/makers/respond";
import { buildMathsSheet } from "@/lib/sheets/maths-sheet";
import { toSheetOptions } from "@/lib/maths/options";
import { mathsSheetSchema } from "@/lib/validation/makers";

/** Maths sheet PDF (or PNGs with ?as=png): the sheet, then the answer key. Login, rate limit and monthly quota as for the other makers. */
export async function POST(request: Request) {
  return makerResponse(request, mathsSheetSchema, "MATHS", (input) => {
    const { pages, answers } = buildMathsSheet(toSheetOptions(input));
    return {
      doc: pages[0]!,
      more: [...pages.slice(1), answers],
      filename: `tracetots-maths-${input.op}-${input.seed}.pdf`,
      pageNames: [...pages.map((_, i) => (pages.length > 1 ? `sheet-page-${i + 1}` : "sheet")), "answer-key"],
    };
  });
}
