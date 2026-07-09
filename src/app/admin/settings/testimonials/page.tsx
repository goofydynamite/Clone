import { createAdminClient } from "@/lib/supabase/admin";
import PageHeading from "@/components/admin-dashboard/PageHeading";
import TestimonialManager from "./TestimonialManager";

export const dynamic = "force-dynamic";

export default async function TestimonialsPage() {
  const admin = createAdminClient();
  const { data } = await admin
    .from("testimonials")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <>
      <PageHeading title="Testimonials" subtitle="Manage client testimonials for your website" />
      <TestimonialManager testimonials={data || []} />
    </>
  );
}
