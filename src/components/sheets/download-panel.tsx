"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { toggleFavoriteAction } from "@/lib/worksheets/actions";
import { Button } from "@/components/ui/button";

type Paper = "A4" | "LETTER";
type Format = "pdf" | "png";

type Props = {
  worksheetId: string;
  slug: string;
  signedIn: boolean;
  defaultPaper: Paper;
  paperSizes: Paper[];
  initiallySaved: boolean;
  isPremium: boolean;
  /** Offer "Download as image (PNG)" next to the PDF. */
  imageDownload: boolean;
  /** Packs that include this sheet (for the upgrade prompt). */
  packs: { slug: string; title: string }[];
};

const loginUrl = (returnTo: string) => `/login?callbackUrl=${encodeURIComponent(returnTo)}`;

/** Paper choice, "Download sheet", "Download as image" and "Save". Starts the download automatically after sign-in. */
export function DownloadPanel({ worksheetId, slug, signedIn, defaultPaper, paperSizes, initiallySaved, isPremium, imageDownload, packs }: Props) {
  const [upgrade, setUpgrade] = useState(false);
  const router = useRouter();
  const params = useSearchParams();
  const requested = params.get("download");
  const requestedFormat: Format = params.get("as") === "png" && imageDownload ? "png" : "pdf";
  const [paper, setPaper] = useState<Paper>(requested === "LETTER" || requested === "A4" ? requested : defaultPaper);
  const [status, setStatus] = useState<{ tone: "info" | "error"; text: string }>();
  const [downloading, setDownloading] = useState<Format | null>(null);
  const [saved, setSaved] = useState(initiallySaved);
  const [saving, startSaving] = useTransition();
  const autoStarted = useRef(false);

  async function download(size: Paper, format: Format = "pdf") {
    // Where to come back to after sign-in, so the same download starts by itself.
    const returnTo = `/worksheet/${slug}?download=${size}${format === "png" ? "&as=png" : ""}`;
    if (!signedIn) {
      router.push(loginUrl(returnTo));
      return;
    }
    setDownloading(format);
    setStatus(undefined);
    try {
      const res = await fetch(`/api/worksheets/${worksheetId}/download`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paper: size, format }),
      });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (res.status === 401) return router.push(loginUrl(returnTo));
      if (res.status === 402) {
        setUpgrade(true);
        return;
      }
      if (!res.ok || !data.url) throw new Error(data.error ?? "Download failed.");
      window.location.assign(data.url);
      setStatus({ tone: "info", text: "Your download has started. Check your downloads folder." });
    } catch (e) {
      setStatus({ tone: "error", text: e instanceof Error ? e.message : "Download failed. Please try again." });
    } finally {
      setDownloading(null);
    }
  }

  // Coming back from sign-in with ?download=A4: start once, then tidy the URL.
  useEffect(() => {
    if (!requested || !signedIn || autoStarted.current) return;
    autoStarted.current = true;
    router.replace(`/worksheet/${slug}`, { scroll: false });
    void download(requested === "LETTER" ? "LETTER" : "A4", requestedFormat);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requested, signedIn]);

  function toggleSave() {
    if (!signedIn) return router.push(loginUrl(`/worksheet/${slug}`));
    startSaving(async () => {
      const result = await toggleFavoriteAction(worksheetId);
      if (result.ok) setSaved(result.saved);
      else if (result.needsLogin) router.push(loginUrl(`/worksheet/${slug}`));
      else setStatus({ tone: "error", text: result.message });
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {paperSizes.length > 1 ? (
        <fieldset>
          <legend className="mb-2 font-semibold">Paper size</legend>
          <div className="border-edge bg-sheet inline-flex rounded-lg border-2 p-1">
            {(["A4", "LETTER"] as const).map((size) => (
              <label
                key={size}
                className="text-pencil has-[:checked]:bg-crayon has-[:focus-visible]:outline-crayon cursor-pointer rounded-md px-4 py-2 font-semibold has-[:checked]:text-white has-[:focus-visible]:outline-3"
              >
                <input
                  type="radio"
                  name="paper"
                  value={size}
                  checked={paper === size}
                  onChange={() => setPaper(size)}
                  className="sr-only"
                />
                {size === "A4" ? "A4" : "US Letter"}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <Button type="button" onClick={() => download(paper)} pending={downloading === "pdf"} disabled={downloading === "png"} className="min-w-48">
          <DownloadIcon />
          Download sheet
        </Button>
        <Button type="button" variant="secondary" onClick={toggleSave} pending={saving} aria-pressed={saved}>
          <HeartIcon filled={saved} />
          {saved ? "Saved" : "Save"}
        </Button>
      </div>
      {imageDownload ? (
        <p className="-mt-1">
          <button
            type="button"
            onClick={() => download(paper, "png")}
            disabled={downloading !== null}
            aria-busy={downloading === "png"}
            className="text-crayon font-semibold underline underline-offset-2 hover:text-crayon-dark disabled:opacity-60"
          >
            {downloading === "png" ? "Preparing the image…" : "Download as image (PNG)"}
          </button>
        </p>
      ) : null}
      {!signedIn ? (
        <p className="text-pencil text-[0.95rem]">
          {isPremium
            ? "A Premium sheet. Sign in to download it with Premium or a pack."
            : "Free account needed to download. It takes a minute."}
        </p>
      ) : null}
      {upgrade ? (
        <div role="alert" className="rounded-md border-l-4 border-highlight bg-[#fff8db] p-4">
          <p className="font-semibold">This is a Premium sheet</p>
          <p className="mt-1 text-[0.98rem]">
            You can look at the preview for free. To download it, choose Premium
            {packs.length ? " or get a pack that includes it" : ""}. Hundreds of other sheets stay free.
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <Link href="/pricing" className="rounded-lg bg-crayon px-4 py-2 font-display font-semibold text-white hover:bg-crayon-dark">
              See Premium
            </Link>
            {packs.map((p) => (
              <Link key={p.slug} href={`/packs/${p.slug}`} className="rounded-lg border-2 border-edge bg-sheet px-4 py-2 font-semibold hover:border-crayon">
                {p.title} pack
              </Link>
            ))}
          </div>
        </div>
      ) : null}
      <p
        role="status"
        className={`text-[0.98rem] ${status?.tone === "error" ? "text-danger font-semibold" : "text-success"}`}
      >
        {status?.text}
      </p>
    </div>
  );
}

function DownloadIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 4v11m0 0 4.5-4.5M12 15l-4.5-4.5M5 20h14" />
    </svg>
  );
}

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
      aria-hidden="true"
      fill={filled ? "#d93b30" : "none"}
      stroke={filled ? "#d93b30" : "currentColor"}
      strokeWidth="2.2"
      strokeLinejoin="round"
    >
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
    </svg>
  );
}
