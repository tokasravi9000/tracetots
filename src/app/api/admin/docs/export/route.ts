import { NextResponse } from "next/server";
import { strToU8, zipSync } from "fflate";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/dal";
import { autoMarkdown } from "@/lib/docs/auto";

/** "Export all docs": one Markdown file per page (with front matter), auto-generated parts included as a snapshot. */
export async function GET() {
  if ((await getCurrentUser())?.role !== "ADMIN") return new NextResponse(null, { status: 404 });
  const pages = await db.docPage.findMany({ orderBy: [{ group: "asc" }, { order: "asc" }], include: { parent: { select: { slug: true } } } });
  const files: Record<string, Uint8Array> = {};
  for (const p of pages) {
    const auto = await autoMarkdown(p.autoKey);
    const front = ["---", `title: ${JSON.stringify(p.title)}`, `slug: ${p.slug}`, `group: ${p.group}`, `parent: ${p.parent?.slug ?? ""}`, `order: ${p.order}`, `updated: ${p.updatedAt.toISOString()}`, "---", ""].join("\n");
    const body = auto ? `${p.content}\n\n## Auto-generated (snapshot ${new Date().toISOString().slice(0, 10)})\n\n${auto}\n` : p.content;
    files[`tracetots-docs/${p.group.toLowerCase()}/${p.slug}.md`] = strToU8(front + body);
  }
  const zip = zipSync(files, { level: 6 });
  return new NextResponse(new Uint8Array(zip), {
    headers: { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="tracetots-docs-${new Date().toISOString().slice(0, 10)}.zip"`, "Cache-Control": "no-store" },
  });
}
