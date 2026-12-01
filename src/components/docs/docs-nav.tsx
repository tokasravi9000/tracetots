"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { reorderDocsAction } from "@/lib/docs/actions";
import type { DocNode } from "@/lib/docs/queries";

type Group = "PROJECT" | "AGENTS";
type Flat = { id: string; parentId: string | null; group: Group };

/**
 * Docs navigation with two groups. Drag a page onto another page to place it just
 * before it (same parent and group); drop on a group heading to move it to the end
 * of that group. Keyboard: the ↑ ↓ buttons move a page within its list.
 */
export function DocsNav({ tree }: { tree: Record<Group, DocNode[]> }) {
  const pathname = usePathname();
  const router = useRouter();
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [, start] = useTransition();

  const all: (DocNode & { group: Group })[] = [];
  const walk = (nodes: DocNode[]) => nodes.forEach((n) => { all.push(n as DocNode & { group: Group }); walk(n.children); });
  walk(tree.PROJECT);
  walk(tree.AGENTS);
  const siblings = (parentId: string | null, group: Group) => all.filter((n) => n.parentId === parentId && n.group === group).sort((a, b) => a.order - b.order);

  const save = (list: Flat[]) =>
    start(async () => {
      await reorderDocsAction(list.map((n, i) => ({ id: n.id, order: (i + 1) * 10, parentId: n.parentId, group: n.group })));
      router.refresh();
    });

  const dropBefore = (target: DocNode & { group: Group }) => {
    if (!dragId || dragId === target.id) return;
    const moving = all.find((n) => n.id === dragId)!;
    const list = siblings(target.parentId, target.group).filter((n) => n.id !== dragId);
    const at = list.findIndex((n) => n.id === target.id);
    list.splice(at, 0, { ...moving, parentId: target.parentId, group: target.group });
    save(list.map((n) => ({ id: n.id, parentId: target.parentId, group: target.group })));
  };
  const dropOnGroup = (group: Group) => {
    if (!dragId) return;
    const list = siblings(null, group).filter((n) => n.id !== dragId).map((n) => ({ id: n.id, parentId: null, group }));
    list.push({ id: dragId, parentId: null, group });
    save(list);
  };
  const move = (node: DocNode & { group: Group }, dir: -1 | 1) => {
    const list = siblings(node.parentId, node.group);
    const i = list.findIndex((n) => n.id === node.id);
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j]!, list[i]!];
    save(list.map((n) => ({ id: n.id, parentId: n.parentId, group: n.group })));
  };

  const Item = ({ node, depth }: { node: DocNode; depth: number }) => {
    const n = node as DocNode & { group: Group };
    const active = pathname === `/admin/docs/${n.slug}` || pathname.startsWith(`/admin/docs/${n.slug}/`);
    return (
      <li>
        <div
          draggable
          onDragStart={() => setDragId(n.id)}
          onDragEnd={() => { setDragId(null); setOverId(null); }}
          onDragOver={(e) => { e.preventDefault(); setOverId(n.id); }}
          onDragLeave={() => setOverId(null)}
          onDrop={(e) => { e.preventDefault(); dropBefore(n); setOverId(null); }}
          className={`group flex items-center gap-1 rounded-md ${overId === n.id && dragId !== n.id ? "border-t-2 border-crayon" : "border-t-2 border-transparent"}`}
          style={{ paddingLeft: depth * 14 }}
        >
          <Link href={`/admin/docs/${n.slug}`} aria-current={active ? "page" : undefined} className="min-h-9 flex-1 rounded-md px-2 py-1.5 text-[0.95rem] hover:bg-paper aria-[current=page]:bg-tint-tracing aria-[current=page]:font-semibold aria-[current=page]:text-crayon">
            {n.title}
          </Link>
          <span className="flex opacity-0 group-hover:opacity-100 focus-within:opacity-100">
            <button type="button" onClick={() => move(n, -1)} aria-label={`Move ${n.title} up`} className="rounded px-1 text-pencil hover:text-crayon">↑</button>
            <button type="button" onClick={() => move(n, 1)} aria-label={`Move ${n.title} down`} className="rounded px-1 text-pencil hover:text-crayon">↓</button>
          </span>
        </div>
        {node.children.length ? (
          <ul>{[...node.children].sort((a, b) => a.order - b.order).map((c) => <Item key={c.id} node={c} depth={depth + 1} />)}</ul>
        ) : null}
      </li>
    );
  };

  const GroupBlock = ({ group, title, icon }: { group: Group; title: string; icon: React.ReactNode }) => (
    <section aria-label={title}>
      <h2
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); dropOnGroup(group); }}
        className="mb-1 flex items-center gap-2 px-2 font-display text-[1.05rem] font-bold"
      >
        {icon}
        {title}
      </h2>
      <ul>{[...tree[group]].sort((a, b) => a.order - b.order).map((n) => <Item key={n.id} node={n} depth={0} />)}</ul>
    </section>
  );

  return (
    <nav aria-label="Docs" className="flex flex-col gap-6">
      <GroupBlock group="PROJECT" title="Project docs" icon={<span aria-hidden="true">📘</span>} />
      <div className="rounded-lg border-2 border-dashed border-ruling p-2">
        <GroupBlock group="AGENTS" title="Agents" icon={<span aria-hidden="true">🤖</span>} />
      </div>
    </nav>
  );
}
