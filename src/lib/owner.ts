import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Get the current authenticated admin user's ID (used as owner_id for multi-tenant filtering).
 * Returns null if not authenticated or not an admin.
 */
export async function getAdminOwnerId(): Promise<{ ownerId: string; userId: string } | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const admin = createAdminClient();
  const { data: profile } = await admin.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") return null;

  return { ownerId: user.id, userId: user.id };
}

/**
 * Get the owner_id for a client user (which admin owns this client).
 * Used in client portal routes to determine which admin's data to show.
 */
export async function getClientOwnerId(clientId: string): Promise<string | null> {
  const admin = createAdminClient();
  const { data } = await admin.from("profiles").select("owner_id").eq("id", clientId).single();
  return data?.owner_id || null;
}

/**
 * Get owner_id for use in server components. Returns the user ID or throws.
 * Use in admin server pages to scope queries.
 */
export async function requireAdminOwnerId(): Promise<string> {
  const result = await getAdminOwnerId();
  if (!result) throw new Error("Unauthorized");
  return result.ownerId;
}
