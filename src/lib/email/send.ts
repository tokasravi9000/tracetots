import "server-only";
import { Resend } from "resend";
import { env } from "@/lib/env";

export type Email = { to: string; subject: string; html: string; text: string; replyTo?: string };

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

/**
 * Sends an email through Resend. Without RESEND_API_KEY (local development)
 * the email is printed to the server console instead, so you can click links.
 */
export async function sendEmail(email: Email) {
  if (!resend) {
    console.info(`\n📧 Email (dev mode, not sent)\nTo: ${email.to}\nSubject: ${email.subject}\n\n${email.text}\n`);
    return;
  }
  const { error } = await resend.emails.send({ from: env.EMAIL_FROM, ...email });
  if (error) {
    console.error("Resend error:", error);
    throw new Error("We couldn’t send the email. Please try again in a minute.");
  }
}
