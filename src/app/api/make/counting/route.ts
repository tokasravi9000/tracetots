import { makerResponse } from "@/lib/makers/respond";
import { countingMakerSheet } from "@/lib/sheets/templates";
import type { ShapeName } from "@/lib/sheets/shapes";
import { countingSheetSchema } from "@/lib/validation/makers";

export async function POST(request: Request) {
  return makerResponse(request, countingSheetSchema, "COUNTING", (input) => ({
    doc: countingMakerSheet(input.paper, input.picture as ShapeName, input.max as 5 | 10 | 20, input.seed),
    filename: `tracetots-counting-1-to-${input.max}.pdf`,
  }));
}
