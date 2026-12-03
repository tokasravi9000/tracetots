"use client";

import { useEffect } from "react";

/** Counts a page view once per browser tab session. Renders nothing. */
export function ViewPing({ worksheetId }: { worksheetId: string }) {
  useEffect(() => {
    const key = `tt-viewed:${worksheetId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // Storage blocked: still count it.
    }
    void fetch(`/api/worksheets/${worksheetId}/view`, { method: "POST", keepalive: true }).catch(() => {});
  }, [worksheetId]);
  return null;
}
