"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/dal";

export type ToggleResult = { ok: true; saved: boolean } | { ok: false; needsLogin?: boolean; message: string };

/** Save / unsave a worksheet ("Save for later"). */
export async function toggleFavoriteAction(worksheetId: unknown): Promise<ToggleResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, needsLogin: true, message: "Please sign in to save sheets." };
  const id = z.string().min(1).max(40).safeParse(worksheetId);
  if (!id.success) return { ok: false, message: "Something went wrong." };

  const key = { userId_worksheetId: { userId: user.id, worksheetId: id.data } };
  const existing = await db.favorite.findUnique({ where: key });
  if (existing) {
    await db.favorite.delete({ where: key });
  } else {
    const sheet = await db.worksheet.findFirst({ where: { id: id.data, status: "PUBLISHED" }, select: { id: true } });
    if (!sheet) return { ok: false, message: "We couldn’t find that sheet." };
    await db.favorite.create({ data: { userId: user.id, worksheetId: id.data } });
  }
  updateTag(`favorites:${user.id}`);
  return { ok: true, saved: !existing };
}
