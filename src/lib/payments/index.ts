import "server-only";
import { PROVIDER_FOR, type Currency } from "@/config/pricing";
import { razorpayProvider } from "./razorpay";
import { stripeProvider } from "./stripe";
import type { PaymentProviderAdapter } from "./types";

export const providerFor = (currency: Currency): PaymentProviderAdapter => (PROVIDER_FOR[currency] === "razorpay" ? razorpayProvider : stripeProvider);
export const providerById = (id: "STRIPE" | "RAZORPAY" | "MANUAL") => (id === "RAZORPAY" ? razorpayProvider : id === "STRIPE" ? stripeProvider : null);
export { stripeProvider, razorpayProvider };
export type { PaymentProviderAdapter };
