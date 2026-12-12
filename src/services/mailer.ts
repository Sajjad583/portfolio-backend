import nodemailer, { type Transporter } from "nodemailer";
import { env, mailEnabled } from "../config/env.js";
import { escapeHtml } from "../utils/sanitize.js";

/* Gmail SMTP through Nodemailer, using APP_USER + APP_PASSWORD (a Google app password). */
let transporter: Transporter | null = null;

function getTransporter() {
  if (!mailEnabled) return null;
  transporter ??= nodemailer.createTransport({
    service: "gmail",
    auth: { user: env.mail.user, pass: env.mail.pass },
  });
  return transporter;
}

export type MailResult = { status: "sent" | "failed" | "skipped"; error?: string };

/**
 * Sends to MAIL_TO from the Gmail account in APP_USER. Gmail only lets that account be the sender address, so a
 * visitor appears as the sender NAME ("Jane Doe via Portfolio") and their email is the Reply-To: pressing Reply in
 * your inbox answers the visitor directly.
 */
export async function sendMail(opts: { subject: string; text: string; html: string; replyTo?: string; fromName?: string }): Promise<MailResult> {
  const t = getTransporter();
  if (!t) return { status: "skipped", error: "Mail is not configured (APP_USER / APP_PASSWORD)" };
  try {
    await t.sendMail({
      from: { name: opts.fromName ? `${opts.fromName.replace(/["<>\r\n]/g, "").slice(0, 60)} via Portfolio` : "Portfolio", address: env.mail.user! },
      to: env.mail.to,
      replyTo: opts.replyTo,
      subject: opts.subject,
      text: opts.text,
      html: opts.html,
    });
    return { status: "sent" };
  } catch (err) {
    return { status: "failed", error: err instanceof Error ? err.message.slice(0, 300) : "Unknown mail error" };
  }
}

/** Checks the Gmail login without sending anything. */
export async function verifyMail() {
  const t = getTransporter();
  if (!t) throw new Error("Mail is not configured: set APP_USER and APP_PASSWORD in .env");
  await t.verify();
}

/** Plain table email for a new contact request. */
export function renderRequestEmail(rows: [string, string][], message: string) {
  const text = rows.map(([k, v]) => `${k}: ${v}`).join("\n") + "\n\n" + message;
  const html =
    `<div style="font-family:Arial,sans-serif;font-size:14px;color:#111">` +
    `<table cellpadding="6" style="border-collapse:collapse">` +
    rows
      .map(([k, v]) => `<tr><td style="color:#666;vertical-align:top">${escapeHtml(k)}</td><td><b>${escapeHtml(v)}</b></td></tr>`)
      .join("") +
    `</table><p style="white-space:pre-wrap;border-top:1px solid #ddd;padding-top:12px">${escapeHtml(message)}</p>` +
    `<p style="color:#888;font-size:12px">Saved in the admin panel. Reply to this email to answer the sender.</p></div>`;
  return { text, html };
}
