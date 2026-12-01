"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type State = { status: "idle" | "working" | "done" | "error" | "login" | "limit"; message?: string };

/** POSTs maker options, then saves the returned PDF. Handles "please sign in". */
export function usePdfDownload(endpoint: string, filename: string) {
  const [state, setState] = useState<State>({ status: "idle" });
  const router = useRouter();

  async function download(body: unknown) {
    setState({ status: "working" });
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.status === 401) return setState({ status: "login" });
      if (res.status === 402) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        return setState({ status: "limit", message: data.error });
      }
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        return setState({ status: "error", message: data.error ?? "Something went wrong. Please try again." });
      }
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setState({ status: "done", message: "Your sheet is downloading. Print it and have fun!" });
      router.refresh(); // update "sheets left this month"
    } catch {
      setState({ status: "error", message: "We couldn’t reach TraceTots. Check your connection and try again." });
    }
  }

  return { state, download };
}
