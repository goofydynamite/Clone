import { createAdminClient } from "@/lib/supabase/admin";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Rocket, Search, Palette, Code, CheckCircle, Trophy } from "lucide-react";
import PageHeading from "@/components/admin-dashboard/PageHeading";
import StatusBadge from "@/components/admin-dashboard/StatusBadge";
import AdminProjectTabs from "./AdminProjectTabs";

const phaseIcons: Record<string, React.ElementType> = {
  kickoff: Rocket, research: Search, design: Palette,
  development: Code, review: CheckCircle, launched: Trophy,
};

const allStatuses = [
  { key: "kickoff", label: "Kick-off" },
  { key: "research", label: "Research" },
  { key: "design", label: "Design" },
  { key: "development", label: "Development" },
  { key: "review", label: "Review" },
  { key: "launched", label: "Launched" },
];

type Props = { params: Promise<{ id: string }> };

export const dynamic = "force-dynamic";

export default async function AdminProjectDetailPage({ params }: Props) {
  const { id } = await params;
  const adminSupabase = createAdminClient();

  const [projectRes, deliverablesRes, changeRequestsRes, messagesRes, briefRes] =
    await Promise.all([
      adminSupabase.from("projects").select("*, profiles:client_id(full_name)").eq("id", id).single(),
      adminSupabase.from("deliverables").select("*").eq("project_id", id).order("created_at", { ascending: false }),
      adminSupabase.from("change_requests").select("*, profiles:client_id(full_name)").eq("project_id", id).order("created_at", { ascending: false }),
      adminSupabase.from("messages").select("*, profiles:sender_id(full_name, role)").eq("project_id", id).order("created_at", { ascending: true }),
      adminSupabase.from("project_briefs").select("*").eq("project_id", id).single(),
    ]);

  if (!projectRes.data) notFound();

  const project = projectRes.data;
  const currentIndex = allStatuses.findIndex((s) => s.key === project.status);

  // Get clients list for editing
  const { data: clients } = await adminSupabase
    .from("profiles")
    .select("id, full_name")
    .eq("role", "client")
    .order("full_name");

  return (
    <>
      <PageHeading
        title={project.title}
        actions={
          <Link href="/admin/projects" className="ui-label text-[var(--muted)] hover:text-[var(--fg)] transition-colors">
            ← Projects
          </Link>
        }
      />

      {/* Status + client info */}
      <div className="flex flex-wrap items-center gap-4 mb-6">
        <StatusBadge status={project.status} />
        {project.profiles && (
          <Link
            href={`/admin/clients/${project.client_id}`}
            className="ui-label text-[var(--accent)] hover:text-[var(--fg)] transition-colors"
          >
            {(project.profiles as { full_name: string }).full_name}
          </Link>
        )}
        <span className="ui-label text-[var(--muted)]">
          Created {new Date(project.created_at).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })}
        </span>
      </div>

      {/* Timeline */}
      <div className="mb-10">
        <div className="flex items-center gap-2">
          {allStatuses.map((status, i) => {
            const isDone = i < currentIndex;
            const isActive = i === currentIndex;
            const Icon = phaseIcons[status.key] || CheckCircle;
            return (
              <div key={status.key} className="flex items-center flex-1">
                <div className="flex flex-col items-center flex-1">
                  <div className={`w-8 h-8 rounded-full mb-2 flex items-center justify-center transition-all duration-300 ${
                    isDone ? "bg-[var(--accent)] text-white"
                      : isActive ? "bg-[var(--accent)] text-white ring-4 ring-[var(--accent)]/20"
                      : "bg-[var(--bg-alt)] border border-[var(--line)] text-[var(--muted)]"
                  }`}>
                    <Icon size={14} />
                  </div>
                  <span className={`text-[9px] font-mono uppercase tracking-wider ${
                    isActive ? "text-[var(--accent)]"
                      : isDone ? "text-[var(--fg)]"
                      : "text-[var(--muted)]"
                  }`}>{status.label}</span>
                </div>
                {i < allStatuses.length - 1 && (
                  <div className={`h-px flex-1 mx-1 ${i < currentIndex ? "bg-[var(--accent)]" : "bg-[var(--line)]"}`} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <AdminProjectTabs
        project={project}
        deliverables={deliverablesRes.data || []}
        changeRequests={changeRequestsRes.data || []}
        messages={messagesRes.data || []}
        brief={briefRes.data}
        clients={clients || []}
      />
    </>
  );
}
