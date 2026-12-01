"use server";

import { z } from "zod";
import { env } from "@/lib/env";
import { sendEmail } from "@/lib/email/send";
import { checkLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request";
import { contactSchema } from "@/lib/validation/contact";
import type { ActionResult } from "@/lib/validation/auth";

const TOPICS = {
  question: "Question",
  idea: "Idea for a sheet",
  problem: "Something isn’t working",
  school: "School or play school",
  other: "Other",
};
const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Contact form → email to CONTACT_EMAIL (reply goes straight to the sender). Nothing is stored. */
export async function contactAction(input: unknown): Promise<ActionResult> {
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success)
    return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]> };
  if (parsed.data.website) return { ok: true }; // bot: pretend it worked
  if (!(await checkLimit("contact", await getClientIp())).ok) {
    return { ok: false, message: "You’ve sent a few messages already. Please try again in an hour." };
  }

  const { name, email, topic, message } = parsed.data;
  const to = env.CONTACT_EMAIL;
  if (!to) {
    console.warn("CONTACT_EMAIL is not set: contact message printed instead of sent.");
  }
  await sendEmail({
    to: to ?? "contact@tracetots.local",
    replyTo: email,
    subject: `[TraceTots] ${TOPICS[topic]} from ${name}`,
    text: `From: ${name} <${email}>\nTopic: ${TOPICS[topic]}\n\n${message}`,
    html: `<p><strong>From:</strong> ${escape(name)} &lt;${escape(email)}&gt;<br><strong>Topic:</strong> ${TOPICS[topic]}</p><p style="white-space:pre-wrap">${escape(message)}</p>`,
  });
  return { ok: true };
}
