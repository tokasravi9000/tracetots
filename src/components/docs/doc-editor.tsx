"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import { deleteDocAction, saveDocAction, uploadDocImageAction } from "@/lib/docs/actions";
import { renderMarkdown } from "@/lib/docs/markdown";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";

type Page = { id?: string; title: string; slug: string; group: "PROJECT" | "AGENTS"; parentId: string | null; content: string; autoKey?: string | null };
type Option = { id: string; slug: string; title: string; group: string };

const input = "min-h-11 rounded-lg border-2 border-edge bg-sheet px-3";

/** Markdown editor with live preview, image upload and internal links. */
export function DocEditor({ page, pages }: { page: Page; pages: Option[] }) {
  const router = useRouter();
  const [title, setTitle] = useState(page.title);
  const [slug, setSlug] = useState(page.slug);
  const [group, setGroup] = useState(page.group);
  const [parentId, setParentId] = useState(page.parentId ?? "");
  const [content, setContent] = useState(page.content);
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text?: string }>();
  const [pending, start] = useTransition();
  const area = useRef<HTMLTextAreaElement>(null);
  const preview = useMemo(() => renderMarkdown(content).html, [content]);

  const insert = (text: string) => {
    const el = area.current;
    const at = el?.selectionStart ?? content.length;
    setContent(content.slice(0, at) + text + content.slice(el?.selectionEnd ?? at));
  };

  return (
    <div className="flex flex-col gap-4">
      {msg?.text ? <Alert tone={msg.ok ? "success" : "error"}>{msg.text}</Alert> : null}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="flex flex-col gap-1 lg:col-span-2"><span className="font-semibold">Title</span>
          <input value={title} onChange={(e) => { setTitle(e.target.value); if (!page.id) setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")); }} className={input} />
        </label>
        <label className="flex flex-col gap-1"><span className="font-semibold">Slug</span><input value={slug} onChange={(e) => setSlug(e.target.value)} className={input} /></label>
        <label className="flex flex-col gap-1"><span className="font-semibold">Group</span>
          <select value={group} onChange={(e) => setGroup(e.target.value as Page["group"])} className={input}><option value="PROJECT">Project docs</option><option value="AGENTS">Agents</option></select>
        </label>
        <label className="flex flex-col gap-1 lg:col-span-2"><span className="font-semibold">Parent page</span>
          <select value={parentId} onChange={(e) => setParentId(e.target.value)} className={input}>
            <option value="">(top level)</option>
            {pages.filter((p) => p.id !== page.id && p.group === group).map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 lg:col-span-2"><span className="font-semibold">Link to another page</span>
          <select value="" onChange={(e) => e.target.value && insert(`[[${e.target.value}]]`)} className={input}>
            <option value="">Insert [[link]]…</option>
            {pages.map((p) => <option key={p.id} value={p.slug}>{p.title}</option>)}
          </select>
        </label>
      </div>
      {page.autoKey ? <p className="rounded-md bg-paper p-2 text-[0.95rem] text-pencil">This page also shows an auto-generated block ({page.autoKey}) above your notes. It isn’t editable here.</p> : null}
      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border-2 border-edge px-3 py-1.5 font-semibold hover:border-crayon">
          Upload image
          <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const fd = new FormData();
            fd.set("image", f);
            start(async () => {
              const r = await uploadDocImageAction(fd);
              if (r.ok && r.url) insert(`\n![${f.name.replace(/\.[^.]+$/, "")}](${r.url})\n`);
              else setMsg({ ok: false, text: r.message });
            });
          }} />
        </label>
        <span className="text-[0.9rem] text-pencil">Markdown: ## headings, **bold**, `code`, ```ts code blocks```, | tables |, [[page-slug]] links.</span>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <label className="flex flex-col gap-1"><span className="font-semibold">Markdown</span>
          <textarea ref={area} value={content} onChange={(e) => setContent(e.target.value)} rows={28} spellCheck className="rounded-lg border-2 border-edge bg-sheet p-3 font-mono text-[0.9rem] leading-relaxed" />
        </label>
        <div className="flex flex-col gap-1"><span className="font-semibold">Preview</span>
          <div className="docs-prose min-h-[20rem] overflow-auto rounded-lg border-2 border-edge bg-sheet p-4" dangerouslySetInnerHTML={{ __html: preview }} />
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex min-w-64 flex-1 flex-col gap-1"><span className="font-semibold">What changed? (optional)</span><input value={note} onChange={(e) => setNote(e.target.value)} className={input} /></label>
        <Button type="button" pending={pending} onClick={() => start(async () => {
          const r = await saveDocAction({ id: page.id, title, slug, group, parentId, content, note });
          setMsg({ ok: r.ok, text: r.message });
          if (r.ok && r.slug) router.push(`/admin/docs/${r.slug}`);
        })}>Save page</Button>
        {page.id ? (
          <Button type="button" variant="danger" pending={pending} onClick={() => {
            if (!window.confirm(`Delete “${title}”? Its history is deleted too. Child pages move up one level.`)) return;
            start(async () => { await deleteDocAction(page.id); router.push("/admin/docs"); router.refresh(); });
          }}>Delete page</Button>
        ) : null}
      </div>
    </div>
  );
}
