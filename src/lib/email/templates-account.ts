import "server-only";
import type { Email } from "./send";

export function confirmNewEmailTemplate(to: string, url: string): Email {
  const line = "Please confirm this is your new email address for TraceTots. The link works for 24 hours.";
  return {
    to,
    subject: "Confirm your new email for TraceTots",
    html: `<!doctype html><html><body style="font-family:Arial,sans-serif;color:#1D2939;background:#F6F8FB;padding:32px 16px"><div style="max-width:520px;margin:0 auto;background:#fff;border-left:4px solid #D93B30;padding:28px 24px;border-radius:6px"><p style="font-weight:700;font-size:18px;margin:0 0 16px">TraceTots</p><h1 style="font-size:22px;margin:0 0 12px">Confirm your new email</h1><p style="font-size:16px;line-height:1.5">${line}</p><p style="margin:28px 0"><a href="${url}" style="background:#1F4FD1;color:#fff;text-decoration:none;padding:14px 22px;border-radius:10px;font-weight:600;display:inline-block">Confirm new email</a></p><p style="color:#5B6675;font-size:14px;word-break:break-all">${url}</p></div></body></html>`,
    text: `${line}\n\n${url}\n\nIf you didn’t ask for this, you can ignore this email.`,
  };
}

export function emailChangedNoticeTemplate(to: string, newEmail: string): Email {
  const line = `Your TraceTots sign-in email is being changed to ${newEmail}. If this wasn’t you, reset your password straight away.`;
  return {
    to,
    subject: "Your TraceTots email is changing",
    html: `<p style="font-family:Arial,sans-serif;font-size:16px;color:#1D2939">${line.replace(/</g, "&lt;")}</p>`,
    text: line,
  };
}
