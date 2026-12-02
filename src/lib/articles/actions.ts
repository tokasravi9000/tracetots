"use server";

import { revalidateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/dal";
import { storage } from "@/lib/storage";
import { imageInfo } from "@/lib/sheets/preview";
import { TOPIC_KEYS } from "@/config/parent-corner";
import { embedRefs, htmlText, readMinutes, sanitizeArticleHtml } from "./content";
import { parseKeywords, SEO_DESCRIPTION_MAX, SEO_TITLE_MAX } from "./seo";
import { getEmbedCards } from "./queries";

type R = { ok: boolean; message?: string; id?: string; slug?: string; url?: string; key?: string; warnings?: string[] };
const FORBIDDEN: R = { ok: false, message: "Only admins can edit Parent Corner." };
async function admin() {
  const u = await getCurrentUser();
  return u?.role === "ADMIN" ? u : null;
}

const schema = z.object({
  id: z.string().max(40).optional(),
  title: z.string().trim().min(5, "Add a title (at least 5 characters).").max(110),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Link name: lowercase letters, numbers and dashes.")
    .max(80)
    .refine((s) => s !== "topic", "That link name is reserved. Choose another."),
  excerpt: z.string().trim().min(20, "Add a short summary (20+ characters): it shows on cards and in Google.").max(200),
  body: z.string().max(300_000),
  seoTitle: z.string().trim().max(SEO_TITLE_MAX + 20, `Keep the SEO title under ${SEO_TITLE_MAX} characters.`).optional().default(""),
  seoDescription: z.string().trim().max(SEO_DESCRIPTION_MAX + 40, `Keep the meta description under ${SEO_DESCRIPTION_MAX} characters.`).optional().default(""),
  focusKeywords: z.string().max(600).optional().default(""),
  topic: z.enum(TOPIC_KEYS),
  language: z.enum(["en", "hi"]),
  coverKey: z.string().regex(/^articles\/[a-z0-9-]+\.(png|jpeg|webp)$/).nullable().optional(),
  coverAlt: z.string().trim().max(160).default(""),
  authorName: z.string().trim().min(2).max(60).default("TraceTots team"),
  status: z.enum(["DRAFT", "PUBLISHED"]),
  /** ISO date-time; a future one schedules the article. Empty = now when publishing. */
  publishedAt: z.string().max(40).optional().or(z.literal("")),
});

/** Create or save an article. The HTML is cleaned before it is stored. Publishing needs a cover alt text if there is a cover. */
export async function saveArticleAction(input: unknown): Promise<R> {
  const me = await admin();
  if (!me) return FORBIDDEN;
  const p = schema.safeParse(input);
  if (!p.success) return { ok: false, message: p.error.issues[0]?.message };
  const d = { ...p.data, body: sanitizeArticleHtml(p.data.body) };
  const clash = await db.article.findUnique({ where: { slug: d.slug }, select: { id: true } });
  if (clash && clash.id !== d.id) return { ok: false, message: "Another article already uses that link name." };
  if (d.status === "PUBLISHED" && d.coverKey && !d.coverAlt) return { ok: false, message: "Describe the cover image (alt text) before publishing." };
  if (d.status === "PUBLISHED" && htmlText(d.body).length < 200) return { ok: false, message: "The article is very short. Write at least a few paragraphs before publishing." };

  let publishedAt: Date | null = null;
  if (d.publishedAt) {
    publishedAt = new Date(d.publishedAt);
    if (Number.isNaN(publishedAt.getTime())) return { ok: false, message: "That publish date isn't valid." };
  }
  if (d.status === "PUBLISHED" && !publishedAt) publishedAt = new Date();

  const data = {
    title: d.title,
    slug: d.slug,
    excerpt: d.excerpt,
    body: d.body,
    seoTitle: d.seoTitle || null,
    seoDescription: d.seoDescription || null,
    focusKeywords: parseKeywords(d.focusKeywords),
    topic: d.topic,
    language: d.language,
    coverKey: d.coverKey ?? null,
    coverAlt: d.coverAlt,
    authorName: d.authorName,
    status: d.status,
    publishedAt,
    readMinutes: readMinutes(d.body),
    updatedById: me.id,
  };
  const row = d.id ? await db.article.update({ where: { id: d.id }, data }) : await db.article.create({ data });
  revalidateTag("articles", "max");

  // Cards that won't show (wrong slug or not published) are reported, not blocking.
  const refs = embedRefs(d.body);
  const found = await getEmbedCards(refs);
  const warnings = refs.filter((r) => !found.has(`${r.kind}:${r.slug}`)).map((r) => `[[${r.kind}:${r.slug}]] wasn't found or isn't published, so it won't show.`);

  const when = row.publishedAt && row.publishedAt > new Date() ? `scheduled for ${row.publishedAt.toUTCString().slice(0, 22)} UTC` : "live";
  return {
    ok: true,
    id: row.id,
    slug: row.slug,
    message: row.status === "PUBLISHED" ? `Published (${when}).` : "Saved as a draft. Only admins can see it.",
    warnings,
  };
}

export async function deleteArticleAction(id: unknown): Promise<R> {
  if (!(await admin())) return FORBIDDEN;
  const p = z.string().max(40).safeParse(id);
  if (!p.success) return { ok: false, message: "Bad request." };
  await db.article.delete({ where: { id: p.data } }).catch(() => null);
  revalidateTag("articles", "max");
  return { ok: true, message: "Article deleted." };
}

/** Upload a cover or in-text image (PNG, JPG or WebP, max 5 MB). Images are public once used in a live article. */
export async function uploadArticleImageAction(form: FormData): Promise<R> {
  if (!(await admin())) return FORBIDDEN;
  const file = form.get("image");
  if (!(file instanceof File) || !file.size) return { ok: false, message: "Choose an image." };
  if (file.size > 5 * 1024 * 1024) return { ok: false, message: "Images must be under 5 MB." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const info = imageInfo(bytes);
  if (!info) return { ok: false, message: "Use PNG, JPG or WebP." };
  const name = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${info.mime.split("/")[1]}`;
  const key = `articles/${name}`;
  await storage.put(key, bytes, { contentType: info.mime, cacheControl: "public, max-age=31536000, immutable" });
  return { ok: true, key, url: `/api/articles/images/${name}` };
}
