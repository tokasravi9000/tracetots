import "server-only";
import type { Email } from "./send";

// Plain, accessible emails: one message, one button, a text fallback.

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function layout(heading: string, body: string, cta?: { label: string; url: string }) {
  const button = cta
    ? `<p style="margin:28px 0"><a href="${escape(cta.url)}" style="background:#1F4FD1;color:#fff;text-decoration:none;padding:14px 22px;border-radius:10px;font-weight:600;display:inline-block">${escape(cta.label)}</a></p>
       <p style="color:#5B6675;font-size:14px">Or copy this link into your browser:<br><span style="word-break:break-all">${escape(cta.url)}</span></p>`
    : "";
  return `<!doctype html><html><body style="margin:0;background:#F6F8FB;font-family:Arial,Helvetica,sans-serif;color:#1D2939">
  <div style="max-width:520px;margin:0 auto;padding:32px 20px">
    <div style="background:#fff;border-left:4px solid #D93B30;padding:28px 24px;border-radius:6px">
      <p style="font-weight:700;font-size:18px;margin:0 0 20px">TraceTots</p>
      <h1 style="font-size:22px;margin:0 0 12px">${escape(heading)}</h1>
      ${body}
      ${button}
    </div>
    <p style="color:#5B6675;font-size:12px;margin-top:16px">You’re getting this because someone used this address on TraceTots. If it wasn’t you, you can ignore this email.</p>
  </div></body></html>`;
}

const p = (text: string) => `<p style="font-size:16px;line-height:1.5;margin:0 0 12px">${escape(text)}</p>`;

export function verifyEmailTemplate(to: string, name: string | null, url: string): Email {
  const hi = `Hi ${name ?? "there"},`;
  const line =
    "Please confirm your email address so you can start downloading worksheets. The link works for 24 hours.";
  return {
    to,
    subject: "Confirm your email for TraceTots",
    html: layout("Confirm your email", p(hi) + p(line), { label: "Confirm my email", url }),
    text: `${hi}\n\n${line}\n\n${url}`,
  };
}

export function resetPasswordTemplate(to: string, url: string): Email {
  const line = "We got a request to reset your TraceTots password. The link works for 1 hour.";
  return {
    to,
    subject: "Reset your TraceTots password",
    html: layout("Reset your password", p(line), { label: "Choose a new password", url }),
    text: `${line}\n\n${url}\n\nIf you didn’t ask for this, you can ignore this email. Your password won’t change.`,
  };
}

export function alreadyRegisteredTemplate(to: string, loginUrl: string, resetUrl: string): Email {
  const line = "Someone tried to create a TraceTots account with this email, but you already have one.";
  return {
    to,
    subject: "You already have a TraceTots account",
    html: layout(
      "You already have an account",
      p(line) + p(`Forgot your password? You can reset it here: ${resetUrl}`),
      { label: "Sign in", url: loginUrl },
    ),
    text: `${line}\n\nSign in: ${loginUrl}\nForgot your password? ${resetUrl}`,
  };
}
