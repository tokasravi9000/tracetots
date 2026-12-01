import { NextResponse } from "next/server";
import { razorpayProvider } from "@/lib/payments/razorpay";
import { handleWebhook } from "@/lib/payments/fulfil";

/**
 * RAZORPAY webhook. The raw body is verified against the signing secret before anything
 * else happens. Repeated deliveries are ignored (WebhookEvent table).
 */
export async function POST(request: Request) {
  const raw = await request.text();
  let verified;
  try {
    verified = await razorpayProvider.verifyWebhook(raw, request.headers);
  } catch (e) {
    console.warn("RAZORPAY webhook rejected:", (e as Error).message);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }
  try {
    const result = await handleWebhook("RAZORPAY", verified.eventId, verified.type, verified.events);
    return NextResponse.json({ received: true, duplicate: result.duplicate });
  } catch (e) {
    console.error("RAZORPAY webhook processing failed:", e);
    // 500 → the provider retries later; the event stays unprocessed until then.
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }
}
