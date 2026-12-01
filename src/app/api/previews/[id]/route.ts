import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { storage } from "@/lib/storage";
import { getCurrentUser } from "@/lib/auth/dal";

const TYPES: Record<string, string> = { png: "image/png", webp: "image/webp", jpg: "image/jpeg", svg: "image/svg+xml" };

/**
 * Stable, watermarked preview image: /api/previews/<id>.
 * Published sheets are public; drafts and pending sheets only for admins.
 * Local driver: streams the image. S3/R2: redirects to a short-lived signed URL.
 */
export async function GET(_request: Request, { params }: RouteContext<"/api/previews/[id]">) {
  const { id } = await params;
  const sheet = await db.worksheet.findUnique({ where: { id }, select: { previewImageKey: true, status: true } });
  if (!sheet) return new NextResponse(null, { status: 404 });

  const isPublic = sheet.status === "PUBLISHED";
  if (!isPublic && (await getCurrentUser())?.role !== "ADMIN") return new NextResponse(null, { status: 404 });
  const cache = isPublic ? "public, max-age=3600, stale-while-revalidate=86400" : "private, no-store";

  if (env.STORAGE_DRIVER === "s3") {
    const url = await storage.signedUrl(sheet.previewImageKey, { expiresIn: 3600 });
    return NextResponse.redirect(url, { headers: { "Cache-Control": isPublic ? "public, max-age=3000" : cache } });
  }

  const body = await storage.get(sheet.previewImageKey);
  if (!body) return new NextResponse(null, { status: 404 });
  const ext = sheet.previewImageKey.split(".").pop() ?? "png";
  return new NextResponse(new Uint8Array(body), {
    headers: {
      "Content-Type": TYPES[ext] ?? "application/octet-stream",
      "Cache-Control": cache,
      "X-Content-Type-Options": "nosniff",
      ...(ext === "svg" ? { "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'" } : {}),
    },
  });
}
