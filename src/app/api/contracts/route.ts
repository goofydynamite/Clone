import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";
import { sendTelegramAlert } from "@/lib/telegram";
import { sendContractEmail } from "@/lib/email";

// CREATE contract
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await request.json();
    const { client_id, project_id, title, content, contract_data, expires_at } = body;

    if (!client_id || !title) {
      return NextResponse.json({ error: "Client and title are required" }, { status: 400 });
    }

    const { data: contract, error } = await supabase
      .from("contracts")
      .insert({
        client_id,
        project_id: project_id || null,
        title,
        content: content || "",
        contract_data: contract_data || {},
        expires_at: expires_at || null,
        status: "draft",
        owner_id: user.id,
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await supabase.from("activity_log").insert({
      user_id: user.id, action: "contract_created", entity_type: "contract", entity_id: contract.id,
      metadata: { title, client_id },
    });

    return NextResponse.json({ contract });
  } catch (err) {
    console.error("Contract create error:", err);
    return NextResponse.json({ error: "Failed to create contract" }, { status: 500 });
  }
}

// UPDATE contract (admin edits, or client signs via action: sign)
export async function PUT(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const admin = createAdminClient();
    const body = await request.json();
    const { id, action, signature_data, signer_name, ...updates } = body;

    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

    // Client signing
    if (action === "sign") {
      const { data: contract } = await admin.from("contracts").select("client_id, status, expires_at").eq("id", id).single();
      if (!contract || contract.client_id !== user.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      if (contract.status === "signed") return NextResponse.json({ error: "Already signed" }, { status: 400 });
      if (contract.expires_at && new Date(contract.expires_at) < new Date()) {
        return NextResponse.json({ error: "Contract has expired" }, { status: 400 });
      }

      const ip = request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown";
      const { data, error } = await admin.from("contracts").update({
        status: "signed", signed_at: new Date().toISOString(),
        signature_data: signature_data || null, signer_name: signer_name || null, signer_ip: ip,
        updated_at: new Date().toISOString(),
      }).eq("id", id).select().single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      await admin.from("activity_log").insert({ user_id: user.id, action: "contract_signed", entity_type: "contract", entity_id: id });

      const { data: contractData } = await admin.from("contracts").select("title, profiles:client_id(full_name)").eq("id", id).single();
      const profileData = contractData?.profiles;
      const clientFullName = Array.isArray(profileData) ? profileData[0]?.full_name : (profileData as unknown as { full_name: string } | null)?.full_name;
      sendTelegramAlert({
        type: "contract_signed",
        title: contractData?.title || "Contract",
        client: clientFullName || signer_name || "Client",
      }).catch(() => {});

      return NextResponse.json({ contract: data });
    }

    // Admin updates
    const { data: userProfile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    if (userProfile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (updates.client_id !== undefined) updateData.client_id = updates.client_id;
    if (updates.project_id !== undefined) updateData.project_id = updates.project_id || null;
    if (updates.title !== undefined) updateData.title = updates.title;
    if (updates.content !== undefined) updateData.content = updates.content;
    if (updates.contract_data !== undefined) updateData.contract_data = updates.contract_data;
    if (updates.status !== undefined) {
      updateData.status = updates.status;
      if (updates.status === "draft") {
        updateData.signed_at = null;
        updateData.signature_data = null;
        updateData.signer_name = null;
        updateData.viewed_at = null;
        if (updates.content !== undefined && updates.contract_data === undefined) {
          updateData.contract_data = {};
        }
      }
    }
    if (updates.expires_at !== undefined) updateData.expires_at = updates.expires_at || null;

    const { data: contract, error } = await admin.from("contracts").update(updateData).eq("id", id).select().single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ contract });
  } catch (err) {
    console.error("Contract update error:", err);
    return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  }
}

// SEND contract to client
export async function PATCH(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const admin = createAdminClient();
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { id } = await request.json();
    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

    const { data: contract } = await admin.from("contracts").select("*, profiles:client_id(full_name)").eq("id", id).single();
    if (!contract) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const { data: { user: clientUser } } = await admin.auth.admin.getUserById(contract.client_id);
    if (!clientUser?.email) return NextResponse.json({ error: "Client has no email" }, { status: 400 });

    await admin.from("contracts").update({ status: "sent", sent_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", id);

    const clientProfileData = contract.profiles;
    const clientName = (Array.isArray(clientProfileData) ? clientProfileData[0]?.full_name : clientProfileData?.full_name) || "Client";
    const contractUrl = `${process.env.NEXT_PUBLIC_SITE_URL || "https://elifstudio.in"}/portal/contracts/${id}`;
    sendContractEmail(clientUser.email, clientName, contract.title, contractUrl).catch((err) =>
      console.error("Contract-sent email failed:", err)
    );

    await admin.from("activity_log").insert({
      user_id: user.id, action: "contract_sent", entity_type: "contract", entity_id: id,
      metadata: { title: contract.title, sent_to: clientUser.email },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Contract send error:", err);
    return NextResponse.json({ error: "Failed to send" }, { status: 500 });
  }
}
