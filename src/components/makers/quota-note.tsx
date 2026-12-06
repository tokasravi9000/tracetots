import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/dal";
import { getEntitlements } from "@/lib/billing/entitlements";

/** "2 of 3 free sheets left this month" above a maker. */
export async function QuotaNote({ kind }: { kind: "NAME_TRACING" | "COUNTING" | "MATHS" }) {
  const user = await getCurrentUser();
  const ent = await getEntitlements(user?.id);
  if (ent.makerLimit === null) {
    return <p className="mb-6 text-pencil">★ Unlimited sheets with your {ent.plan === "SCHOOL" ? "School" : "Premium"} plan.</p>;
  }
  const left = Math.max(0, ent.makerLimit - ent.makerUsed[kind]);
  return (
    <p className={`mb-6 inline-block rounded-md px-3 py-2 ${left === 0 ? "bg-[#fff8db]" : "bg-tint-tracing"}`} role="status">
      {user ? (
        <>
          <strong>
            {left} of {ent.makerLimit}
          </strong>{" "}
          free sheets left this month.{" "}
        </>
      ) : (
        <>Free accounts can make {ent.makerLimit} of these sheets a month. </>
      )}
      <Link href="/pricing" className="font-semibold text-crayon underline">
        Unlimited with Premium
      </Link>
    </p>
  );
}
