// Email helper library, ported from the backup's src/lib/email.ts (which used
// the `resend` npm package). The `resend` package is not installed in this
// repo, and adding a new dependency is out of scope for this port. Instead
// this calls the Resend HTTP API directly with `fetch` via the `send()`
// helper below, preserving the same email content/behavior without requiring
// the SDK.
//
// All email-producing functions from the backup are ported here (except
// `getEmailTheme`, which is a client-notification-preference helper unrelated
// to Resend — also ported below, unchanged, since it doesn't touch `resend`).

import { createClient as createSupabaseClient } from "@supabase/supabase-js";

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const FROM = process.env.EMAIL_FROM || "info@elifstudio.in";
const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://elifstudio.in";
const LOGO = `${SITE}/logo-transparent.png`;

const today = () => new Date().toISOString().split("T")[0];

// ─── Custom template override ───
//
// Admins can edit/enable per-slug templates in Settings > Email Templates
// (the `email_templates` table). When an active template exists for a given
// slug, its subject/body_html (with {{variable}} substitution) is used
// instead of the hardcoded layout below. If no active template exists, the
// hardcoded default is used unchanged — so nothing breaks for anyone who
// never touches the Settings page.

function fillTemplate(text: string, vars: Record<string, string>): string {
  return text.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => (key in vars ? esc(vars[key]) : `{{${key}}}`));
}

async function getActiveTemplate(slug: string): Promise<{ subject: string; body_html: string } | null> {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) return null;

    const supabase = createSupabaseClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data } = await supabase
      .from("email_templates")
      .select("subject, body_html")
      .eq("slug", slug)
      .eq("is_active", true)
      .single();

    return data || null;
  } catch {
    return null;
  }
}

async function renderCustomTemplate(
  slug: string,
  vars: Record<string, string>
): Promise<{ subject: string; html: string } | null> {
  const tmpl = await getActiveTemplate(slug);
  if (!tmpl) return null;
  return { subject: fillTemplate(tmpl.subject, vars), html: fillTemplate(tmpl.body_html, vars) };
}

