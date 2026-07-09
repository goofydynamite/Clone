import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminOwnerId } from "@/lib/owner";
import { encrypt, decrypt } from "@/lib/credential-crypto";

// CREATE credential
export async function POST(request: Request) {
  try {
    const auth = await getAdminOwnerId();
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { ownerId, userId } = auth;
    const admin = createAdminClient();

    const body = await request.json();
    const { client_id, project_id, service_name, url, username, password, notes } = body;

    if (!client_id || !service_name) {
      return NextResponse.json({ error: "Client and service name are required" }, { status: 400 });
    }

    const { data: cred, error } = await admin
      .from("credentials")
      .insert({
        owner_id: ownerId,
        client_id,
        project_id: project_id || null,
        service_name,
        url: url || null,
        username: username || null,
        password_encrypted: password ? encrypt(password) : null,
        notes: notes || null,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await admin.from("activity_log").insert({
      owner_id: ownerId,
      user_id: userId,
      action: "credential_created",
      entity_type: "credential",
      entity_id: cred.id,
      metadata: { service_name, client_id },
    });

    // Return credential with password for immediate UI display (admin-only route)
    return NextResponse.json({
      credential: { ...cred, password_encrypted: password || null },
    });
  } catch (err) {
    console.error("Credential create error:", err);
    return NextResponse.json({ error: "Failed to create credential" }, { status: 500 });
  }
}

// UPDATE credential
export async function PUT(request: Request) {
  try {
    const auth = await getAdminOwnerId();
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { ownerId } = auth;
    const admin = createAdminClient();

    const body = await request.json();
    const { id, service_name, url, username, password, notes, project_id } = body;

    if (!id) {
      return NextResponse.json({ error: "Credential ID required" }, { status: 400 });
    }

    const updateData: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (service_name !== undefined) updateData.service_name = service_name;
    if (url !== undefined) updateData.url = url || null;
    if (username !== undefined) updateData.username = username || null;
    if (password !== undefined) updateData.password_encrypted = password ? encrypt(password) : null;
    if (notes !== undefined) updateData.notes = notes || null;
    if (project_id !== undefined) updateData.project_id = project_id || null;

    const { data: cred, error } = await admin
      .from("credentials")
      .update(updateData)
      .eq("id", id)
      .eq("owner_id", ownerId)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      credential: {
        ...cred,
        password_encrypted: cred.password_encrypted ? decrypt(cred.password_encrypted) : null,
      },
    });
  } catch (err) {
    console.error("Credential update error:", err);
    return NextResponse.json({ error: "Failed to update credential" }, { status: 500 });
  }
}

// DELETE credential
export async function DELETE(request: Request) {
  try {
    const auth = await getAdminOwnerId();
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { ownerId } = auth;
    const admin = createAdminClient();

    const { id } = await request.json();
    if (!id) {
      return NextResponse.json({ error: "Credential ID required" }, { status: 400 });
    }

    const { error } = await admin.from("credentials").delete().eq("id", id).eq("owner_id", ownerId);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Credential delete error:", err);
    return NextResponse.json({ error: "Failed to delete credential" }, { status: 500 });
  }
}
