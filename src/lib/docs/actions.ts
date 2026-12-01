"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/dal";
import { storage } from "@/lib/storage";
import { imageInfo } from "@/lib/sheets/preview";

type R = { ok: boolean; message?: string; slug?: string; url?: string };
async function admin() {
  const u = await getCurrentUser();
  return u?.role === "ADMIN" ? u : null;
}
const FORBIDDEN: R = { ok: false, message: "Only admins can edit docs." };
const slugRe = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const pageSchema = z.object({
  id: z.string().max(40).optional(),
  title: z.string().trim().min(1, "Add a title.").max(120),
  slug: z.string().trim().toLowerCase().regex(slugRe, "Slug: lowercase letters, numbers and dashes.").max(80),
  group: z.enum(["PROJECT", "AGENTS"]),
  parentId: z.string().max(40).optional().or(z.literal("")),
  content: z.string().max(400_000),
  note: z.string().trim().max(200).optional(),
});

/** Create or save a page. Every save stores a revision (title + content) for history/restore. */
export async function saveDocAction(input: unknown): Promise<R> {
  const me = await admin();
  if (!me) return FORBIDDEN;
  const parsed = pageSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message };
  const d = parsed.data;
  const clash = await db.docPage.findUnique({ where: { slug: d.slug }, select: { id: true } });
  if (clash && clash.id !== d.id) return { ok: false, message: "Another page already uses that slug." };
  const parentId = d.parentId || null;
  if (parentId && parentId === d.id) return { ok: false, message: "A page can’t be its own parent." };
  const data = { title: d.title, slug: d.slug, group: d.group, parentId, content: d.content, updatedById: me.id };
  const page = d.id
    ? await db.docPage.update({ where: { id: d.id }, data })
    : await db.docPage.create({ data: { ...data, order: (await db.docPage.count({ where: { group: d.group, parentId } })) * 10 } });
  await db.docRevision.create({ data: { pageId: page.id, title: page.title, content: page.content, authorId: me.id, note: d.note || (d.id ? null : "Created") } });
  return { ok: true, slug: page.slug, message: "Saved." };
}

const orderSchema = z.array(z.object({ id: z.string().max(40), order: z.number().int(), parentId: z.string().max(40).nullable(), group: z.enum(["PROJECT", "AGENTS"]) })).max(500);

/** Drag-and-drop result: new order, parent and group for every moved page. */
export async function reorderDocsAction(input: unknown): Promise<R> {
  if (!(await admin())) return FORBIDDEN;
  const parsed = orderSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Invalid order." };
  await db.$transaction(parsed.data.map((p) => db.docPage.update({ where: { id: p.id }, data: { order: p.order, parentId: p.parentId, group: p.group } })));
  return { ok: true };
}

export async function deleteDocAction(id: unknown): Promise<R> {
  if (!(await admin())) return FORBIDDEN;
  if (typeof id !== "string") return { ok: false };
  const page = await db.docPage.findUnique({ where: { id }, select: { parentId: true } });
  if (!page) return { ok: true };
  // Children move up one level instead of disappearing.
  await db.docPage.updateMany({ where: { parentId: id }, data: { parentId: page.parentId } });
  await db.docPage.delete({ where: { id } });
  return { ok: true, message: "Deleted." };
}

export async function restoreRevisionAction(revisionId: unknown): Promise<R> {
  const me = await admin();
  if (!me) return FORBIDDEN;
  if (typeof revisionId !== "string") return { ok: false };
  const rev = await db.docRevision.findUnique({ where: { id: revisionId } });
  if (!rev) return { ok: false, message: "Revision not found." };
  const page = await db.docPage.update({ where: { id: rev.pageId }, data: { title: rev.title, content: rev.content, updatedById: me.id } });
  await db.docRevision.create({ data: { pageId: page.id, title: rev.title, content: rev.content, authorId: me.id, note: `Restored version from ${rev.createdAt.toISOString().slice(0, 16).replace("T", " ")}` } });
  return { ok: true, slug: page.slug, message: "Restored." };
}

/** Image for a doc page. Stored privately; served only to admins by /api/admin/docs/images/<key>. */
export async function uploadDocImageAction(form: FormData): Promise<R> {
  if (!(await admin())) return FORBIDDEN;
  const file = form.get("image");
  if (!(file instanceof File) || !file.size) return { ok: false, message: "Choose an image." };
  if (file.size > 5 * 1024 * 1024) return { ok: false, message: "Images must be under 5 MB." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const info = imageInfo(bytes);
  if (!info) return { ok: false, message: "Use PNG, JPG or WebP." };
  const name = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${info.mime.split("/")[1]}`;
  await storage.put(`docs/${name}`, bytes, { contentType: info.mime });
  return { ok: true, url: `/api/admin/docs/images/${name}` };
}