function esc(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function shell(p: {
  eyebrow: string;
  hero: string;
  accent?: string;
  body: string;
  card?: string;
  cta: { label: string; href: string };
  note?: string;
}): string {
  const ac = p.accent || "#7c3aed";
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#000;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#000;">
<tr><td align="center" style="padding:48px 20px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#0a0a0a;border:1px solid rgba(255,255,255,0.07);border-radius:20px;overflow:hidden;">

<tr><td align="center" style="padding:40px 40px 0;">
  <img src="${LOGO}" alt="Elif Studio" width="130" style="display:block;width:130px;height:auto;opacity:0.9;" />
</td></tr>

<tr><td align="center" style="padding:28px 40px 0;">
  <p style="margin:0;font-family:monospace;font-size:9px;letter-spacing:3px;text-transform:uppercase;color:${ac};">${p.eyebrow}</p>
</td></tr>

<tr><td align="center" style="padding:12px 40px 0;">
  <h1 style="margin:0;font-size:30px;font-weight:700;color:#f4f2ed;letter-spacing:-0.5px;line-height:1.2;">${p.hero}</h1>
</td></tr>

<tr><td align="center" style="padding:20px 40px 0;">
  <div style="width:40px;height:2px;background:${ac};margin:0 auto;"></div>
</td></tr>

<tr><td style="padding:24px 40px 0;">
  ${p.body}
</td></tr>

${p.card ? `<tr><td style="padding:24px 40px 0;">${p.card}</td></tr>` : ""}

<tr><td align="center" style="padding:32px 40px 0;">
  <table role="presentation" cellpadding="0" cellspacing="0">
    <tr><td style="background:linear-gradient(135deg,#7c3aed,#4d67ff);border-radius:12px;">
      <a href="${esc(p.cta.href)}" style="display:inline-block;padding:16px 36px;font-family:monospace;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#fff;text-decoration:none;font-weight:600;">${p.cta.label}</a>
    </td></tr>
  </table>
</td></tr>

${p.note ? `<tr><td style="padding:24px 40px 0;"><p style="margin:0;font-size:12px;color:#555;line-height:1.7;text-align:center;">${p.note}</p></td></tr>` : ""}

<tr><td style="padding:40px 40px 32px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
    <tr><td colspan="2" style="padding-bottom:20px;border-bottom:1px solid rgba(255,255,255,0.05);"></td></tr>
    <tr><td colspan="2" style="padding-top:20px;" align="center">
      <img src="${LOGO}" alt="E" width="32" style="display:block;width:32px;height:auto;opacity:0.4;margin:0 auto 12px;" />
      <p style="margin:0 0 6px;font-family:monospace;font-size:9px;letter-spacing:2px;text-transform:uppercase;color:#444;">Elif Studio · elifstudio.in</p>
      <p style="margin:0;font-family:monospace;font-size:8px;letter-spacing:1px;color:#333;">You received this because you have an account at elifstudio.in</p>
    </td></tr>
  </table>
</td></tr>

</table>
</td></tr>
</table>
</body></html>`;
}

function card(rows: [string, string][]): string {
  const r = rows
    .map(
      ([l, v]) =>
        `<tr>
      <td style="padding:12px 0;font-family:monospace;font-size:9px;letter-spacing:1.5px;text-transform:uppercase;color:#555;vertical-align:top;width:130px;border-bottom:1px solid rgba(255,255,255,0.04);">${l}</td>
      <td style="padding:12px 0;font-size:14px;color:#f4f2ed;border-bottom:1px solid rgba(255,255,255,0.04);">${v}</td>
    </tr>`
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:rgba(255,255,255,0.025);border:1px solid rgba(255,255,255,0.06);border-radius:14px;padding:8px 24px;">${r}</table>`;
}

function pill(text: string, color: string): string {
  return `<span style="display:inline-block;padding:6px 16px;background:${color}15;border:1px solid ${color}30;border-radius:8px;font-family:monospace;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:${color};font-weight:600;">${text}</span>`;
}

function quote(text: string, label?: string): string {
  return `<div style="padding:20px 24px;background:rgba(255,255,255,0.025);border-left:3px solid #7c3aed;border-radius:0 12px 12px 0;">
    ${label ? `<p style="margin:0 0 8px;font-family:monospace;font-size:9px;letter-spacing:1.5px;text-transform:uppercase;color:#7c3aed;">${label}</p>` : ""}
    <p style="margin:0;font-size:14px;color:#f4f2ed;line-height:1.8;font-style:italic;">"${text}"</p>
  </div>`;
}

function bodyText(lines: string[]): string {
  return lines
    .map((l) => `<p style="margin:0 0 14px;font-size:15px;color:#a0a09b;line-height:1.8;">${l}</p>`)
    .join("");
}

// HTTP header values must be ByteString (Latin1) -- an Idempotency-Key built
// from user-supplied text (a contract title, ticket subject, project name...)
// can contain characters like em dashes, curly quotes, or emoji that throw
// "Cannot convert argument to a ByteString" and crash the send entirely.
// Every caller below builds its key from exactly that kind of text, so this
// strips it down to a safe ASCII slug instead of trusting the input.
function sanitizeIdempotencyKey(key: string): string {
  return key
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // strip diacritics after decomposition
    .replace(/[^\x20-\x7e]/g, "-") // replace any remaining non-ASCII with a dash
    .replace(/-+/g, "-")
    .slice(0, 200);
}

async function send(payload: { from: string; to: string; subject: string; html: string }, idempotencyKey: string) {
  if (!RESEND_API_KEY) {
    console.warn("[email] RESEND_API_KEY not set — skipping send:", payload.subject);
    return { skipped: true };
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json",
      "Idempotency-Key": sanitizeIdempotencyKey(idempotencyKey),
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Resend API error (${res.status}): ${text}`);
  }
  return res.json();
}

export async function sendInvoiceEmail(
  to: string,
  clientName: string,
  invoiceNumber: string,
  total: number,
  currency: string,
  dueDate: string,
  invoiceUrl: string
) {
  const custom = await renderCustomTemplate("invoice", {
    client_name: clientName,
    invoice_number: invoiceNumber,
    currency,
    total: total.toLocaleString("en-IN"),
    due_date: dueDate,
    invoice_url: invoiceUrl,
  });

  return send(
    {
      from: `Elif Studio <${FROM}>`,
      to,
      subject: custom?.subject || `Invoice ${invoiceNumber} — ${currency} ${total.toLocaleString("en-IN")}`,
      html:
        custom?.html ||
        shell({
          eyebrow: `Invoice ${esc(invoiceNumber)}`,
          hero: `${esc(currency)} ${total.toLocaleString("en-IN")}`,
          body: bodyText([
            `Hi ${esc(clientName)}, a new invoice has been generated for your project. You can review the full breakdown and pay securely through your client portal.`,
            `Invoices are payable within seven days of issuance. If you have any questions about this invoice, feel free to reach out to us directly.`,
          ]),
          card: card([
            ["Invoice", esc(invoiceNumber)],
            ["Amount", `<strong style="color:#f4f2ed;">${esc(currency)} ${total.toLocaleString("en-IN")}</strong>`],
            ["Due Date", esc(dueDate)],
            ["Status", pill("Awaiting Payment", "#f59e0b")],
          ]),
          cta: { label: "View & Pay Invoice →", href: invoiceUrl },
          note: "Payments are processed securely via Razorpay. You'll receive a confirmation once your payment is complete.",
        }),
    },
    `invoice-${invoiceNumber}-sent-${today()}`
  );
}

export async function sendWelcomeEmail(to: string, name: string, tempPassword: string) {
  const custom = await renderCustomTemplate("welcome", { name, email: to, password: tempPassword });

  return send(
    {
      from: `Elif Studio <${FROM}>`,
      to,
      subject: custom?.subject || "Welcome to Elif Studio — Your Portal is Ready",
      html:
        custom?.html ||
        shell({
          eyebrow: "Welcome",
          hero: `Welcome, ${esc(name)}`,
          body: bodyText([
            `We're excited to have you on board. Your dedicated client portal is now live — a single place to track your project's progress, review deliverables, manage invoices, and communicate with our team.`,
            `Below are your login credentials. We recommend changing your password after your first sign-in for security.`,
          ]),
          card: card([
            ["Email", esc(to)],
            ["Temporary Password", `<code style="background:rgba(124,58,237,0.1);color:#7c3aed;padding:3px 10px;border-radius:6px;font-size:13px;font-family:monospace;">${esc(tempPassword)}</code>`],
            ["Portal", `<a href="${SITE}/login" style="color:#7c3aed;text-decoration:none;">elifstudio.in/login</a>`],
          ]),
          cta: { label: "Sign In to Your Portal →", href: `${SITE}/login` },
          note: "If you didn't request this account, you can safely ignore this email.",
        }),
    },
    `welcome-${to}-${today()}`
  );
}

export async function sendPaymentConfirmation(
  to: string,
  clientName: string,
  invoiceNumber: string,
  amount: number,
  currency: string
) {
  const custom = await renderCustomTemplate("payment_confirmed", {
    client_name: clientName,
    invoice_number: invoiceNumber,
    currency,
    amount: amount.toLocaleString("en-IN"),
  });

  return send(
    {
      from: `Elif Studio <${FROM}>`,
      to,
      subject: custom?.subject || `Payment Confirmed — ${invoiceNumber}`,
      html:
        custom?.html ||
        shell({
          eyebrow: "Payment Received",
          hero: "Thank You",
          accent: "#22c55e",
          body: bodyText([
            `Hi ${esc(clientName)}, we've successfully received your payment. Your invoice has been marked as paid and a receipt is available in your portal.`,
            `We appreciate your prompt payment. Our team will continue working on your project and keep you updated on progress through the portal.`,
          ]),
          card: card([
            ["Invoice", esc(invoiceNumber)],
            ["Amount Paid", `<strong style="color:#22c55e;">${esc(currency)} ${amount.toLocaleString("en-IN")}</strong>`],
            ["Status", pill("Paid", "#22c55e")],
            ["Date", new Date().toLocaleDateString("en-IN", { month: "long", day: "numeric", year: "numeric" })],
          ]),
          cta: { label: "View Receipt →", href: `${SITE}/portal/billing` },
          note: "This serves as your payment confirmation. A detailed receipt is available in your portal.",
        }),
    },
    `payment-${invoiceNumber}-confirmed-${today()}`
  );
}

