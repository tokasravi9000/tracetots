"use client";

import { useId, useState } from "react";
import { bucketLabel, type Bucket } from "@/lib/reports/filters";

type Point = { day: string; count: number };

const W = 540;
const H = 210;
const PAD = { top: 22, right: 8, bottom: 28, left: 34 };
const BAR = "#1F4FD1"; // crayon blue, validated against the white surface
const GRID = "#E6EBF1";
const MUTED = "#5B6675";

function niceMax(max: number) {
  if (max <= 4) return 4;
  const pow = 10 ** Math.floor(Math.log10(max));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s * 4 >= max)!;
  return step * 4;
}

const BUCKET_WORD: Record<Bucket, [string, string]> = {
  day: ["day", "days"],
  week: ["week", "weeks"],
  month: ["month", "months"],
};

/**
 * Single-series column chart (one value per day, week or month), with hover/focus tooltips
 * and a table view. `day` holds the ISO date the bucket starts on.
 */
export function ColumnChart({
  title,
  data,
  unit,
  bucket = "day",
  emptyText,
}: {
  title: string;
  data: Point[];
  unit: string;
  bucket?: Bucket;
  /** Shown instead of the bars when every value is 0. */
  emptyText?: string;
}) {
  const id = useId();
  const fmtDay = (iso: string) => bucketLabel(iso, bucket);
  const span = `${data.length} ${BUCKET_WORD[bucket][data.length === 1 ? 0 : 1]}`;
  const [active, setActive] = useState<number | null>(null);
  const max = niceMax(Math.max(0, ...data.map((d) => d.count)));
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const slot = innerW / data.length;
  const barW = Math.min(24, Math.max(2, slot - 2)); // capped thickness, >= 2px gap between bars
  const y = (v: number) => PAD.top + innerH - (v / max) * innerH;
  const peak = data.reduce((best, d, i) => (d.count > (data[best]?.count ?? -1) ? i : best), 0);
  const ticks = [0, max / 4, max / 2, (3 * max) / 4, max];
  const total = data.reduce((s, d) => s + d.count, 0);
  const activePoint = active !== null ? data[active] : null;

  return (
    <figure className="paper relative p-4 sm:p-5" aria-labelledby={`${id}-title`}>
      <figcaption className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <span id={`${id}-title`} className="font-display text-[1.2rem] font-semibold">
          {title}
        </span>
        <span className="text-pencil">
          {total.toLocaleString("en-GB")} in {span}
        </span>
      </figcaption>
      {emptyText && total === 0 ? (
        <p className="text-pencil bg-paper flex min-h-40 items-center justify-center rounded-md px-4 text-center">
          {emptyText}
        </p>
      ) : (
        <div className="relative">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full"
            role="img"
            aria-label={`${title}: ${total} in ${span}. Use the table below for exact values.`}
          >
            {ticks.map((t) => (
              <g key={t}>
                <line
                  x1={PAD.left}
                  x2={W - PAD.right}
                  y1={y(t)}
                  y2={y(t)}
                  stroke={t === 0 ? "#C9D2DD" : GRID}
                  strokeWidth={1}
                />
                <text x={PAD.left - 6} y={y(t) + 4} textAnchor="end" fontSize="12.5" fill={MUTED}>
                  {Number.isInteger(t) ? t : t.toFixed(1)}
                </text>
              </g>
            ))}
            {data.map((d, i) => {
              const x = PAD.left + i * slot + (slot - barW) / 2;
              const top = y(d.count);
              const h = PAD.top + innerH - top;
              const r = Math.min(4, barW / 2, h);
              return (
                <g key={d.day}>
                  {d.count > 0 ? (
                    <path
                      d={`M${x},${top + h} L${x},${top + r} Q${x},${top} ${x + r},${top} L${x + barW - r},${top} Q${x + barW},${top} ${x + barW},${top + r} L${x + barW},${top + h} Z`}
                      fill={BAR}
                      opacity={active === null || active === i ? 1 : 0.45}
                    />
                  ) : null}
                  {/* Hit target: the whole slot, taller than the mark. */}
                  <rect
                    x={PAD.left + i * slot}
                    y={PAD.top}
                    width={slot}
                    height={innerH}
                    fill="transparent"
                    tabIndex={0}
                    aria-label={`${fmtDay(d.day)}: ${d.count} ${unit}`}
                    onMouseEnter={() => setActive(i)}
                    onMouseLeave={() => setActive(null)}
                    onFocus={() => setActive(i)}
                    onBlur={() => setActive(null)}
                    className="focus-visible:stroke-crayon outline-none focus-visible:stroke-2"
                  />
                  {i === peak && d.count > 0 ? (
                    <text
                      x={x + barW / 2}
                      y={top - 6}
                      textAnchor="middle"
                      fontSize="12.5"
                      fontWeight="700"
                      fill="#1D2939"
                    >
                      {d.count}
                    </text>
                  ) : null}
                </g>
              );
            })}
            {[...new Set([0, Math.floor(data.length / 2), data.length - 1])].map((i) => (
              <text
                key={i}
                x={PAD.left + i * slot + slot / 2}
                y={H - 6}
                textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"}
                fontSize="12.5"
                fill={MUTED}
              >
                {fmtDay(data[i]!.day)}
              </text>
            ))}
          </svg>
          {activePoint ? (
            <div
              role="status"
              className="border-edge bg-sheet pointer-events-none absolute top-0 rounded-md border px-3 py-1.5 text-[0.9rem] shadow-[2px_2px_0_0_var(--color-edge)]"
              style={{
                left: `clamp(0px, calc(${((PAD.left + active! * slot + slot / 2) / W) * 100}% - 60px), calc(100% - 130px))`,
              }}
            >
              <span className="text-pencil block">{fmtDay(activePoint.day)}</span>
              <span className="font-semibold tabular-nums">
                {activePoint.count} {unit}
              </span>
            </div>
          ) : null}
        </div>
      )}
      <details className="mt-3">
        <summary className="text-crayon cursor-pointer text-[0.95rem] font-semibold">Show as a table</summary>
        <table className="mt-2 w-full text-left text-[0.92rem] tabular-nums">
          <thead>
            <tr className="border-edge border-b">
              <th scope="col" className="py-1">
                {bucket === "day" ? "Day" : bucket === "week" ? "Week starting" : "Month"}
              </th>
              <th scope="col" className="py-1 text-right">
                {unit}
              </th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.day} className="border-edge border-b border-dashed">
                <td className="py-1">{fmtDay(d.day)}</td>
                <td className="py-1 text-right">{d.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
