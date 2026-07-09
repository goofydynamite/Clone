import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";
import { sendTelegramAlert } from "@/lib/telegram";

export async function POST() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const admin = createAdminClient();
    const { data: profile } = await admin.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    await sendTelegramAlert({
      type: "custom",
      title: "Test Alert",
      message: "This is a test notification from Elif Studio. If you see this, Telegram alerts are working correctly!",
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Telegram test error:", err);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