export async function sendStatusUpdate(
  to: string,
  clientName: string,
  projectName: string,
  newStatus: string
) {
  const phaseDescriptions: Record<string, string> = {
    kickoff: "We're getting everything set up — gathering requirements, aligning on goals, and preparing the project roadmap.",
    research: "Our team is deep in research — analyzing your industry, competitors, and audience to inform the design direction.",
    design: "The creative phase is underway. We're crafting mockups and visual concepts for your review.",
    development: "Your project is being built. Our developers are turning the approved designs into a fully functional product.",
    review: "Everything is ready for your final review. Please check the deliverables and share any feedback through the portal.",
    launched: "Your project is live! We've deployed everything and it's now accessible to your audience.",
  };
  const desc = phaseDescriptions[newStatus.toLowerCase()] || `Your project has been updated to the ${newStatus} phase. Log in to your portal for full details.`;

  const custom = await renderCustomTemplate("status_update", {
    client_name: clientName,
    project_name: projectName,
    new_status: newStatus,
  });

  return send(
    {
      from: `Elif Studio <${FROM}>`,
      to,
      subject: custom?.subject || `Project Update — ${projectName} → ${newStatus}`,
      html:
        custom?.html ||
        shell({
          eyebrow: "Project Update",
          hero: esc(projectName),
          body: bodyText([
            `Hi ${esc(clientName)}, your project has moved to a new phase:`,
            `<div style="margin:8px 0 16px;padding:16px 24px;background:rgba(124,58,237,0.06);border:1px solid rgba(124,58,237,0.12);border-radius:12px;">${pill(esc(newStatus), "#7c3aed")}</div>`,
            desc,
            `You can track the full timeline, review deliverables, and communicate with our team through your portal at any time.`,
          ]),
          cta: { label: "View Project →", href: `${SITE}/portal/projects` },
        }),
    },
    `status-${projectName}-${newStatus}-${today()}`
  );
}

