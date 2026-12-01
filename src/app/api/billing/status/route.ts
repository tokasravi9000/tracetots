import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/dal";
import { getEntitlements } from "@/lib/billing/entitlements";

/** Polled by /checkout/success until the webhook has unlocked the purchase. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ signedIn: false }, { status: 401 });
  const ent = await getEntitlements(user.id);
  return NextResponse.json({ signedIn: true, plan: ent.plan, premium: ent.premium, ownedPackIds: ent.ownedPackIds }, { headers: { "Cache-Control": "no-store" } });
}
