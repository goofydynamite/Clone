import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";
import { headers } from "next/headers";

function getLogoUrl(h: Headers): string {
  const host = h.get("host") || "localhost:3000";
  const proto = host.startsWith("localhost") ? "http" : "https";
  return `${proto}://${host}/logo-transparent.png`;
}

function shell(logo: string, eyebrow: string, hero: string, body: string): string {
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#000;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#000;">
<tr><td align="center" style="padding:48px 20px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#0a0a0a;border:1px solid rgba(255,255,255,0.07);border-radius:20px;overflow:hidden;">
<tr><td align="center" style="padding:40px 40px 0;"><img src="${logo}" alt="Elif Studio" width="130" style="display:block;width:130px;height:auto;opacity:0.9;" /></td></tr>
<tr><td align="center" style="padding:28px 40px 0;"><p style="margin:0;font-family:monospace;font-size:9px;letter-spacing:3px;text-transform:uppercase;color:#7c3aed;">${eyebrow}</p></td></tr>
<tr><td align="center" style="padding:12px 40px 0;"><h1 style="margin:0;font-size:30px;font-weight:700;color:#f4f2ed;letter-spacing:-0.5px;line-height:1.2;">${hero}</h1></td></tr>
<tr><td align="center" style="padding:20px 40px 0;"><div style="width:40px;height:2px;background:#7c3aed;margin:0 auto;"></div></td></tr>
<tr><td style="padding:24px 40px 0;">${body}</td></tr>
<tr><td align="center" style="padding:32px 40px 0;">
  <table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:linear-gradient(135deg,#7c3aed,#4d67ff);border-radius:12px;">
    <a href="#" style="display:inline-block;padding:16px 36px;font-family:monospace;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#fff;text-decoration:none;font-weight:600;">View in Portal →</a>
  </td></tr></table>
</td></tr>
<tr><td style="padding:40px 40px 32px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
    <tr><td style="padding-bottom:20px;border-bottom:1px solid rgba(255,255,255,0.05);"></td></tr>
    <tr><td style="padding-top:20px;" align="center">
      <img src="${logo}" alt="E" width="32" style="display:block;width:32px;height:auto;opacity:0.4;margin:0 auto 12px;" />
      <p style="margin:0 0 6px;font-family:monospace;font-size:9px;letter-spacing:2px;text-transform:uppercase;color:#444;">Elif Studio · elifstudio.in</p>
      <p style="margin:0;font-family:monospace;font-size:8px;letter-spacing:1px;color:#333;">You received this because you have an account at elifstudio.in</p>
    </td></tr>
  </table>
</td></tr>
</table></td></tr></table></body></html>`;
}

function p(text: string) {
  return `<p style="margin:0 0 14px;font-size:15px;color:#a0a09b;line-height:1.8;">${text}</p>`;
}

function card(rows: string[][]) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:rgba(255,255,255,0.025);border:1px solid rgba(255,255,255,0.06);border-radius:14px;padding:8px 24px;margin:16px 0;">${rows.map(([l, v]) => `<tr><td style="padding:12px 0;font-family:monospace;font-size:9px;letter-spacing:1.5px;text-transform:uppercase;color:#555;width:130px;border-bottom:1px solid rgba(255,255,255,0.04);">${l}</td><td style="padding:12px 0;font-size:14px;color:#f4f2ed;border-bottom:1px solid rgba(255,255,255,0.04);">${v}</td></tr>`).join("")}</table>`;
}

function pill(text: string, color: string) {
  return `<span style="padding:4px 12px;background:${color}15;border:1px solid ${color}30;border-radius:6px;font-family:monospace;font-size:10px;color:${color};">${text}</span>`;
}

function quote(label: string, text: string) {
  return `<div style="padding:20px 24px;background:rgba(255,255,255,0.025);border-left:3px solid #7c3aed;border-radius:0 12px 12px 0;margin:16px 0;"><p style="margin:0 0 8px;font-family:monospace;font-size:9px;letter-spacing:1.5px;text-transform:uppercase;color:#7c3aed;">${label}</p><p style="margin:0;font-size:14px;color:#f4f2ed;line-height:1.8;font-style:italic;">&ldquo;${text}&rdquo;</p></div>`;
}

function statusBlock(text: string) {
  return `<div style="margin:8px 0 16px;padding:16px 24px;background:rgba(124,58,237,0.06);border:1px solid rgba(124,58,237,0.12);border-radius:12px;">${pill(text, "#7c3aed")}</div>`;
}

const GENERATORS: Record<string, (logo: string) => string> = {
  welcome: (l) => shell(l, "Welcome", "Welcome, John Doe",
    p("We&apos;re excited to have you on board. Your dedicated client portal is now live — a single place to track your project&apos;s progress, review deliverables, manage invoices, and communicate with our team.") +
    p("Below are your login credentials. We recommend changing your password after your first sign-in for security.") +
    card([["Email", "john@example.com"], ["Password", "<code style='background:rgba(124,58,237,0.1);color:#7c3aed;padding:3px 10px;border-radius:6px;'>temp-pass-123</code>"], ["Portal", "elifstudio.in/login"]])
  ),
  invoice: (l) => shell(l, "Invoice INV-001", "INR 1,50,000",
    p("Hi John, a new invoice has been generated for your project. You can review the full breakdown and pay securely through your client portal.") +
    p("Invoices are payable within seven days of issuance.") +
    card([["Invoice", "INV-001"], ["Amount", "<strong style='color:#f4f2ed;'>INR 1,50,000</strong>"], ["Due Date", "May 15, 2026"], ["Status", pill("AWAITING PAYMENT", "#f59e0b")]])
  ),
  payment: (l) => shell(l, "Payment Received", "Thank You",
    p("Hi John, we&apos;ve successfully received your payment. Your invoice has been marked as paid and a receipt is available in your portal.") +
    p("We appreciate your prompt payment. Our team will continue working on your project.") +
    card([["Invoice", "INV-001"], ["Amount Paid", "<strong style='color:#22c55e;'>INR 1,50,000</strong>"], ["Status", pill("PAID", "#22c55e")]])
  ),
  status: (l) => shell(l, "Project Update", "Website Redesign",
    p("Hi John, your project has moved to a new phase:") + statusBlock("DESIGN") +
    p("The creative phase is underway. We&apos;re crafting mockups and visual concepts for your review.")
  ),
  feedback: (l) => shell(l, "Project Launched 🎉", "Website Redesign is Live",
    p("Hi John, congratulations — your project has been successfully launched and is now live for your audience!") +
    p("Working with you has been a great experience, and we&apos;d love to hear your thoughts. Your feedback helps us improve our process.") +
    p("It only takes a minute, and it means a lot to our team.")
  ),
  message: (l) => shell(l, "New Message", "Website Redesign",
    p("Hi John, you have a new message on your project. Here&apos;s a preview:") +
    quote("Message Preview", "The homepage mockups are ready for your review. Please check the deliverables section.")
  ),
  contract: (l) => shell(l, "Contract Ready for Review", "Service Agreement",
    p("Hi John, a service agreement has been prepared for your review and digital signature.") +
    p("Please take a moment to read through the terms carefully. Once satisfied, you can sign directly through your portal.") +
    card([["Document", "<strong style='color:#f4f2ed;'>Service Agreement</strong>"], ["Type", "Service Agreement"], ["Action", pill("REVIEW &amp; SIGN", "#7c3aed")]])
  ),
  ticket_created: (l) => shell(l, "New Support Ticket", "Homepage not loading on mobile",
    p("A new support ticket has been submitted and is awaiting review.") +
    card([["Subject", "<strong style='color:#f4f2ed;'>Homepage not loading on mobile</strong>"], ["Category", "Bug Report"], ["Priority", pill("HIGH", "#f59e0b")], ["Status", pill("OPEN", "#22c55e")]])
  ),
  ticket_reply: (l) => shell(l, "Ticket Reply", "Homepage not loading on mobile",
    p("Hi John, there&apos;s a new reply on your support ticket from <strong style='color:#f4f2ed;'>Elif Studio</strong>:") +
    quote("Elif Studio&apos;s Reply", "We&apos;ve identified the issue and pushed a fix. Please clear your cache and try again.")
  ),
  ticket_status: (l) => shell(l, "Ticket Update", "Homepage not loading on mobile",
    p("Hi John, your support ticket has been updated:") +
    `<div style="margin:8px 0 16px;text-align:center;">${pill("RESOLVED", "#7c3aed")}</div>` +
    p("We believe your issue has been resolved. If everything looks good, no further action is needed.")
  ),
  reminder: (l) => shell(l, "Payment Reminder", "INR 1,50,000",
    p("Hi John, this is a friendly reminder that your invoice <strong style='color:#f4f2ed;'>INV-001</strong> for <strong style='color:#f4f2ed;'>INR 1,50,000</strong> is due in 3 days.") +
    p("You can review the full invoice and pay securely through your client portal.") +
    card([["Invoice", "INV-001"], ["Amount", "<strong style='color:#f4f2ed;'>INR 1,50,000</strong>"], ["Status", pill("DUE", "#f59e0b")]])
  ),
};

export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const admin = createAdminClient();
    const { data: profile } = await admin.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const url = new URL(request.url);
    const type = url.searchParams.get("type") || "welcome";

    const generator = GENERATORS[type];
    if (!generator) return NextResponse.json({ error: "Unknown template type" }, { status: 400 });

    const reqHeaders = await headers();
    const logo = getLogoUrl(reqHeaders);

    return new NextResponse(generator(logo), {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  } catch (err) {
    console.error("Email preview error:", err);
    return NextResponse.json({ error: "Failed to generate preview" }, { status: 500 });
  }
}
