import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

// Upload document
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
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

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const clientId = formData.get("client_id") as string;
    const projectId = formData.get("project_id") as string | null;
    const category = formData.get("category") as string || "general";
    const name = formData.get("name") as string || file?.name || "Untitled";

    if (!file || !clientId) {
      return NextResponse.json({ error: "File and client_id are required" }, { status: 400 });
    }

    // Validate file size (max 50MB)
    const MAX_FILE_SIZE = 50 * 1024 * 1024;
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: "File too large. Maximum size is 50MB." }, { status: 400 });
    }

    // Validate file type
    const ALLOWED_TYPES = [
      "application/pdf",
      "image/png", "image/jpeg", "image/gif", "image/webp", "image/svg+xml",
      "application/zip", "application/x-zip-compressed",
      "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-powerpoint", "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "text/plain", "text/csv",
      "video/mp4", "video/webm",
      "font/woff", "font/woff2", "font/ttf", "font/otf",
    ];
    if (file.type && !ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json({ error: `File type "${file.type}" is not allowed.` }, { status: 400 });
    }

    // Sanitize filename — remove path separators and special chars
    const safeName = file.name
      .replace(/[/\\:*?"<>|]/g, "_")
      .replace(/\.\./g, "_")
      .slice(0, 200);

    // Upload to Supabase Storage
    const filePath = `${clientId}/${Date.now()}-${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from("documents")
      .upload(filePath, file, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      // If bucket doesn't exist, try creating it
      if (uploadError.message.includes("not found") || uploadError.message.includes("Bucket")) {
        // Bucket needs to be created via Supabase dashboard or migration
        // For now, return a helpful error
        return NextResponse.json(
          { error: "Storage bucket 'documents' not found. Create it in Supabase dashboard." },
          { status: 500 }
        );
      }
      return NextResponse.json({ error: uploadError.message }, { status: 500 });
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from("documents")
      .getPublicUrl(filePath);

    // Create document record
    const { data: doc, error: dbError } = await supabase
      .from("documents")
      .insert({
        client_id: clientId,
        project_id: projectId || null,
        name,
        file_url: urlData.publicUrl,
        file_size: file.size,
        category,
        uploaded_by: user.id,
        owner_id: user.id,
      })
      .select()
      .single();

    if (dbError) {
      return NextResponse.json({ error: dbError.message }, { status: 500 });
    }

    // Log activity
    await supabase.from("activity_log").insert({
      user_id: user.id,
      action: "document_uploaded",
      entity_type: "document",
      entity_id: doc.id,
      metadata: { name, category, client_id: clientId },
    });

    return NextResponse.json({ document: doc });
  } catch (err) {
    console.error("Document upload error:", err);
    return NextResponse.json({ error: "Failed to upload document" }, { status: 500 });
  }
}

// DELETE document
export async function DELETE(request: Request) {
  try {
    const supabase = await createClient();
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

    const { id } = await request.json();
    if (!id) {
      return NextResponse.json({ error: "Document ID required" }, { status: 400 });
    }

    // Get document to find storage path
    const { data: doc } = await supabase
      .from("documents")
      .select("file_url")
      .eq("id", id)
      .single();

    // Delete from storage if possible
    if (doc?.file_url) {
      const path = doc.file_url.split("/documents/").pop();
      if (path) {
        await supabase.storage.from("documents").remove([path]);
      }
    }

    // Delete record
    const { error } = await supabase.from("documents").delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Document delete error:", err);
    return NextResponse.json({ error: "Failed to delete document" }, { status: 500 });
  }
}
