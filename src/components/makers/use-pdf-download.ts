"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { unzipSync } from "fflate";

type State = { status: "idle" | "working" | "done" | "error" | "login" | "limit"; message?: string };

function save(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** The file name the server chose (Content-Disposition), if any. */
const serverName = (res: Response) => /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") ?? "")?.[1];

/**
 * POSTs maker options, then saves the returned file. Handles "please sign in".
 * A ZIP (several PNG pages) is opened here and each image saved as its own file.
 */
export function usePdfDownload(
  endpoint: string,
  filename: string,
  doneMessage = "Your sheet is downloading. Print it and have fun!",
) {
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
      const blob = await res.blob();
      if (res.headers.get("Content-Type") === "application/zip") {
        const files = unzipSync(new Uint8Array(await blob.arrayBuffer()));
        for (const [name, bytes] of Object.entries(files)) {
          save(new Blob([new Uint8Array(bytes)], { type: "image/png" }), name);
          await new Promise((r) => setTimeout(r, 400)); // browsers drop downloads started all at once
        }
      } else {
        // PDFs keep the maker's fixed name (as before); images use the name the server gave.
        save(blob, blob.type === "application/pdf" ? filename : (serverName(res) ?? filename));
      }
      setState({ status: "done", message: doneMessage });
      router.refresh(); // update "sheets left this month"
    } catch {
      setState({ status: "error", message: "We couldn’t reach TraceTots. Check your connection and try again." });
    }
  }

  return { state, download };
}
