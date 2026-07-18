import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";
import { sendTelegramAlert } from "@/lib/telegram";
import { sendWelcomeEmail } from "@/lib/email";

import crypto from "crypto";

function generatePassword(length = 12) {
  const chars = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$";
  const bytes = crypto.randomBytes(length);
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

export async function POST(request: Request) {
  try {
    const { fullName, email, phone, company, createProject, projectTitle, sendEmail } =
      await request.json();

    const supabase = await createClient();

    // Verify caller is admin
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Generate temp password
    const tempPassword = generatePassword();

    // Use admin client (service_role) to create user — bypasses RLS
    const adminSupabase = createAdminClient();

    const { data: authData, error: authError } = await adminSupabase.auth.admin.createUser({
      email,
      password: tempPassword,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });

    if (authError) {
      return NextResponse.json({ error: authError.message }, { status: 400 });
    }

    const newUserId = authData.user.id;

    // Update profile with role and extra fields using admin client (bypasses RLS)
    const { error: profileError } = await adminSupabase
      .from("profiles")
      .update({
        full_name: fullName,
        company: company || null,
        phone: phone || null,
        role: "client",
        is_active: true,
        owner_id: user.id,
      })
      .eq("id", newUserId);

    if (profileError) {
      console.error("Profile update error:", profileError);
      // Profile might not exist yet if trigger hasn't fired — try insert
      await adminSupabase.from("profiles").upsert({
        id: newUserId,
        full_name: fullName,
        email,
        company: company || null,
        phone: phone || null,
        role: "client",
        is_active: true,
        owner_id: user.id,
      });
    }

    // Create project if requested
    if (createProject && projectTitle) {
      await adminSupabase.from("projects").insert({
        title: projectTitle,
        client_id: newUserId,
        status: "kickoff",
        owner_id: user.id,
      });
    }

    // Send welcome email. If it fails (or Resend isn't configured in this
    // environment), fall through and still return tempPassword below so the
    // admin has a way to hand the client their login manually instead of
    // the password being silently lost.
    let emailSent = false;
    if (sendEmail) {
      try {
        const result = await sendWelcomeEmail(email, fullName, tempPassword);
        emailSent = !("skipped" in result && result.skipped);
      } catch (err) {
        console.error("[clients/create] Welcome email failed to send:", err);
      }
    }

    // NOTE: the backup also generated an onboarding PDF via /api/onboarding-pdf and saved
    // it as a "documents" row. That endpoint does not exist in this project yet, so this
    // step is intentionally omitted rather than inserting a document pointing at a 404.

    // Log activity
    await adminSupabase.from("activity_log").insert({
      user_id: user.id,
      action: "client_created",
      entity_type: "profile",
      entity_id: newUserId,
      metadata: { client_name: fullName, email },
    });

    // Telegram alert
    sendTelegramAlert({ type: "new_client", name: fullName, company: company || undefined, email }).catch(() => {});

    return NextResponse.json({
      success: true,
      userId: newUserId,
      emailSent,
      // Only withheld when the welcome email actually went out -- if the
      // admin didn't request one, or it failed/was skipped, they still
      // need a way to hand the client their login.
      tempPassword: emailSent ? undefined : tempPassword,
    });
  } catch (err) {
    console.error("Client creation error:", err);
    return NextResponse.json({ error: "Failed to create client" }, { status: 500 });
  }
}
