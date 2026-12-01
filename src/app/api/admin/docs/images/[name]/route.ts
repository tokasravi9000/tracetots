import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/dal";
import { storage } from "@/lib/storage";

/** Doc images: admins only, never public. */
export async function GET(_req: Request, { params }: RouteContext<"/api/admin/docs/images/[name]">) {
  if ((await getCurrentUser())?.role !== "ADMIN") return new NextResponse(null, { status: 404 });
  const { name } = await params;
  if (!/^[a-z0-9-]+\.(png|jpeg|webp)$/.test(name)) return new NextResponse(null, { status: 404 });
  const body = await storage.get(`docs/${name}`);
  if (!body) return new NextResponse(null, { status: 404 });
  return new NextResponse(new Uint8Array(body), { headers: { "Content-Type": `image/${name.split(".").pop()}`, "Cache-Control": "private, max-age=3600", "X-Robots-Tag": "noindex" } });
}
