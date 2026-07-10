import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

// Previews exactly what the Compose tab would send: the current subject/
// body/CTA (wrapped in the same branded shell /api/email/send uses), or --
// when a saved template is selected -- the template's own body_html as-is,
// with {{client_name}}/{{email}} filled with sample values. Replaces the old
// behavior of always rendering a hardcoded "welcome" sample regardless of
// what was actually being composed.

const FROM_LOGO_SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://elifstudio.in";
const LOGO = `${FROM_LOGO_SITE}/logo-transparent.png`;

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function fillTemplate(text: string, vars: Record<string, string>): string {
  return text.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => (key in vars ? esc(vars[key]) : `{{${key}}}`));
}

function buildHtml(subject: string, body: string, ctaLabel?: string, ctaUrl?: string): string {
  const ctaBlock = ctaLabel && ctaUrl ? `
  <tr><td align="center" style="padding:32px 40px 0;">
    <table role="presentation" cellpadding="0" cellspacing="0">
      <tr><td style="background:linear-gradient(135deg,#7c3aed,#4d67ff);border-radius:12px;">
        <a href="${esc(ctaUrl)}" style="display:inline-block;padding:16px 36px;font-family:monospace;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#fff;text-decoration:none;font-weight:600;">${esc(ctaLabel)}</a>
      </td></tr>
    </table>
  </td></tr>` : "";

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
  <p style="margin:0;font-family:monospace;font-size:9px;letter-spacing:3px;text-transform:uppercase;color:#7c3aed;">FROM ELIF STUDIO</p>
</td></tr>
<tr><td align="center" style="padding:12px 40px 0;">
  <h1 style="margin:0;font-size:28px;font-weight:700;color:#f4f2ed;letter-spacing:-0.5px;line-height:1.2;">${esc(subject)}</h1>
</td></tr>
<tr><td align="center" style="padding:20px 40px 0;">
  <div style="width:40px;height:2px;background:#7c3aed;margin:0 auto;"></div>
</td></tr>
<tr><td style="padding:24px 40px 0;">
  ${body.split("\n").filter(Boolean).map((p) => `<p style="margin:0 0 14px;font-size:15px;color:#a0a09b;line-height:1.8;">${esc(p)}</p>`).join("")}
</td></tr>
${ctaBlock}
<tr><td style="padding:40px 40px 32px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
    <tr><td colspan="2" style="padding-bottom:20px;border-bottom:1px solid rgba(255,255,255,0.05);"></td></tr>
    <tr><td colspan="2" style="padding-top:20px;" align="center">
      <img src="${LOGO}" alt="E" width="32" style="display:block;width:32px;height:auto;opacity:0.4;margin:0 auto 12px;" />
      <p style="margin:0 0 6px;font-family:monospace;font-size:9px;letter-spacing:2px;text-transform:uppercase;color:#444;">Elif Studio · elifstudio.in</p>
    </td></tr>
  </table>
</td></tr>
</table>
</td></tr>
</table>
</body></html>`;
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const admin = createAdminClient();
    const { data: profile } = await admin.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { subject, body, cta_label, cta_url, raw_html } = await request.json();
    if (!subject || !body) {
      return NextResponse.json({ error: "subject and body are required" }, { status: 400 });
    }

    const html = raw_html
      ? fillTemplate(body, { client_name: "Sample Client", email: "sample.client@example.com" })
      : buildHtml(subject, body, cta_label, cta_url);

    return new NextResponse(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
  } catch (err) {
    console.error("Compose preview error:", err);
    return NextResponse.json({ error: "Failed to generate preview" }, { status: 500 });
  }
}
