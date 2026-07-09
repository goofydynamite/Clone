import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminOwnerId } from "@/lib/owner";
import { decrypt } from "@/lib/credential-crypto";
import PageHeading from "@/components/admin-dashboard/PageHeading";
import CredentialManager from "./CredentialManager";

export const dynamic = "force-dynamic";

export default async function AdminCredentialsPage() {
  const ownerId = await requireAdminOwnerId();
  const adminSupabase = createAdminClient();

  const [credsRes, clientsRes, projectsRes] = await Promise.all([
    adminSupabase
      .from("credentials")
      .select("*, profiles:client_id(full_name), projects:project_id(title)")
      .eq("owner_id", ownerId)
      .order("updated_at", { ascending: false }),
    adminSupabase
      .from("profiles")
      .select("id, full_name")
      .eq("role", "client")
      .eq("owner_id", ownerId)
      .order("full_name"),
    adminSupabase.from("projects").select("id, title, client_id").eq("owner_id", ownerId).order("title"),
  ]);

  // Decrypt passwords server-side
  const decryptedCreds = (credsRes.data || []).map((cred) => ({
    ...cred,
    password_encrypted: cred.password_encrypted ? decrypt(cred.password_encrypted) : null,
  }));

  return (
    <>
      <PageHeading
        title="Credentials Vault"
        subtitle={`${decryptedCreds.length} entries`}
      />
      <CredentialManager
        credentials={decryptedCreds}
        clients={clientsRes.data || []}
        projects={projectsRes.data || []}
      />
    </>
  );
}