export async function sendFeedbackRequest(
  to: string,
  clientName: string,
  projectName: string,
  feedbackUrl: string
) {
  return send(
    {
      from: `Elif Studio <${FROM}>`,
      to,
      subject: `${projectName} is Live — We'd Love Your Feedback`,
      html: shell({
        eyebrow: "Project Launched 🎉",
        hero: `${esc(projectName)} is Live`,
        body: bodyText([
          `Hi ${esc(clientName)}, congratulations — your project has been successfully launched and is now live for your audience!`,
          `Working with you has been a great experience, and we'd love to hear your thoughts. Your feedback helps us improve our process and deliver even better results for future projects.`,
          `It only takes a minute, and it means a lot to our team. Whether it's about the design, communication, timeline, or anything else — we want to hear it all.`,
        ]),
        cta: { label: "Share Your Feedback →", href: feedbackUrl },
        note: "Thank you for choosing Elif Studio. We look forward to working with you again.",
      }),
    },
    `feedback-${projectName}-${today()}`
  );
}

export async function sendNewMessage(
  to: string,
  clientName: string,
  projectName: string,
  messagePreview: string
) {
  const safe = esc(messagePreview.slice(0, 250)) + (messagePreview.length > 250 ? "..." : "");

  const custom = await renderCustomTemplate("new_message", {
    client_name: clientName,
    project_name: projectName,
    message_preview: messagePreview,
  });

  return send(
    {
      from: `Elif Studio <${FROM}>`,
      to,
      subject: custom?.subject || `New Message on ${projectName}`,
      html:
        custom?.html ||
        shell({
          eyebrow: "New Message",
          hero: esc(projectName),
          body:
            bodyText([`Hi ${esc(clientName)}, you have a new message on your project. Here's a preview:`]) +
            quote(safe, "Message Preview"),
          cta: { label: "View Conversation →", href: `${SITE}/portal/messages` },
          note: "Reply directly through your portal to keep the conversation in one place.",
        }),
    },
    `message-${to}-${projectName}-${today()}`
  );
}

export async function sendTicketCreatedEmail(
  to: string,
  subject: string,
  category: string,
  priority: string,
  ticketUrl: string
) {
  const priorityColors: Record<string, string> = { low: "#8a8a86", normal: "#4d67ff", high: "#f59e0b", urgent: "#ef4444" };
  return send(
    {
      from: `Elif Studio <${FROM}>`,
      to,
      subject: `New Support Ticket: ${subject}`,
      html: shell({
        eyebrow: "New Support Ticket",
        hero: esc(subject),
        body: bodyText([
          `A new support ticket has been submitted and is awaiting review. The details are below.`,
          `Please review and respond at your earliest convenience to ensure a timely resolution.`,
        ]),
        card: card([
          ["Subject", `<strong style="color:#f4f2ed;">${esc(subject)}</strong>`],
          ["Category", esc(category.replace(/_/g, " "))],
          ["Priority", pill(esc(priority), priorityColors[priority] || "#4d67ff")],
          ["Status", pill("Open", "#22c55e")],
        ]),
        cta: { label: "View Ticket →", href: ticketUrl },
      }),
    },
    `ticket-created-${subject.slice(0, 30)}-${today()}`
  );
}

export async function sendTicketReplyEmail(
  to: string,
  recipientName: string,
  ticketSubject: string,
  replyPreview: string,
  senderLabel: string,
  ticketUrl: string
) {
  const safe = esc(replyPreview.slice(0, 350)) + (replyPreview.length > 350 ? "..." : "");
  return send(
    {
      from: `Elif Studio <${FROM}>`,
      to,
      subject: `Reply on: ${ticketSubject}`,
      html: shell({
        eyebrow: "Ticket Reply",
        hero: esc(ticketSubject),
        body:
          bodyText([
            `Hi ${esc(recipientName)}, there's a new reply on your support ticket from <strong style="color:#f4f2ed;">${esc(senderLabel)}</strong>:`,
          ]) + quote(safe, `${esc(senderLabel)}'s Reply`),
        cta: { label: "View Full Conversation →", href: ticketUrl },
        note: "You can reply directly through your portal to continue the conversation.",
      }),
    },
    `ticket-reply-${ticketSubject.slice(0, 30)}-${to}-${today()}`
  );
}

