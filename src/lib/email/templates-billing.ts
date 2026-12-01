import "server-only";
import { formatMoney, taxNote, type Currency } from "@/config/pricing";
import { env } from "@/lib/env";
import type { Email } from "./send";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const link = (path: string) => new URL(path, env.APP_URL).toString();

function layout(heading: string, lines: string[], cta?: { label: string; path: string }) {
  const button = cta
    ? `<p style="margin:24px 0"><a href="${esc(link(cta.path))}" style="background:#1F4FD1;color:#fff;text-decoration:none;padding:13px 20px;border-radius:10px;font-weight:600;display:inline-block">${esc(cta.label)}</a></p>`
    : "";
  return `<!doctype html><html><body style="margin:0;background:#F6F8FB;font-family:Arial,Helvetica,sans-serif;color:#1D2939">
<div style="max-width:520px;margin:0 auto;padding:32px 20px"><div style="background:#fff;border-left:4px solid #D93B30;padding:26px 24px;border-radius:6px">
<p style="font-weight:700;font-size:18px;margin:0 0 18px">TraceTots</p><h1 style="font-size:21px;margin:0 0 12px">${esc(heading)}</h1>
${lines.map((l) => `<p style="font-size:16px;line-height:1.5;margin:0 0 10px">${esc(l)}</p>`).join("")}${button}
</div><p style="color:#5B6675;font-size:12px;margin-top:14px">Questions about billing? Just reply to this email.</p></div></body></html>`;
}

const make = (to: string, subject: string, heading: string, lines: string[], cta?: { label: string; path: string }): Email => ({
  to,
  subject,
  html: layout(heading, lines, cta),
  text: [heading, "", ...lines, ...(cta ? ["", `${cta.label}: ${link(cta.path)}`] : [])].join("\n"),
});

const money = (amount: number, currency: string) => formatMoney(amount, currency as Currency);
const day = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export const billingEmails = {
  receipt: (to: string, what: string, amount: number, currency: string, invoicePath: string) =>
    make(to, `Your TraceTots receipt: ${what}`, "Thank you! Payment received.", [
      `${what}: ${money(amount, currency)}.`,
      taxNote(currency),
      "You can download your invoice any time from My account → Billing.",
    ], { label: "Download invoice", path: invoicePath }),

  subscriptionStarted: (to: string, planName: string, renews?: Date) =>
    make(to, `Welcome to TraceTots ${planName}`, `${planName} is now active`, [
      "Every sheet is unlocked, including premium sheets, and the sheet makers have no monthly limit.",
      renews ? `Your plan renews on ${day(renews)}. You can cancel any time in My account → Billing.` : "You can cancel any time in My account → Billing.",
    ], { label: "Start browsing", path: "/worksheets" }),

  renewalReminder: (to: string, planName: string, amount: number, currency: string, on: Date) =>
    make(to, `Your TraceTots ${planName} renews on ${day(on)}`, "A friendly reminder", [
      `Your yearly ${planName} plan renews on ${day(on)} for ${money(amount, currency)}.`,
      "Nothing to do if you want to keep it. If you don’t, you can cancel in two clicks before that date.",
    ], { label: "Manage my plan", path: "/account/billing" }),

  paymentFailed: (to: string, planName: string) =>
    make(to, "We couldn’t take your TraceTots payment", "Your payment didn’t go through", [
      `We tried to renew your ${planName} plan but the payment failed. Your bank or payment app may need you to approve it.`,
      "We’ll try again over the next few days. Your plan stays active meanwhile.",
    ], { label: "Update payment details", path: "/account/billing" }),

  cancelled: (to: string, planName: string) =>
    make(to, `Your TraceTots ${planName} has ended`, `${planName} has ended`, [
      "Your account is back on the free plan. All your saved sheets, downloads and packs are still there.",
      "If this was a mistake, you can start again any time.",
    ], { label: "See plans", path: "/pricing" }),

  schoolInvite: (to: string, schoolName: string, url: string) =>
    make(to, `You’re invited to ${schoolName} on TraceTots`, `Join ${schoolName} on TraceTots`, [
      `${schoolName} has a TraceTots School plan and invited you as a teacher.`,
      "Sign in (or create a free account) with this email address, then accept the invitation.",
    ], { label: "Accept invitation", path: new URL(url).pathname + new URL(url).search }),

  invoiceRequest: (to: string, summary: string[]) => make(to, "[TraceTots] New school invoice request", "New school invoice request", summary, { label: "Open admin", path: "/admin/billing" }),
};
