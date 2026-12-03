import "server-only";
import { db } from "@/lib/db";
import { parseRegion } from "@/lib/region";
import { getRegion } from "@/lib/region/server";
import type { DownloadKind, PaperSize } from "@/generated/prisma/enums";

type Item = { worksheetId?: string | null; kind: DownloadKind; paperSize: PaperSize };

/**
 * The ONLY way to record downloads. One Download row per sheet (for the admin reports),
 * tagged with the user's region, and Worksheet.downloadCount kept in step, in one transaction.
 * Maker sheets (name tracing, counting) have no worksheetId and never store the child's name.
 */
export async function recordDownloads(user: { id: string; region: string | null }, items: Item[]) {
  if (!items.length) return;
  // The profile region wins; otherwise the region cookie / location of this request.
  const region = parseRegion(user.region) ?? (await getRegion()).code;
  const perSheet = new Map<string, number>();
  for (const i of items) if (i.worksheetId) perSheet.set(i.worksheetId, (perSheet.get(i.worksheetId) ?? 0) + 1);

  await db.$transaction([
    db.download.createMany({
      data: items.map((i) => ({
        userId: user.id,
        worksheetId: i.worksheetId ?? null,
        kind: i.kind,
        paperSize: i.paperSize,
        region,
      })),
    }),
    ...[...perSheet].map(([id, n]) =>
      db.worksheet.update({ where: { id }, data: { downloadCount: { increment: n } } }),
    ),
  ]);
}