export async function sendTicketStatusEmail(
  to: string,
  recipientName: string,
  ticketSubject: string,
  newStatus: string,
  ticketUrl: string
) {
  const statusColors: Record<string, string> = { open: "#22c55e", in_progress: "#4d67ff", resolved: "#7c3aed", closed: "#8a8a86" };
  const statusMessages: Record<string, string> = {
    open: "Your ticket has been reopened and our team will review it shortly.",
    in_progress: "Our team is actively working on your request. We'll update you as soon as there's progress.",
    resolved: "We believe your issue has been resolved. If everything looks good, no further action is needed. If the issue persists, feel free to reopen the ticket through your portal.",
    closed: "Your ticket has been closed. If you need further assistance on this topic, you can always create a new ticket.",
  };
  const msg = statusMessages[newStatus] || `Your ticket status has been updated to ${newStatus.replace(/_/g, " ")}.`;

  return send(
    {
      from: `Elif Studio <${FROM}>`,
      to,
      subject: `Ticket Update: ${ticketSubject}`,
      html: shell({
        eyebrow: "Ticket Update",
        hero: esc(ticketSubject),
        body: bodyText([
          `Hi ${esc(recipientName)}, your support ticket has been updated:`,
          `<div style="margin:8px 0 16px;text-align:center;">${pill(esc(newStatus.replace(/_/g, " ")), statusColors[newStatus] || "#4d67ff")}</div>`,
          msg,
        ]),
        cta: { label: "View Ticket →", href: ticketUrl },
        note: "Thank you for your patience. We're here to help.",
      }),
    },
    `ticket-status-${ticketSubject.slice(0, 30)}-${newStatus}-${today()}`
  );
}

export async function sendPaymentReminder(
  to: string,
  clientName: string,
  invoiceNumber: string,
  total: number,
  currency: string,
  reminderType: string,
  invoiceUrl: string
) {
  const isOverdue = reminderType.startsWith("overdue");
  const accent = isOverdue ? "#ef4444" : "#f59e0b";

  const headlines: Record<string, string> = {
    upcoming: "Payment Reminder",
    due_today: "Payment Due Today",
    overdue_3d: "Payment Overdue",
    overdue_7d: "Second Reminder",
  };

  const bodyMessages: Record<string, string[]> = {
    upcoming: [
      `Hi ${esc(clientName)}, this is a friendly reminder that your invoice <strong style="color:#f4f2ed;">${esc(invoiceNumber)}</strong> for <strong style="color:#f4f2ed;">${esc(currency)} ${total.toLocaleString("en-IN")}</strong> is due in 3 days.`,
      `You can review the full invoice and pay securely through your client portal. Early payment helps us keep your project moving smoothly.`,
    ],
    due_today: [
      `Hi ${esc(clientName)}, your invoice <strong style="color:#f4f2ed;">${esc(invoiceNumber)}</strong> for <strong style="color:#f4f2ed;">${esc(currency)} ${total.toLocaleString("en-IN")}</strong> is due today.`,
      `Please complete your payment at your earliest convenience to avoid any late fees. You can pay securely through your portal in just a few clicks.`,
    ],
    overdue_3d: [
      `Hi ${esc(clientName)}, your invoice <strong style="color:#f4f2ed;">${esc(invoiceNumber)}</strong> for <strong style="color:#f4f2ed;">${esc(currency)} ${total.toLocaleString("en-IN")}</strong> is now 3 days overdue.`,
      `We understand things can get busy. Please take a moment to complete your payment through the portal. If you're experiencing any issues, don't hesitate to reach out — we're happy to help.`,
    ],
    overdue_7d: [
      `Hi ${esc(clientName)}, this is a second reminder that your invoice <strong style="color:#f4f2ed;">${esc(invoiceNumber)}</strong> for <strong style="color:#f4f2ed;">${esc(currency)} ${total.toLocaleString("en-IN")}</strong> is now 7 days overdue.`,
      `Overdue invoices may accrue a late fee of 2% per month. We'd appreciate your prompt attention to this matter. If there's a reason for the delay, please let us know and we'll work with you.`,
    ],
  };

  return send(
    {
      from: `Elif Studio <${FROM}>`,
      to,
      subject: `${headlines[reminderType] || "Payment Reminder"} — ${invoiceNumber}`,
      html: shell({
        eyebrow: isOverdue ? "Payment Overdue" : "Payment Reminder",
        hero: `${esc(currency)} ${total.toLocaleString("en-IN")}`,
        accent,
        body: bodyText(bodyMessages[reminderType] || bodyMessages.upcoming),
        card: card([
          ["Invoice", esc(invoiceNumber)],
          ["Amount", `<strong style="color:#f4f2ed;">${esc(currency)} ${total.toLocaleString("en-IN")}</strong>`],
          ["Status", pill(isOverdue ? "Overdue" : "Due", accent)],
        ]),
        cta: { label: "Pay Now →", href: invoiceUrl },
        note: "Payments are processed securely via Razorpay. Contact us if you need assistance.",
      }),
    },
    `reminder-${invoiceNumber}-${reminderType}-${today()}`
  );
}

