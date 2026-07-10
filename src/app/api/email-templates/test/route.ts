import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

// Sends the current (possibly-unsaved) subject/body of a template to the
// logged-in admin's own email address, so it can be checked in a real inbox
// before enabling it. Any {{VARIABLE}} placeholders are swapped for a
// bracketed sample value — this is a test send, not a real notification, so
// there's no real client/invoice/ticket data to substitute in.

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const FROM = process.env.EMAIL_FROM || "info@elifstudio.in";

function fillSampleVariables(text: string): string {
  return text.replace(/\{\{(\w+)\}\}/g, (_match, name: string) => `[Sample ${name.replace(/_/g, " ")}]`);
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || !user.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { subject, body_html } = await request.json();
    if (!subject || !body_html) {
      return NextResponse.json({ error: "subject and body_html are required" }, { status: 400 });
    }

    if (!RESEND_API_KEY) {
      return NextResponse.json(
        { error: "RESEND_API_KEY is not configured, so test emails can't be sent from this environment." },
        { status: 503 }
      );
    }

    const filledSubject = fillSampleVariables(subject);
    const filledBody = fillSampleVariables(body_html);

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `template-test-${user.id}-${Date.now()}`,
      },
      body: JSON.stringify({
        from: `Elif Studio <${FROM}>`,
        to: user.email,
        subject: `[TEST] ${filledSubject}`,
        html: filledBody,
      }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      console.error("Resend API error:", res.status, text);
      return NextResponse.json({ error: "Resend rejected the test send. Check server logs for details." }, { status: 502 });
    }

    return NextResponse.json({ sent: true, to: user.email });
  } catch (err) {
    console.error("Template test-send error:", err);
    return NextResponse.json({ error: "Failed to send test email" }, { status: 500 });
  }
}
