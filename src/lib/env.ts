import "server-only";
import { z } from "zod";

/**
 * Server environment, validated once at startup.
 * Every variable is documented in .env.example.
 */
const schema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    DATABASE_URL: z.string().url(),
    APP_URL: z.string().url().default("http://localhost:3000"),

    AUTH_SECRET: z.string().min(32, "AUTH_SECRET must be at least 32 characters"),
    AUTH_GOOGLE_ID: z.string().optional(),
    AUTH_GOOGLE_SECRET: z.string().optional(),

    RESEND_API_KEY: z.string().optional(),
    EMAIL_FROM: z.string().default("TraceTots <hello@tracetots.local>"),
    CONTACT_EMAIL: z.string().email().optional(),
    LEGAL_REVIEWED: z.enum(["true", "false"]).default("false"),
    CRON_SECRET: z.string().min(16).optional(),

    STRIPE_SECRET_KEY: z.string().optional(),
    STRIPE_WEBHOOK_SECRET: z.string().optional(),
    STRIPE_PRICE_PREMIUM_MONTHLY: z.string().optional(),
    STRIPE_PRICE_PREMIUM_YEARLY: z.string().optional(),
    STRIPE_PRICE_SCHOOL_YEARLY: z.string().optional(),
    RAZORPAY_KEY_ID: z.string().optional(),
    RAZORPAY_KEY_SECRET: z.string().optional(),
    RAZORPAY_WEBHOOK_SECRET: z.string().optional(),
    RAZORPAY_PLAN_PREMIUM_MONTHLY: z.string().optional(),
    RAZORPAY_PLAN_PREMIUM_YEARLY: z.string().optional(),
    RAZORPAY_PLAN_SCHOOL_YEARLY: z.string().optional(),
    /** Where admin notifications (invoice requests) go. Falls back to CONTACT_EMAIL. */
    BILLING_ADMIN_EMAIL: z.string().email().optional(),

    STORAGE_DRIVER: z.enum(["local", "s3"]).default("local"),
    LOCAL_STORAGE_DIR: z.string().default("./storage"),
    FILE_SIGNING_SECRET: z.string().min(32).optional(),
    S3_ENDPOINT: z.string().url().optional(),
    S3_REGION: z.string().default("auto"),
    S3_BUCKET: z.string().optional(),
    S3_ACCESS_KEY_ID: z.string().optional(),
    S3_SECRET_ACCESS_KEY: z.string().optional(),
  })
  .superRefine((env, ctx) => {
    if (env.STORAGE_DRIVER === "s3") {
      for (const key of ["S3_BUCKET", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY"] as const) {
        if (!env[key]) ctx.addIssue({ code: "custom", path: [key], message: "Required when STORAGE_DRIVER=s3" });
      }
    }
    if (env.STORAGE_DRIVER === "local" && !env.FILE_SIGNING_SECRET) {
      ctx.addIssue({ code: "custom", path: ["FILE_SIGNING_SECRET"], message: "Required when STORAGE_DRIVER=local" });
    }
  });

// Treat empty values (e.g. CONTACT_EMAIL="") as not set, so .env.example can be copied as-is.
const raw = Object.fromEntries(Object.entries(process.env).filter(([, v]) => v !== ""));
const parsed = schema.safeParse(raw);
if (!parsed.success) {
  console.error("❌ Invalid environment variables:", z.flattenError(parsed.error).fieldErrors);
  throw new Error("Invalid environment variables. See .env.example.");
}

export const env = parsed.data;
export const googleAuthEnabled = Boolean(env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET);
