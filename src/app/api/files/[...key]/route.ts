import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { storage } from "@/lib/storage";
import { verifySignature } from "@/lib/storage/signing";

const TYPES: Record<string, string> = {
  pdf: "application/pdf",
  svg: "image/svg+xml",
  png: "image/png",
  webp: "image/webp",
  jpg: "image/jpeg",
};

/** Serves files for the LOCAL storage driver only, and only with a valid, unexpired signature. */
export async function GET(request: Request, { params }: RouteContext<"/api/files/[...key]">) {
  if (env.STORAGE_DRIVER !== "local") return new NextResponse(null, { status: 404 });

  const { key: parts } = await params;
  const key = parts.map(decodeURIComponent).join("/");
  const url = new URL(request.url);
  const exp = Number(url.searchParams.get("exp"));
  const sig = url.searchParams.get("sig") ?? "";
  const dl = url.searchParams.get("dl") ?? "";

  if (!verifySignature(env.FILE_SIGNING_SECRET!, key, exp, dl, sig)) {
    return new NextResponse("This link has expired.", { status: 403 });
  }
  const body = await storage.get(key);
  if (!body) return new NextResponse(null, { status: 404 });

  const ext = key.split(".").pop()?.toLowerCase() ?? "";
  const headers: Record<string, string> = {
    "Content-Type": TYPES[ext] ?? "application/octet-stream",
    "Cache-Control": "private, max-age=300",
    "X-Content-Type-Options": "nosniff",
  };
  if (dl) headers["Content-Disposition"] = `attachment; filename="${dl.replace(/[^\w.\- ]/g, "")}"`;
  if (ext === "svg") headers["Content-Security-Policy"] = "default-src 'none'; style-src 'unsafe-inline'";
  return new NextResponse(new Uint8Array(body), { headers });
}
