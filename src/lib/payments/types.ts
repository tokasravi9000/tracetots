import type { Currency, Interval, PlanCode } from "@/config/pricing";

/** What we put in provider metadata/notes so webhooks can be matched to our records. */
export type BillingMeta = {
  kind: "subscription" | "pack";
  userId: string;
  plan?: Exclude<PlanCode, "FREE">;
  interval?: Interval;
  currency: Currency;
  schoolId?: string;
  packId?: string;
  /** Price at checkout (string in provider metadata). Stored on the subscription. */
  amount?: string;
};

export type SubStatus = "INCOMPLETE" | "TRIALING" | "ACTIVE" | "PAST_DUE" | "CANCELED" | "EXPIRED";

/** Provider webhooks are translated into these. Fulfilment only ever sees these. */
export type BillingEvent =
  | {
      type: "subscription.updated";
      providerSubId: string;
      customerId?: string;
      status: SubStatus;
      currentPeriodEnd?: Date;
      cancelAtPeriodEnd: boolean;
      meta: Partial<BillingMeta>;
    }
  | {
      type: "payment.succeeded";
      paymentId: string;
      amount: number;
      currency: string;
      purpose: "subscription" | "pack";
      providerSubId?: string;
      /** Stripe checkout session / Razorpay order (packs). */
      packRef?: string;
      periodEnd?: Date;
      renewal?: boolean;
      invoiceUrl?: string;
      /** Billing address / card country from the provider, if known. */
      billingCountry?: string;
      meta: Partial<BillingMeta>;
    }
  | { type: "payment.failed"; paymentId: string; amount: number; currency: string; providerSubId?: string; meta: Partial<BillingMeta> }
  | { type: "subscription.canceled"; providerSubId: string; meta: Partial<BillingMeta> }
  | { type: "refund"; paymentIds: string[]; amount: number };

export type VerifiedWebhook = { eventId: string; type: string; events: BillingEvent[] };

export type CheckoutRequest =
  | { kind: "subscription"; priceId: string; meta: BillingMeta; email: string; name?: string | null; customerId?: string | null; interval: Interval }
  | { kind: "pack"; amount: number; currency: Currency; title: string; meta: BillingMeta; email: string; name?: string | null; customerId?: string | null; taxInclusive: boolean };

export interface PaymentProviderAdapter {
  id: "STRIPE" | "RAZORPAY";
  configured(): boolean;
  /** Returns the URL to send the buyer to. */
  createCheckout(req: CheckoutRequest): Promise<{ url: string }>;
  /** Stripe: Customer Portal URL. Razorpay: null (we offer in-app cancel). */
  manageUrl(customerId: string): Promise<string | null>;
  /** Finds or creates the provider's recurring price for this amount and currency. */
  ensureRecurringPrice?(p: { item: string; name: string; amount: number; currency: Currency; interval: Interval; taxInclusive: boolean }): Promise<string>;
  /** Cancel at the end of the paid period. */
  cancelAtPeriodEnd(providerSubId: string): Promise<void>;
  /** Throws if the signature is wrong. */
  verifyWebhook(rawBody: string, headers: Headers): Promise<VerifiedWebhook>;
}
