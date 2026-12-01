"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/dal";
import { getEntitlements } from "@/lib/billing/entitlements";

const childSchema = z.object({
  id: z.string().max(40).optional(),
  nickname: z.string().trim().max(30, "Use 30 characters or fewer.").optional().or(z.literal("")),
  grade: z.enum(["3-4", "4-5", "5-6"], { message: "Choose an age group." }),
});

export type ChildResult = { ok: boolean; message?: string };

export async function saveChildAction(input: unknown): Promise<ChildResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Please sign in again." };
  const parsed = childSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: z.flattenError(parsed.error).fieldErrors.grade?.[0] ?? "Please check the form." };
  const grade = await db.grade.findUniqueOrThrow({ where: { slug: parsed.data.grade } });
  const nickname = parsed.data.nickname || null;
  if (parsed.data.id) {
    const { count } = await db.childProfile.updateMany({ where: { id: parsed.data.id, userId: user.id }, data: { nickname, gradeId: grade.id } });
    return count ? { ok: true } : { ok: false, message: "We couldn’t find that profile." };
  }
  const [ent, existing] = await Promise.all([getEntitlements(user.id), db.childProfile.count({ where: { userId: user.id } })]);
  if (existing >= ent.maxChildren) {
    return { ok: false, message: ent.premium ? `You can have up to ${ent.maxChildren} children.` : "The free plan has 1 child profile. Premium allows up to 4." };
  }
  await db.childProfile.create({ data: { userId: user.id, nickname, gradeId: grade.id } });
  return { ok: true };
}

export async function deleteChildAction(id: unknown): Promise<ChildResult> {
  const user = await getCurrentUser();
  if (!user || typeof id !== "string") return { ok: false };
  await db.childProfile.deleteMany({ where: { id, userId: user.id } });
  return { ok: true };
}
