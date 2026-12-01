/** Tiny 5-field cron matcher (UTC): minute hour day-of-month month day-of-week. Supports *, n, a-b, lists and steps. */
function field(spec: string, value: number, min: number, max: number) {
  return spec.split(",").some((part) => {
    const [range, stepRaw] = part.split("/");
    const step = stepRaw ? Number(stepRaw) : 1;
    let [lo, hi] = [min, max];
    if (range !== "*") {
      const [a, b] = range!.split("-").map(Number);
      lo = a!;
      hi = b ?? (stepRaw ? max : a!);
    }
    return value >= lo && value <= hi && (value - lo) % step === 0;
  });
}

export function isValidCron(expr: string) {
  const parts = expr.trim().split(/\s+/);
  return parts.length === 5 && parts.every((p) => /^(\*|\d+(-\d+)?)(\/\d+)?(,(\*|\d+(-\d+)?)(\/\d+)?)*$/.test(p));
}

export function cronMatches(expr: string, d: Date) {
  const [mi, h, dom, mo, dow] = expr.trim().split(/\s+/);
  return (
    field(mi!, d.getUTCMinutes(), 0, 59) &&
    field(h!, d.getUTCHours(), 0, 23) &&
    field(dom!, d.getUTCDate(), 1, 31) &&
    field(mo!, d.getUTCMonth() + 1, 1, 12) &&
    field(dow!, d.getUTCDay(), 0, 6)
  );
}

/** The most recent time at or before `now` that matches (searches back up to 8 days). */
export function previousRun(expr: string, now: Date): Date | null {
  if (!isValidCron(expr)) return null;
  const t = new Date(now);
  t.setUTCSeconds(0, 0);
  for (let i = 0; i < 8 * 24 * 60; i++) {
    if (cronMatches(expr, t)) return t;
    t.setUTCMinutes(t.getUTCMinutes() - 1);
  }
  return null;
}
