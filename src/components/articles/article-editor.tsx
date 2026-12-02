"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import { Editor } from "@tinymce/tinymce-react";
import type { Editor as TinyEditor } from "tinymce";
import { deleteArticleAction, saveArticleAction, uploadArticleImageAction } from "@/lib/articles/actions";
import { readMinutes, slugify, type EmbedKind } from "@/lib/articles/content";
import { checkKeywords, lengthState, parseKeywords, SEO_DESCRIPTION_MAX, SEO_TITLE_MAX, seoDescriptionFor, seoTitleFor } from "@/lib/articles/seo";
import { ARTICLE_TOPICS } from "@/config/parent-corner";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { field } from "@/components/admin/styles";

export type EditorArticle = {
  id?: string;
  title: string;
  slug: string;
  excerpt: string;
  /** HTML */
  body: string;
  topic: string;
  language: "en" | "hi";
  coverKey: string | null;
  coverAlt: string;
  authorName: string;
  status: "DRAFT" | "PUBLISHED";
  /** ISO string or "" */
  publishedAt: string;
  seoTitle: string;
  seoDescription: string;
  /** Comma-separated */
  focusKeywords: string;
};
type Options = Record<EmbedKind, { slug: string; label: string }[]>;

const imgUrl = (key: string) => `/api/articles/images/${key.replace(/^articles\//, "")}`;
/** "2026-12-02T09:30" for <input type="datetime-local"> in the admin's own time zone. */
const toLocalInput = (iso: string) => {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};
const KIND_LABEL: Record<EmbedKind, string> = { worksheet: "Worksheet", pack: "Pack", workbook: "Workbook", drawing: "How to Draw" };
const STATE_CLASS = { ok: "text-success", short: "text-pencil", long: "text-danger" } as const;

/** Text inside the editor matches the public article (font, size, headings, tip boxes). */
const CONTENT_STYLE = `
  body { font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; font-size: 17px; line-height: 1.75; color: #1f2a3a; max-width: 46rem; margin: 1rem auto; padding: 0 1rem; }
  h2 { font-size: 1.6rem; line-height: 1.3; margin: 2rem 0 .75rem; } h3 { font-size: 1.3rem; margin: 1.6rem 0 .5rem; } h4 { font-size: 1.1rem; }
  a { color: #1f56d6; font-weight: 600; }
  blockquote { margin: 1.5rem 0; padding: .75rem 1.25rem; border-left: 4px solid #1f56d6; background: #eaf1ff; border-radius: 0 .5rem .5rem 0; }
  img { max-width: 100%; height: auto; border-radius: .5rem; }
  figure { margin: 1.5rem 0; } figcaption { color: #5b6677; font-size: .9rem; text-align: center; }
  table { border-collapse: collapse; width: 100%; } th, td { border: 1px solid #d9e0ea; padding: .4rem .6rem; }
`;

