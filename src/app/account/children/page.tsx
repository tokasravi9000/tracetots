import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/dal";
import { db } from "@/lib/db";
import { getEntitlements } from "@/lib/billing/entitlements";
import { ChildrenManager } from "@/components/account/children-manager";

export const metadata: Metadata = { title: "Children" };

export default function ChildrenPage() {
  return (
    <div className="max-w-3xl">
      <p className="mb-5 text-pencil">
        Add your child’s age group to get weekly sheet picks. A name is optional: you can use a nickname, or leave it empty. It’s only shown to you and is
        never shared.
      </p>
      <Suspense fallback={<p className="text-pencil">Loading…</p>}>
        <Children />
      </Suspense>
    </div>
  );
}

async function Children() {
  const user = await requireUser("/account/children");
  const [ent, children] = await Promise.all([
    getEntitlements(user.id),
    db.childProfile.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" }, include: { grade: { select: { slug: true } } } }),
  ]);
  return <ChildrenManager items={children.map((c) => ({ id: c.id, nickname: c.nickname, grade: c.grade.slug }))} max={ent.maxChildren} premium={ent.premium} />;
}
