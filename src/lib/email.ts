// Minimal email helper for the Invoices module, ported from the backup's
// much larger src/lib/email.ts (which used the `resend` npm package).
//
// NOTE: the `resend` package is not installed in this repo, and adding a new
// dependency is out of scope for this port. Instead this calls the Resend
// HTTP API directly with `fetch`, preserving the same email content/behavior
// without requiring the SDK. Only `sendInvoiceEmail` (used by the invoices
// module) is ported — the backup's other ~20 email functions (welcome,
// payment confirmation, tickets, digests, etc.) belong to other modules and
// were intentionally not ported here.

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const FROM = process.env.EMAIL_FROM || "info@elifstudio.in";
const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://elifstudio.in";
const LOGO = `${SITE}/logo-transparent.png`;

const today = () => new Date().toISOString().split("T")[0];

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

function bodyText(lines: string[]): string {
  return lines
    .map((l) => `<p style="margin:0 0 14px;font-size:15px;color:#a0a09b;line-height:1.8;">${l}</p>`)
    .join("");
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
      "Idempotency-Key": idempotencyKey,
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
  return send(
    {
      from: `Elif Studio <${FROM}>`,
      to,
      subject: `Invoice ${invoiceNumber} — ${currency} ${total.toLocaleString("en-IN")}`,
      html: shell({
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
