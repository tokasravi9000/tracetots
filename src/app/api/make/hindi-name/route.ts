import { makerResponse } from "@/lib/makers/respond";
import { ensureShaper } from "@/lib/sheets/devanagari";
import { hindiNameSheet } from "@/lib/sheets/hindi-name";
import { hindiNameSheetSchema } from "@/lib/validation/makers";

/** Hindi name tracing PDF. Same rules as the English maker: sign-in, quota, nothing stored or logged. */
export async function POST(request: Request) {
  await ensureShaper();
  return makerResponse(request, hindiNameSheetSchema, "NAME_TRACING", (input) => ({
    doc: hindiNameSheet(input.paper, input.name, input),
    filename: "tracetots-hindi-name-sheet.pdf", // generic: the name stays out of file names
  }));
}
