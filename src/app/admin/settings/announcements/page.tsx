import { createAdminClient } from "@/lib/supabase/admin";
import PageHeading from "@/components/admin-dashboard/PageHeading";
import AnnouncementManager from "./AnnouncementManager";

export const dynamic = "force-dynamic";

export default async function AnnouncementsPage() {
  const admin = createAdminClient();
  const { data } = await admin
    .from("announcements")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <>
      <PageHeading title="Announcements" subtitle="Manage portal banners shown to clients" />
      <AnnouncementManager announcements={data || []} />
    </>
  );
}
