import { makerResponse } from "@/lib/makers/respond";
import { nameTracingSheet } from "@/lib/sheets/templates";
import { nameSheetSchema } from "@/lib/validation/makers";

export async function POST(request: Request) {
  return makerResponse(request, nameSheetSchema, "NAME_TRACING", (input) => ({
    doc: nameTracingSheet(input.paper, input.name, input),
    // Generic file name: the child's name stays out of download folders and logs.
    filename: "tracetots-name-sheet.pdf",
  }));
}
