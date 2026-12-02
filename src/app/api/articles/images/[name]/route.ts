import { NextResponse } from "next/server";
import { storage } from "@/lib/storage";

/** Parent Corner images (covers and in-text). Public: file names are random and never list. */
export async function GET(_req: Request, { params }: RouteContext<"/api/articles/images/[name]">) {
  const { name } = await params;
  if (!/^[a-z0-9-]+\.(png|jpeg|webp)$/.test(name)) return new NextResponse(null, { status: 404 });
  const body = await storage.get(`articles/${name}`);
  if (!body) return new NextResponse(null, { status: 404 });
  return new NextResponse(new Uint8Array(body), {
    headers: { "Content-Type": `image/${name.split(".").pop()}`, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}