export async function sendContractEmail(
  to: string,
  clientName: string,
  contractTitle: string,
  contractUrl: string
) {
  const custom = await renderCustomTemplate("contract_sent", {
    client_name: clientName,
    title: contractTitle,
    contract_url: contractUrl,
  });

  return send(
    {
      from: `Elif Studio <${FROM}>`,
      to,
      subject: custom?.subject || `Contract Ready: ${contractTitle} — Elif Studio`,
      html:
        custom?.html ||
        shell({
          eyebrow: "Contract Ready for Review",
          hero: esc(contractTitle),
          body: bodyText([
            `Hi ${esc(clientName)}, a service agreement has been prepared for your review and digital signature.`,
            `Please take a moment to read through the terms carefully. The contract covers the scope of work, deliverables, timeline, compensation, and other important details about our engagement.`,
            `Once you're satisfied with the terms, you can sign the contract directly through your portal with a single click. If you have any questions or need clarifications before signing, don't hesitate to reach out.`,
          ]),
          card: card([
            ["Document", `<strong style="color:#f4f2ed;">${esc(contractTitle)}</strong>`],
            ["Type", "Service Agreement"],
            ["Action Required", pill("Review & Sign", "#7c3aed")],
          ]),
          cta: { label: "Review & Sign Contract →", href: contractUrl },
          note: "This contract is valid until signed or expired. You can download a PDF copy from your portal.",
        }),
    },
    `contract-${contractTitle.slice(0, 30)}-sent-${today()}`
  );
}

export async function sendWeeklyDigest(
  to: string,
  clientName: string,
  data: {
    projectName: string;
    phase: string;
    pendingDeliverables: number;
    unreadMessages: number;
    nextPayment: string | null;
    recentActivity: string[];
  }
) {
  const activityHtml =
    data.recentActivity.length > 0
      ? data.recentActivity
          .map(
            (a) =>
              `<tr><td style="padding:8px 0;font-size:13px;color:#a0a09b;border-bottom:1px solid rgba(255,255,255,0.04);">• ${esc(a)}</td></tr>`
          )
          .join("")
      : `<tr><td style="padding:8px 0;font-size:13px;color:#555;">No recent activity</td></tr>`;

  return send(
    {
      from: `Elif Studio <${FROM}>`,
      to,
      subject: `Weekly Update — ${data.projectName}`,
      html: shell({
        eyebrow: "Weekly Digest",
        hero: esc(data.projectName),
        body:
          bodyText([`Hi ${esc(clientName)}, here's your weekly project summary:`]) +
          card([
            ["Current Phase", `<strong style="color:#f4f2ed;">${esc(data.phase)}</strong>`],
            ["Pending Review", `${data.pendingDeliverables} deliverable${data.pendingDeliverables !== 1 ? "s" : ""}`],
            ["Unread Messages", String(data.unreadMessages)],
            ...(data.nextPayment ? [["Next Payment", data.nextPayment] as [string, string]] : []),
          ]) +
          `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:rgba(255,255,255,0.025);border:1px solid rgba(255,255,255,0.06);border-radius:14px;padding:8px 24px;margin:16px 0;"><tr><td style="padding:12px 0;font-family:monospace;font-size:9px;letter-spacing:1.5px;text-transform:uppercase;color:#555;border-bottom:1px solid rgba(255,255,255,0.04);">Recent Activity</td></tr>${activityHtml}</table>`,
        cta: { label: "View Project →", href: `${SITE}/portal/projects` },
      }),
    },
    `digest-${to}-${today()}`
  );
}

export async function sendOnboardingDay2(to: string, clientName: string) {
  return send(
    {
      from: `Elif Studio <${FROM}>`,
      to,
      subject: "Getting Started — Submit Your Project Brief",
      html: shell({
        eyebrow: "Getting Started",
        hero: "Submit Your Project Brief",
        body: bodyText([
          `Hi ${esc(clientName)}, now that your portal is set up, the next step is to submit your project brief. This helps us understand your vision, goals, and requirements.`,
          `The brief covers key details like your business name, target audience, competitors, brand keywords, and any specific goals you have in mind. The more detail you provide, the better we can tailor our approach.`,
          `You can find the brief form in your project page. It takes about 10 minutes to complete, and you can save and come back to it anytime.`,
          `If you need help filling it out or have questions about what to include, don't hesitate to send us a message through the portal.`,
        ]),
        cta: { label: "Fill Your Brief →", href: `${SITE}/portal/projects` },
        note: "A well-prepared brief leads to better results and fewer revisions.",
      }),
    },
    `onboarding-day2-${to}-${today()}`
  );
}

