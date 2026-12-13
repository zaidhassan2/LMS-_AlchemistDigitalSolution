import nodemailer from "nodemailer";
import { config } from "../config";

// Transactional email for the registration-approval flow.
// SMTP is optional: when SMTP_HOST is unset we log a warning and skip —
// email failure must NEVER fail an approval or a signup.
// Sends are awaited (Vercel freezes the function after the response) with a
// hard 8s timeout.

const FROM = process.env.MAIL_FROM ?? "Forgeline Academy <no-reply@forgeline.academy>";
const TIMEOUT_MS = 8_000;

function smtpConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function transporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: Number(process.env.SMTP_PORT ?? 587) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    connectionTimeout: TIMEOUT_MS,
    socketTimeout: TIMEOUT_MS,
  });
}

// Escape user-provided values before they touch HTML.
function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function shell(title: string, bodyHtml: string): string {
  return `<!doctype html><html><body style="margin:0;padding:24px;background:#F3F4F7;font-family:Arial,Helvetica,sans-serif;">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;padding:28px;">
    <p style="margin:0 0 4px;font-size:20px;font-weight:700;color:#0E0E10;">Forgeline Academy</p>
    <h1 style="margin:0 0 16px;font-size:17px;color:#0E0E10;">${esc(title)}</h1>
    ${bodyHtml}
    <p style="margin:24px 0 0;font-size:12px;color:#8A93A3;">Forgeline Academy · Coding &amp; IT Training</p>
  </div></body></html>`;
}

export type MailKind = "received" | "approved" | "rejected";

export async function sendRegistrationEmail(opts: {
  kind: MailKind;
  to: string;
  name: string;
  role: string;
  reason?: string;
}): Promise<{ email_sent: boolean }> {
  if (!smtpConfigured()) {
    console.warn(`[mailer] SMTP not configured — skipped ${opts.kind} email to ${opts.to}`);
    return { email_sent: false };
  }

  const name = esc(opts.name);
  const roleLabel = opts.role === "instructor" ? "instructor" : "student";
  const loginUrl = `${config.frontendUrl}/login`;

  const content = {
    received: {
      subject: "We received your Forgeline Academy registration request",
      text: `Hi ${opts.name},\n\nThanks for requesting a ${roleLabel} account with Forgeline Academy. An admin will review your request and you'll get an email once it's approved or declined.\n\n— Forgeline Academy`,
      html: shell(
        "Registration request received",
        `<p style="font-size:14px;color:#3C4350;line-height:1.6;">Hi ${name},</p>
         <p style="font-size:14px;color:#3C4350;line-height:1.6;">Thanks for requesting a <strong>${roleLabel}</strong> account with Forgeline Academy. An admin will review your request — you'll get an email as soon as it's approved or declined.</p>`
      ),
    },
    approved: {
      subject: "Your Forgeline Academy account is approved",
      text: `Hi ${opts.name},\n\nGood news — your ${roleLabel} account has been approved. You can sign in here: ${loginUrl}\n\n— Forgeline Academy`,
      html: shell(
        "Your account is approved",
        `<p style="font-size:14px;color:#3C4350;line-height:1.6;">Hi ${name},</p>
         <p style="font-size:14px;color:#3C4350;line-height:1.6;">Good news — your <strong>${roleLabel}</strong> account has been approved.</p>
         <p style="margin:20px 0;"><a href="${esc(loginUrl)}" style="display:inline-block;background:#2F5BFF;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:10px 20px;border-radius:999px;">Sign in to your account</a></p>
         <p style="font-size:12px;color:#8A93A3;">Or open: ${esc(loginUrl)}</p>`
      ),
    },
    rejected: {
      subject: "Update on your Forgeline Academy registration request",
      text: `Hi ${opts.name},\n\nThank you for your interest in Forgeline Academy. After review, we are unable to approve your ${roleLabel} registration request at this time.${opts.reason ? `\n\nReason: ${opts.reason}` : ""}\n\n— Forgeline Academy`,
      html: shell(
        "Registration request update",
        `<p style="font-size:14px;color:#3C4350;line-height:1.6;">Hi ${name},</p>
         <p style="font-size:14px;color:#3C4350;line-height:1.6;">Thank you for your interest in Forgeline Academy. After review, we are unable to approve your <strong>${roleLabel}</strong> registration request at this time.</p>
         ${opts.reason ? `<p style="font-size:14px;color:#3C4350;line-height:1.6;"><strong>Reason:</strong> ${esc(opts.reason)}</p>` : ""}`
      ),
    },
  }[opts.kind];

  try {
    await Promise.race([
      transporter().sendMail({
        from: FROM,
        to: opts.to,
        subject: content.subject,
        text: content.text,
        html: content.html,
      }),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("SMTP timeout")), TIMEOUT_MS)
      ),
    ]);
    return { email_sent: true };
  } catch (e) {
    // Never fail the request because of email — log and report.
    console.error(
      `[mailer] ${opts.kind} email to ${opts.to} failed:`,
      e instanceof Error ? e.message : e
    );
    return { email_sent: false };
  }
}
