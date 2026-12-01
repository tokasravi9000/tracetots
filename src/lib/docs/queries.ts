import "server-only";
import { db } from "@/lib/db";
import type { DocGroup } from "@/generated/prisma/enums";

export type DocNode = { id: string; title: string; slug: string; group: DocGroup; parentId: string | null; order: number; children: DocNode[] };

/** All pages as two trees (PROJECT, AGENTS), ordered. Admin-only callers. */
export async function getDocTree() {
  const pages = await db.docPage.findMany({ select: { id: true, title: true, slug: true, group: true, parentId: true, order: true }, orderBy: [{ order: "asc" }, { title: "asc" }] });
  const byId = new Map<string, DocNode>(pages.map((p) => [p.id, { ...p, children: [] }]));
  const roots: Record<DocGroup, DocNode[]> = { PROJECT: [], AGENTS: [] };
  for (const node of byId.values()) {
    const parent = node.parentId ? byId.get(node.parentId) : null;
    if (parent && parent.group === node.group) parent.children.push(node);
    else roots[node.group].push(node);
  }
  return roots;
}

export function getDocBySlug(slug: string) {
  return db.docPage.findUnique({ where: { slug }, include: { updatedBy: { select: { name: true, email: true } }, parent: { select: { slug: true, title: true } } } });
}

/** Simple full-text search over titles and content, with a short snippet around the first match. */
export async function searchDocs(q: string) {
  const term = q.trim().slice(0, 80);
  if (!term) return [];
  const rows = await db.docPage.findMany({
    where: { OR: [{ title: { contains: term, mode: "insensitive" } }, { content: { contains: term, mode: "insensitive" } }] },
    select: { slug: true, title: true, group: true, content: true },
    take: 50,
  });
  return rows.map((r) => {
    const i = r.content.toLowerCase().indexOf(term.toLowerCase());
    const snippet = i >= 0 ? `${i > 60 ? "…" : ""}${r.content.slice(Math.max(0, i - 60), i + term.length + 90).replace(/\s+/g, " ")}…` : r.content.slice(0, 140);
    return { slug: r.slug, title: r.title, group: r.group, snippet, titleMatch: r.title.toLowerCase().includes(term.toLowerCase()) };
  }).sort((a, b) => Number(b.titleMatch) - Number(a.titleMatch));
}