/** Parent Corner editor: details, TinyMCE text, cards, Search (SEO), draft / publish / schedule. */
export function ArticleEditor({ article, options, siteHost }: { article: EditorArticle; options: Options; siteHost: string }) {
  const router = useRouter();
  const [a, setA] = useState(article);
  const [when, setWhen] = useState(toLocalInput(article.publishedAt));
  const [kind, setKind] = useState<EmbedKind>("worksheet");
  const [msg, setMsg] = useState<{ ok: boolean; text?: string; warnings?: string[] }>();
  const [pending, start] = useTransition();
  const [ready, setReady] = useState(false);
  const editor = useRef<TinyEditor | null>(null);
  const set = <K extends keyof EditorArticle>(k: K, v: EditorArticle[K]) => setA((x) => ({ ...x, [k]: v }));
  const minutes = readMinutes(a.body);
  const live = a.status === "PUBLISHED";
  const scheduled = live && a.publishedAt && new Date(a.publishedAt) > new Date();
  const keywords = useMemo(() => parseKeywords(a.focusKeywords), [a.focusKeywords]);
  const checks = useMemo(() => checkKeywords(a, keywords), [a, keywords]);
  const gTitle = seoTitleFor(a);
  const gDesc = seoDescriptionFor(a);

  const upload = async (f: Blob, name: string) => {
    const fd = new FormData();
    fd.set("image", f, name);
    const r = await uploadArticleImageAction(fd);
    if (!r.ok || !r.key || !r.url) throw new Error(r.message ?? "Upload failed.");
    return { key: r.key, url: r.url };
  };
  const save = (status: EditorArticle["status"], publishedAt = when ? new Date(when).toISOString() : "") =>
    start(async () => {
      const r = await saveArticleAction({ ...a, status, publishedAt });
      setMsg({ ok: r.ok, text: r.message, warnings: r.warnings });
      if (!r.ok) return;
      setA((x) => ({ ...x, status, publishedAt }));
      if (!a.id && r.id) router.replace(`/admin/parents/${r.id}`);
      router.refresh();
    });

  return (
    <div className="flex flex-col gap-5">
      {msg?.text ? (
        <Alert tone={msg.ok ? "success" : "error"}>
          {msg.text}
          {msg.warnings?.length ? (
            <ul className="mt-1 list-disc pl-5">
              {msg.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          ) : null}
        </Alert>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="font-semibold">Title</span>
          <input
            value={a.title}
            maxLength={110}
            onChange={(e) => setA((x) => ({ ...x, title: e.target.value, slug: x.id || x.status === "PUBLISHED" ? x.slug : slugify(e.target.value) }))}
            className={field}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-semibold">Link name</span>
          <input value={a.slug} onChange={(e) => set("slug", e.target.value)} className={field} aria-describedby="slug-help" />
          <span id="slug-help" className="text-pencil text-[0.85rem] break-all">{siteHost}/parents/{a.slug || "…"}</span>
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-semibold">Topic</span>
          <select value={a.topic} onChange={(e) => set("topic", e.target.value)} className={field}>
            {ARTICLE_TOPICS.map((t) => (
              <option key={t.key} value={t.key}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 sm:col-span-2 lg:col-span-4">
          <span className="font-semibold">Summary</span>
          <textarea value={a.excerpt} maxLength={200} rows={2} onChange={(e) => set("excerpt", e.target.value)} className={`${field} py-2`} />
          <span className="text-pencil text-[0.85rem]">{a.excerpt.length}/200 · Shown under the title and on cards (and in Google unless you write a meta description below).</span>
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-semibold">Language</span>
          <select value={a.language} onChange={(e) => set("language", e.target.value as "en" | "hi")} className={field}>
            <option value="en">English</option>
            <option value="hi">Hindi (shown in India only)</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-semibold">Byline</span>
          <input value={a.authorName} maxLength={60} onChange={(e) => set("authorName", e.target.value)} className={field} />
        </label>
        <div className="flex flex-col gap-1 sm:col-span-2">
          <span className="font-semibold">Cover image</span>
          <div className="flex flex-wrap items-center gap-3">
            {a.coverKey ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imgUrl(a.coverKey)} alt="" className="border-edge h-16 w-28 rounded border object-cover" />
            ) : null}
            <label className="border-edge hover:border-crayon inline-flex min-h-11 cursor-pointer items-center rounded-lg border-2 px-3 font-semibold">
              {a.coverKey ? "Change" : "Upload"} cover
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) start(async () => upload(f, f.name).then((r) => set("coverKey", r.key)).catch((err: Error) => setMsg({ ok: false, text: err.message })));
                }}
              />
            </label>
            {a.coverKey ? (
              <button type="button" className="text-pencil hover:text-crayon underline" onClick={() => set("coverKey", null)}>
                Remove
              </button>
            ) : null}
          </div>
          {a.coverKey ? (
            <input value={a.coverAlt} maxLength={160} placeholder="Describe the image, e.g. A child tracing the letter A with a crayon" onChange={(e) => set("coverAlt", e.target.value)} className={field} />
          ) : (
            <span className="text-pencil text-[0.85rem]">Wide images work best (16:9, at least 1200 px). PNG, JPG or WebP, max 5 MB.</span>
          )}
        </div>
      </div>

      <section aria-labelledby="body-h" className="border-edge flex flex-col gap-2 border-t-2 pt-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="body-h" className="text-[1.3rem]">
            Article <span className="text-pencil text-[1rem] font-normal">· {minutes} min read</span>
          </h2>
          <label className="flex flex-col gap-1">
            <span className="text-[0.9rem] font-semibold">Insert a card at the cursor</span>
            <span className="flex gap-2">
              <select value={kind} onChange={(e) => setKind(e.target.value as EmbedKind)} className={field} aria-label="Card type">
                {(Object.keys(KIND_LABEL) as EmbedKind[]).map((k) => (
                  <option key={k} value={k}>
                    {KIND_LABEL[k]}
                  </option>
                ))}
              </select>
              <select
                value=""
                disabled={!ready}
                onChange={(e) => e.target.value && editor.current?.insertContent(`<p>[[${kind}:${e.target.value}]]</p>`)}
                className={`${field} max-w-72`}
                aria-label="Item"
              >
                <option value="">Choose…</option>
                {options[kind].map((o) => (
                  <option key={o.slug} value={o.slug}>
                    {o.label}
                  </option>
                ))}
              </select>
            </span>
          </label>
        </div>
        {!ready ? <p className="text-pencil text-[0.9rem]">Loading the editor…</p> : null}
        <Editor
          tinymceScriptSrc="/tinymce/tinymce.min.js"
          licenseKey="gpl"
          value={a.body}
          onEditorChange={(v) => set("body", v)}
          onInit={(_e, ed) => {
            editor.current = ed;
            setReady(true);
          }}
          init={{
            menubar: false,
            branding: false,
            promotion: false,
            plugins: "lists link image table autolink autoresize wordcount searchreplace code",
            toolbar: "undo redo | blocks | bold italic strikethrough | bullist numlist | blockquote link | image table | removeformat | searchreplace code",
            block_formats: "Paragraph=p; Heading 2=h2; Heading 3=h3; Heading 4=h4",
            min_height: 520,
            autoresize_bottom_margin: 40,
            content_style: CONTENT_STYLE,
            relative_urls: false,
            convert_urls: false,
            link_title: false,
            link_default_protocol: "https",
            image_caption: true,
            image_dimensions: false,
            automatic_uploads: true,
            paste_data_images: true,
            images_file_types: "png,jpg,jpeg,webp",
            images_upload_handler: async (blob) => (await upload(blob.blob(), blob.filename())).url,
            invalid_elements: "script,iframe,object,embed,style,form,input,button",
            table_default_styles: {},
            table_default_attributes: {},
            browser_spellcheck: true,
          }}
        />
        <p className="text-pencil text-[0.85rem]">
          Headings: use “Heading 2” for sections and “Heading 3” inside them. Quotes show as a blue tip box. Pasted text keeps bold, lists and links; colours and fonts are removed when you save.
        </p>
      </section>

      <section aria-labelledby="seo-h" className="border-edge flex flex-col gap-4 border-t-2 pt-4">
        <h2 id="seo-h" className="text-[1.3rem]">Search (SEO)</h2>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-semibold">SEO title (optional)</span>
              <input value={a.seoTitle} maxLength={SEO_TITLE_MAX + 20} placeholder={`${a.title || "Title"} – Parent Corner · TraceTots`} onChange={(e) => set("seoTitle", e.target.value)} className={field} />
              <Counter n={gTitle.length} min={30} max={SEO_TITLE_MAX} what="title" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-semibold">Meta description (optional)</span>
              <textarea value={a.seoDescription} maxLength={SEO_DESCRIPTION_MAX + 40} rows={3} placeholder={a.excerpt || "Uses the summary when empty."} onChange={(e) => set("seoDescription", e.target.value)} className={`${field} py-2`} />
              <Counter n={gDesc.length} min={70} max={SEO_DESCRIPTION_MAX} what="description" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-semibold">Focus keywords</span>
              <input value={a.focusKeywords} placeholder="e.g. pencil grip, how to hold a pencil for kids" onChange={(e) => set("focusKeywords", e.target.value)} className={field} />
              <span className="text-pencil text-[0.85rem]">Separate with commas (up to 8). Used for the checks below; Google ignores keyword tags, so they aren’t printed as one.</span>
            </label>
          </div>
          <div className="flex flex-col gap-3">
            <div>
              <p className="mb-1 font-semibold">Google preview</p>
              <div className="border-edge rounded-lg border-2 bg-white p-4 font-[arial,sans-serif]">
                <p className="text-[0.8rem] text-[#202124]">
                  {siteHost} <span className="text-[#4d5156]">› parents › {a.slug || "…"}</span>
                </p>
                <p className="mt-1 text-[1.2rem] leading-snug text-[#1a0dab]">{gTitle.length > SEO_TITLE_MAX + 5 ? `${gTitle.slice(0, SEO_TITLE_MAX)}…` : gTitle}</p>
                <p className="mt-1 text-[0.9rem] leading-snug text-[#4d5156]">{gDesc.length > SEO_DESCRIPTION_MAX ? `${gDesc.slice(0, SEO_DESCRIPTION_MAX - 3)}…` : gDesc || "Add a summary or meta description."}</p>
              </div>
            </div>
            {checks.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[0.9rem]">
                  <caption className="mb-1 text-left font-semibold">Keyword checks</caption>
                  <thead>
                    <tr className="border-edge border-b-2">
                      <th className="p-1.5">Keyword</th>
                      <th className="p-1.5">Title</th>
                      <th className="p-1.5">Description</th>
                      <th className="p-1.5">Link</th>
                      <th className="p-1.5">1st para</th>
                      <th className="p-1.5">Heading</th>
                      <th className="p-1.5">Times</th>
                    </tr>
                  </thead>
                  <tbody>
                    {checks.map((c) => (
                      <tr key={c.keyword} className="border-edge border-b">
                        <td className="p-1.5 font-semibold">{c.keyword}</td>
                        {(["title", "description", "slug", "intro", "heading"] as const).map((k) => (
                          <td key={k} className={`p-1.5 ${c[k] ? "text-success" : "text-danger"}`}>
                            <span aria-label={c[k] ? "yes" : "no"}>{c[k] ? "✓" : "✗"}</span>
                          </td>
                        ))}
                        <td className={`p-1.5 ${c.count ? "" : "text-danger"}`}>{c.count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="text-pencil mt-1 text-[0.85rem]">Aim for ✓ in the title, description and first paragraph. Write for parents first: use the words naturally, not over and over.</p>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <div className="border-edge flex flex-wrap items-end gap-3 border-t-2 pt-4">
        <p className="mr-auto font-semibold">
          Status:{" "}
          {/* The time is shown in the admin's own time zone, which the server can't know. */}
          <span className={live ? "text-success" : "text-pencil"} suppressHydrationWarning>
            {!live ? "Draft (only admins can see it)" : scheduled ? `Scheduled for ${new Date(a.publishedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}` : "Live"}
          </span>
        </p>
        <label className="flex flex-col gap-1">
          <span className="text-[0.9rem] font-semibold">Publish date (optional, a future date schedules it)</span>
          <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className={field} />
        </label>
        <Button type="button" variant="secondary" pending={pending} onClick={() => save("DRAFT")}>
          {live ? "Unpublish (back to draft)" : "Save draft"}
        </Button>
        <Button type="button" pending={pending} onClick={() => save("PUBLISHED")}>
          {live ? "Save changes" : when && new Date(when) > new Date() ? "Schedule" : "Publish"}
        </Button>
        {a.id && live && !scheduled ? (
          <a href={`/parents/${a.slug}`} target="_blank" rel="noreferrer" className="text-crayon min-h-11 content-center font-semibold underline">
            View on site
          </a>
        ) : null}
        {a.id ? (
          <Button
            type="button"
            variant="danger"
            pending={pending}
            onClick={() => {
              if (!window.confirm(`Delete “${a.title}”? This can't be undone.`)) return;
              start(async () => {
                await deleteArticleAction(a.id);
                router.push("/admin/parents");
                router.refresh();
              });
            }}
          >
            Delete
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function Counter({ n, min, max, what }: { n: number; min: number; max: number; what: string }) {
  const s = lengthState(n, min, max);
  const hint = s === "ok" ? "good length" : s === "short" ? `a bit short (aim for ${min}–${max})` : `Google may cut it off (keep under ${max})`;
  return (
    <span className={`text-[0.85rem] ${STATE_CLASS[s]}`}>
      {n} characters in the {what}: {hint}
    </span>
  );
}
