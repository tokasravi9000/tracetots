import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/dal";
import { invoicePdf } from "@/lib/billing/invoice-pdf";

/** Invoice PDF for one payment. Only the payer, the school's owner, or an admin can open it. */
export async function GET(_req: Request, { params }: RouteContext<"/api/billing/invoices/[id]">) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.redirect(new URL("/login?callbackUrl=/account/billing", _req.url));
  const payment = await db.payment.findUnique({
    where: { id: (await params).id },
    include: { user: { select: { name: true, email: true } }, school: true },
  });
  if (!payment || payment.status === "FAILED") return new NextResponse("Not found", { status: 404 });
  const isOwner = payment.userId === user.id;
  const isSchoolOwner = payment.schoolId ? Boolean(await db.schoolMember.findFirst({ where: { schoolId: payment.schoolId, userId: user.id, role: "OWNER" } })) : false;
  if (!isOwner && !isSchoolOwner && user.role !== "ADMIN") return new NextResponse("Not found", { status: 404 });

  const s = payment.school;
  const buyer = s
    ? [s.billingName ?? s.name, s.address ?? "", s.country ?? "", s.taxId ? `Tax ID: ${s.taxId}` : "", s.billingEmail ?? payment.user?.email ?? ""]
    : [payment.user?.name ?? "", payment.user?.email ?? ""];
  const pdf = await invoicePdf({
    number: `TT-${payment.createdAt.toISOString().slice(0, 7).replace("-", "")}-${payment.id.slice(-6).toUpperCase()}`,
    date: payment.createdAt,
    buyer,
    description: payment.description,
    amount: payment.amount,
    currency: payment.currency,
    status: payment.status,
    provider: payment.provider,
  });
  return new NextResponse(new Uint8Array(pdf), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="tracetots-invoice-${payment.id.slice(-6)}.pdf"`, "Cache-Control": "private, no-store" },
  });
}