export async function sendOnboardingDay5(to: string, clientName: string) {
  return send(
    {
      from: `Elif Studio <${FROM}>`,
      to,
      subject: "What to Expect — Your Project Journey",
      html: shell({
        eyebrow: "Your Project Journey",
        hero: "What to Expect",
        body: bodyText([
          `Hi ${esc(clientName)}, we wanted to give you a quick overview of how your project will progress through our process.`,
          `<strong style="color:#f4f2ed;">Kick-off →</strong> We align on goals, timeline, and deliverables.`,
          `<strong style="color:#f4f2ed;">Research →</strong> We analyze your industry, audience, and competitors.`,
          `<strong style="color:#f4f2ed;">Design →</strong> We create mockups and visual concepts for your review.`,
          `<strong style="color:#f4f2ed;">Development →</strong> We build the approved designs into a working product.`,
          `<strong style="color:#f4f2ed;">Review →</strong> You review the final deliverables and provide feedback.`,
          `<strong style="color:#f4f2ed;">Launch →</strong> We deploy everything and your project goes live!`,
          `You can track progress, review deliverables, communicate with our team, and manage invoices — all through your portal. We'll notify you at every step.`,
        ]),
        cta: { label: "View Your Portal →", href: `${SITE}/portal` },
      }),
    },
    `onboarding-day5-${to}-${today()}`
  );
}

export async function sendStaleReviewReminder(
  to: string,
  clientName: string,
  deliverableTitle: string,
  projectName: string,
  daysInReview: number
) {
  return send(
    {
      from: `Elif Studio <${FROM}>`,
      to,
      subject: `Review Needed — ${deliverableTitle}`,
      html: shell({
        eyebrow: "Review Pending",
        hero: esc(deliverableTitle),
        body: bodyText([
          `Hi ${esc(clientName)}, the deliverable <strong style="color:#f4f2ed;">${esc(deliverableTitle)}</strong> on your project <strong style="color:#f4f2ed;">${esc(projectName)}</strong> has been waiting for your review for ${daysInReview} days.`,
          `Your feedback helps us move forward and stay on schedule. Please take a moment to review it and either approve or request changes through your portal.`,
          `If you need more time or have questions, just let us know — we're happy to walk you through it.`,
        ]),
        cta: { label: "Review Deliverable →", href: `${SITE}/portal/projects` },
        note: "Unreviewed deliverables may be deemed approved after the review window.",
      }),
    },
    `stale-review-${deliverableTitle.slice(0, 30)}-${today()}`
  );
}

export async function sendInactiveNudge(
  to: string,
  clientName: string,
  projectName: string,
  phase: string,
  daysSinceLogin: number
) {
  return send(
    {
      from: `Elif Studio <${FROM}>`,
      to,
      subject: `We Miss You — ${projectName} Update`,
      html: shell({
        eyebrow: "Project Update",
        hero: `We Miss You, ${esc(clientName)}`,
        body: bodyText([
          `It's been ${daysSinceLogin} days since you last visited your portal. Your project <strong style="color:#f4f2ed;">${esc(projectName)}</strong> is currently in the <strong style="color:#f4f2ed;">${esc(phase)}</strong> phase.`,
          `We've been making progress and there may be updates waiting for your review. Log in to see the latest deliverables, messages, and project status.`,
          `If you have any questions or concerns, we're always here to help.`,
        ]),
        cta: { label: "View Your Project →", href: `${SITE}/portal/projects` },
      }),
    },
    `inactive-${to}-${today()}`
  );
}

