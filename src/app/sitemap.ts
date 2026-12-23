import type { MetadataRoute } from "next";
import { getPublishedSlugs, getTaxonomy } from "@/lib/worksheets/queries";
import { HINDI_GRADES, HINDI_PAGES } from "@/config/hindi-seo";
import { REGION_CODES } from "@/config/regions";
import { SKILL_SECTIONS } from "@/lib/generators";
import { getPublicDrawings } from "@/lib/drawings/queries";
import { getLiveArticleSlugs } from "@/lib/articles/queries";
import { ARTICLE_TOPICS } from "@/config/parent-corner";
import { MATHS_TOPICS } from "@/config/maths-pages";
import { FESTIVALS } from "@/config/festivals";

const base = process.env.APP_URL ?? "http://localhost:3000";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ grades, categories, sections }, sheets, drawings, articles] = await Promise.all([getTaxonomy(), getPublishedSlugs(), getPublicDrawings(), getLiveArticleSlugs()]);
  const page = (path: string, priority: number, changeFrequency: "daily" | "weekly" | "monthly" = "weekly") => ({
    url: `${base}${path}`,
    changeFrequency,
    priority,
  });
  return [
    page("/", 1, "daily"),
    page("/worksheets", 0.9, "daily"),
    page("/new", 0.8, "daily"),
    // Region landing pages (hreflang alternates of each other).
    ...REGION_CODES.map((c) => page(`/${c}`, 0.8)),
    page("/make/name-tracing", 0.9, "monthly"),
    page("/make/counting", 0.8, "monthly"),
    page("/make/blank-paper", 0.8, "monthly"),
    page("/make/maths", 0.8, "monthly"),
    // Maths landing pages: index, topics, topic × class.
    page("/maths", 0.9),
    ...MATHS_TOPICS.map((t) => page(`/maths/${t.slug}`, 0.8)),
    ...MATHS_TOPICS.flatMap((t) => t.grades.map((g) => page(`/maths/${t.slug}/${g}`, 0.7))),
    // Festival pages (online all year, so they build up for next season too).
    page("/festivals", 0.7),
    ...FESTIVALS.map((f) => page(`/festivals/${f.slug}`, 0.8)),
    ...FESTIVALS.flatMap((f) => f.collections.map((c) => page(`/festivals/${f.slug}/${c.slug}`, 0.7))),
    ...categories.map((c) => page(`/worksheets/${c.slug}`, 0.8)),
    ...sections.filter((s) => s.language === "en" && s.categorySlug !== "skills").map((s) => page(`/worksheets/${s.categorySlug}/${s.slug}`, 0.8)),
    // Fine motor skills and workbooks
    page("/skills/fine-motor", 0.9),
    ...SKILL_SECTIONS.map((s) => page(`/skills/${s}`, 0.8)),
    page("/workbooks", 0.9),
    page("/how-to-draw", 0.9),
    // Parent Corner
    page("/parents", 0.8, "weekly"),
    ...ARTICLE_TOPICS.filter((t) => articles.some((a) => a.topic === t.key)).map((t) => page(`/parents/topic/${t.key}`, 0.5)),
    ...articles.map((a) => ({ ...page(`/parents/${a.slug}`, 0.7, "monthly"), lastModified: a.updatedAt })),
    ...drawings.map((d) => page(`/how-to-draw/${d.slug}`, 0.8)),
    // Hindi landing pages (their titles carry the Hindi + English keywords; sitemaps have no keyword field).
    page("/hindi", 0.9, "daily"),
    ...Object.keys(HINDI_GRADES).map((g) => page(`/hindi/${g}`, 0.8)),
    ...Object.keys(HINDI_PAGES).map((s) => page(`/hindi/${s}`, 0.8)),
    ...Object.keys(HINDI_PAGES).flatMap((s) => Object.keys(HINDI_GRADES).map((g) => page(`/hindi/${s}/${g}`, 0.6))),
    ...grades.map((g) => page(`/age/${g.slug}`, 0.8)),
    page("/about", 0.4, "monthly"),
    page("/faq", 0.5, "monthly"),
    page("/contact", 0.3, "monthly"),
    page("/privacy", 0.2, "monthly"),
    page("/terms", 0.2, "monthly"),
    page("/cookies", 0.1, "monthly"),
    ...sheets.map((s) => ({
      url: `${base}/worksheet/${s.slug}`,
      lastModified: s.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
