"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveStrokesAction } from "@/lib/hindi/actions";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";

type Pt = [number, number];
type Box = { minX: number; minY: number; maxX: number; maxY: number };

/**
 * Click on the letter to place the start dot, then click points along each stroke.
 * Points are stored as fractions (0..1) of the letter's ink box, so they work at any size.
 */
export function StrokeEditor({ letter, d, box, initial }: { letter: string; d: string; box: Box; initial: { start: Pt | null; strokes: Pt[][] } }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; message?: string }>();
  const [startPt, setStart] = useState<Pt | null>(initial.start);
  const [strokes, setStrokes] = useState<Pt[][]>(initial.strokes);
  const [current, setCurrent] = useState<Pt[]>([]);
  const [mode, setMode] = useState<"start" | "stroke">(initial.start ? "stroke" : "start");
  const w = box.maxX - box.minX;
  const h = box.maxY - box.minY;
  const pad = Math.max(w, h) * 0.12;
  const toPage = (p: Pt) => [box.minX + p[0] * w, box.minY + p[1] * h] as const;
  const round = (n: number) => Math.round(Math.min(1, Math.max(0, n)) * 1000) / 1000;

  const onClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = e.currentTarget;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM()!.inverse());
    const f: Pt = [round((p.x - box.minX) / w), round((p.y - box.minY) / h)];
    if (mode === "start") {
      setStart(f);
      setMode("stroke");
    } else setCurrent([...current, f]);
  };
  const finishStroke = () => {
    if (current.length >= 2) setStrokes([...strokes, current]);
    setCurrent([]);
  };
  const line = (pts: Pt[]) => pts.map((p) => toPage(p).join(" ")).join(" L");

  return (
    <div className="flex flex-col gap-4">
      {msg?.message ? <Alert tone={msg.ok ? "success" : "error"}>{msg.message}</Alert> : null}
      <p className="text-pencil">
        {mode === "start" ? "Click where the pen starts (the start dot)." : "Click points along the stroke in writing order, then “Finish stroke”. Add more strokes the same way."}
      </p>
      <svg
        viewBox={`${box.minX - pad} ${box.minY - pad} ${w + pad * 2} ${h + pad * 2}`}
        onClick={onClick}
        role="img"
        aria-label={`Letter ${letter}: click to add stroke points`}
        className="max-h-[60vh] w-full max-w-xl cursor-crosshair self-center rounded-md border-2 border-edge bg-white"
      >
        <path d={d} fill="#EEF2F7" stroke="#7A8494" strokeWidth={w / 160} strokeDasharray={`${w / 60} ${w / 70}`} />
        {strokes.map((s, i) => (
          <path key={i} d={`M${line(s)}`} fill="none" stroke="#2E9E5B" strokeWidth={w / 90} strokeLinecap="round" />
        ))}
        {current.length ? <path d={`M${line(current)}`} fill="none" stroke="#1F4FD1" strokeWidth={w / 90} strokeDasharray={`${w / 40}`} /> : null}
        {current.map((p, i) => (
          <circle key={i} cx={toPage(p)[0]} cy={toPage(p)[1]} r={w / 70} fill="#1F4FD1" />
        ))}
        {startPt ? <circle cx={toPage(startPt)[0]} cy={toPage(startPt)[1]} r={w / 28} fill="#2E9E5B" /> : null}
      </svg>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" onClick={() => setMode("start")}>Move start dot</Button>
        <Button type="button" variant="secondary" disabled={current.length < 2} onClick={finishStroke}>Finish stroke</Button>
        <Button type="button" variant="secondary" disabled={!current.length && !strokes.length} onClick={() => (current.length ? setCurrent(current.slice(0, -1)) : setStrokes(strokes.slice(0, -1)))}>Undo</Button>
        <Button type="button" variant="secondary" onClick={() => { setStrokes([]); setCurrent([]); setStart(null); setMode("start"); }}>Clear</Button>
        <Button
          type="button"
          pending={pending}
          disabled={!startPt}
          onClick={() =>
            start(async () => {
              const all = current.length >= 2 ? [...strokes, current] : strokes;
              const r = await saveStrokesAction({ letter, start: startPt, strokes: all });
              setMsg(r);
              setCurrent([]);
              router.refresh();
            })
          }
        >
          Save stroke order
        </Button>
        {initial.start ? (
          <Button type="button" variant="danger" pending={pending} onClick={() => start(async () => { const r = await saveStrokesAction({ letter, start: null, strokes: [] }); setMsg(r); router.refresh(); })}>
            Mark unknown
          </Button>
        ) : null}
      </div>
    </div>
  );
}