export async function sendOverdueEscalation(
  to: string,
  clientName: string,
  invoiceNumber: string,
  total: number,
  currency: string,
  daysOverdue: number,
  invoiceUrl: string
) {
  return send(
    {
      from: `Elif Studio <${FROM}>`,
      to,
      subject: `Formal Notice — Invoice ${invoiceNumber} (${daysOverdue} Days Overdue)`,
      html: shell({
        eyebrow: "Formal Notice",
        hero: `${esc(currency)} ${total.toLocaleString("en-IN")}`,
        accent: "#ef4444",
        body: bodyText([
          `Hi ${esc(clientName)}, this is a formal notice regarding your invoice <strong style="color:#f4f2ed;">${esc(invoiceNumber)}</strong> which is now <strong style="color:#ef4444;">${daysOverdue} days overdue</strong>.`,
          `As outlined in our service agreement, overdue invoices accrue a late fee of 2% per month. Additionally, we reserve the right to suspend active work on accounts that remain overdue for more than 14 days.`,
          `We understand that delays can happen. If you're experiencing any difficulties, please reach out to us directly so we can discuss a resolution.`,
          `To avoid further action, please complete your payment at your earliest convenience through the portal.`,
        ]),
        card: card([
          ["Invoice", esc(invoiceNumber)],
          ["Amount Due", `<strong style="color:#ef4444;">${esc(currency)} ${total.toLocaleString("en-IN")}</strong>`],
          ["Days Overdue", `<strong style="color:#ef4444;">${daysOverdue}</strong>`],
          ["Status", pill("Overdue", "#ef4444")],
        ]),
        cta: { label: "Pay Now →", href: invoiceUrl },
        note: "If you have already made this payment, please disregard this notice.",
      }),
    },
    `overdue-escalation-${invoiceNumber}-${today()}`
  );
}

export async function sendContractExpiryAlert(
  to: string,
  recipientName: string,
  contractTitle: string,
  daysUntilExpiry: number,
  contractUrl: string
) {
  return send(
    {
      from: `Elif Studio <${FROM}>`,
      to,
      subject: `Contract Expiring — ${contractTitle} (${daysUntilExpiry} days)`,
      html: shell({
        eyebrow: "Contract Expiring",
        hero: esc(contractTitle),
        accent: "#f59e0b",
        body: bodyText([
          `Hi ${esc(recipientName)}, the contract <strong style="color:#f4f2ed;">${esc(contractTitle)}</strong> will expire in <strong style="color:#f59e0b;">${daysUntilExpiry} days</strong>.`,
          `If you haven't had a chance to review and sign it yet, please do so before it expires. Once expired, a new contract will need to be issued.`,
        ]),
        cta: { label: "Review Contract →", href: contractUrl },
      }),
    },
    `contract-expiry-${contractTitle.slice(0, 30)}-${today()}`
  );
}

export async function sendPostLaunchCheckin(to: string, clientName: string, projectName: string) {
  return send(
    {
      from: `Elif Studio <${FROM}>`,
      to,
      subject: `How's Everything Running? — ${projectName}`,
      html: shell({
        eyebrow: "Check-In",
        hero: `How's ${esc(projectName)} Running?`,
        body: bodyText([
          `Hi ${esc(clientName)}, it's been a week since we launched <strong style="color:#f4f2ed;">${esc(projectName)}</strong>. We wanted to check in and make sure everything is running smoothly.`,
          `If you've noticed any issues, have questions, or need any adjustments, you can raise a support ticket through your portal and our team will get right on it.`,
          `We're here to make sure your project continues to perform at its best.`,
        ]),
        cta: { label: "Raise a Ticket →", href: `${SITE}/portal/tickets` },
      }),
    },
    `post-launch-${projectName.slice(0, 30)}-${today()}`
  );
}

export async function sendReferralAsk(to: string, clientName: string, projectName: string) {
  return send(
    {
      from: `Elif Studio <${FROM}>`,
      to,
      subject: `Know Someone Who Could Use Our Help?`,
      html: shell({
        eyebrow: "Referral",
        hero: "Spread the Word",
        body: bodyText([
          `Hi ${esc(clientName)}, we're so glad you had a great experience with <strong style="color:#f4f2ed;">${esc(projectName)}</strong>. Your positive feedback means the world to us.`,
          `If you know anyone — a friend, colleague, or business partner — who could benefit from our services, we'd love an introduction. Great work comes from great relationships, and referrals are the highest compliment we can receive.`,
          `Simply forward this email or have them reach out to us at info@elifstudio.in. We'll take great care of them, just like we did with you.`,
        ]),
        cta: { label: "Visit Elif Studio →", href: SITE },
        note: "Thank you for being a valued client. We look forward to working together again.",
      }),
    },
    `referral-${to}-${today()}`
  );
}

// ─── Email Theme Helper ───

/**
 * Get the email theme preference for a client.
 * Returns "dark" (default) or "light".
 */
export async function getEmailTheme(clientId: string): Promise<"dark" | "light"> {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) return "dark";

    const supabase = createSupabaseClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data } = await supabase
      .from("notification_preferences")
      .select("email_theme")
      .eq("user_id", clientId)
      .single();

    return (data?.email_theme as "dark" | "light") || "dark";
  } catch {
    return "dark";
  }
}
