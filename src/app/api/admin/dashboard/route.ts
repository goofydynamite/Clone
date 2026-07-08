import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { data: profile } = await supabase.from("profiles").select("role, full_name").eq("id", user.id).single();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const admin = createAdminClient();
    const ownerId = user.id;
    const now = new Date();
    const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();

    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString();
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59).toISOString();
    const trendStart = new Date(now.getFullYear(), now.getMonth() - 8, 1).toISOString();

    const [
      clientsRes, projectsRes, submissionsRes, unreadRes,
      pendingInvoicesRes, allPaidRes, thisMonthPaidRes, lastMonthPaidRes,
      overdueRes, overdueAmountRes,
      activityRes, allProjectsRes,
      expiringContractsRes, clientActivityRes,
      ticketsOpenRes, messagesUnreadRes,
      recentPaymentsRes,
      revenueTrendRes, invoiceTrendRes,
    ] = await Promise.all([
      admin.from("profiles").select("id, full_name, company, is_active, created_at").eq("role", "client").eq("owner_id", ownerId),
      admin.from("projects").select("id").eq("owner_id", ownerId),
      admin.from("contact_submissions").select("id").eq("owner_id", ownerId),
      admin.from("contact_submissions").select("id").eq("read", false).eq("owner_id", ownerId),
      admin.from("invoices").select("id, total").eq("status", "sent").eq("owner_id", ownerId),
      admin.from("invoices").select("total").eq("status", "paid").eq("owner_id", ownerId),
      admin.from("invoices").select("total").eq("status", "paid").gte("paid_at", monthStart).eq("owner_id", ownerId),
      admin.from("invoices").select("total").eq("status", "paid").gte("paid_at", lastMonthStart).lte("paid_at", lastMonthEnd).eq("owner_id", ownerId),
      admin.from("invoices").select("id").eq("status", "overdue").eq("owner_id", ownerId),
      admin.from("invoices").select("total").eq("status", "overdue").eq("owner_id", ownerId),
      admin.from("activity_log").select("id, action, entity_type, entity_id, metadata, created_at, profiles:user_id(full_name)").eq("owner_id", ownerId).order("created_at", { ascending: false }).limit(20),
      admin.from("projects").select("id, title, status, created_at, updated_at, client_id, profiles:client_id(full_name)").eq("owner_id", ownerId).order("updated_at", { ascending: false }),
      admin.from("contracts")
        .select("id, title, expires_at, profiles:client_id(full_name)")
        .eq("owner_id", ownerId)
        .neq("status", "signed")
        .gte("expires_at", now.toISOString())
        .lte("expires_at", sevenDaysFromNow)
        .order("expires_at", { ascending: true }),
      admin.from("activity_log")
        .select("id, action, created_at, metadata, profiles:user_id(full_name)")
        .eq("owner_id", ownerId)
        .in("action", ["client_logged_in", "invoice_viewed", "contract_viewed", "contract_signed", "feedback_submitted", "ticket_created", "brief_submitted", "message_sent", "payment_completed"])
        .order("created_at", { ascending: false })
        .limit(20),
      admin.from("tickets").select("id, subject, priority, created_at, profiles:client_id(full_name)").eq("owner_id", ownerId).in("status", ["open", "in_progress"]).order("created_at", { ascending: false }),
      admin.from("messages").select("id", { count: "exact", head: true }).eq("read", false),
      admin.from("invoices").select("id, invoice_number, total, paid_at, profiles:client_id(full_name)").eq("status", "paid").eq("owner_id", ownerId).order("paid_at", { ascending: false }).limit(5),
      admin.from("invoices").select("total, paid_at").eq("status", "paid").eq("owner_id", ownerId).gte("paid_at", trendStart),
      admin.from("invoices").select("created_at").eq("owner_id", ownerId).gte("created_at", trendStart),
    ]);

    const totalRevenue = (allPaidRes.data || []).reduce((s, i) => s + Number(i.total), 0);
    const thisMonthRevenue = (thisMonthPaidRes.data || []).reduce((s, i) => s + Number(i.total), 0);
    const lastMonthRevenue = (lastMonthPaidRes.data || []).reduce((s, i) => s + Number(i.total), 0);
    const pendingAmount = (pendingInvoicesRes.data || []).reduce((s, i) => s + Number(i.total), 0);
    const overdueAmount = (overdueAmountRes.data || []).reduce((s, i) => s + Number(i.total), 0);

    const allProjects = (allProjectsRes.data || []).map((p) => ({
      ...p,
      profiles: Array.isArray(p.profiles) ? p.profiles[0] : p.profiles,
    }));

    const clients = (clientsRes.data || []).map((c) => {
      const clientProjects = allProjects.filter((p) => p.client_id === c.id);
      const hasActive = clientProjects.some((p) => p.status !== "launched");
      const hasOverdue = (overdueRes.data || []).length > 0;
      return {
        id: c.id,
        name: c.full_name || "Unnamed",
        company: c.company,
        active: c.is_active,
        projectCount: clientProjects.length,
        hasActive,
        health: hasOverdue ? "red" : hasActive ? "green" : clientProjects.length > 0 ? "blue" : "gray",
      };
    });

    // Build a 9-month trend: revenue collected and invoices issued, bucketed by month.
    const monthKeys: string[] = [];
    const monthLabels: string[] = [];
    for (let i = 8; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      monthKeys.push(`${d.getFullYear()}-${d.getMonth()}`);
      monthLabels.push(d.toLocaleDateString("en-IN", { month: "short" }));
    }
    const revenueByMonth = new Map(monthKeys.map((k) => [k, 0]));
    for (const inv of revenueTrendRes.data || []) {
      if (!inv.paid_at) continue;
      const d = new Date(inv.paid_at);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      if (revenueByMonth.has(key)) revenueByMonth.set(key, (revenueByMonth.get(key) || 0) + Number(inv.total));
    }
    const invoicesByMonth = new Map(monthKeys.map((k) => [k, 0]));
    for (const inv of invoiceTrendRes.data || []) {
      const d = new Date(inv.created_at);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      if (invoicesByMonth.has(key)) invoicesByMonth.set(key, (invoicesByMonth.get(key) || 0) + 1);
    }
    const revenueTrend = monthKeys.map((k, i) => ({ label: monthLabels[i], value: revenueByMonth.get(k) || 0 }));
    const invoiceTrend = monthKeys.map((k, i) => ({ label: monthLabels[i], value: invoicesByMonth.get(k) || 0 }));

    const resp = NextResponse.json({
      adminName: profile?.full_name || null,
      revenueTrend,
      invoiceTrend,
      totalRevenue,
      thisMonthRevenue,
      lastMonthRevenue,
      pendingAmount,
      overdueAmount,
      pendingCount: pendingInvoicesRes.data?.length ?? 0,
      overdueCount: overdueRes.data?.length ?? 0,
      clientCount: clientsRes.data?.length ?? 0,
      projectCount: projectsRes.data?.length ?? 0,
      submissionCount: submissionsRes.data?.length ?? 0,
      unreadSubmissions: unreadRes.data?.length ?? 0,
      openTickets: (ticketsOpenRes.data || []).length,
      unreadMessages: messagesUnreadRes.count ?? 0,
      pipeline: allProjects,
      activity: (activityRes.data || []).map((a) => ({
        ...a,
        profiles: Array.isArray(a.profiles) ? a.profiles[0] : a.profiles,
      })),
      clientActivity: (clientActivityRes.data || []).map((a) => ({
        ...a,
        profiles: Array.isArray(a.profiles) ? a.profiles[0] : a.profiles,
      })),
      expiringContracts: (expiringContractsRes.data || []).map((c) => {
        const profile = Array.isArray(c.profiles) ? c.profiles[0] : c.profiles;
        return { id: c.id, title: c.title, expires_at: c.expires_at, client_name: (profile as { full_name: string } | null)?.full_name || "Unknown" };
      }),
      openTicketsList: (ticketsOpenRes.data || []).map((t) => ({
        ...t,
        profiles: Array.isArray(t.profiles) ? t.profiles[0] : t.profiles,
      })),
      clients,
      recentPayments: (recentPaymentsRes.data || []).map((p) => ({
        ...p,
        profiles: Array.isArray(p.profiles) ? p.profiles[0] : p.profiles,
      })),
    });

    resp.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    resp.headers.set("Pragma", "no-cache");
    return resp;
  } catch (err) {
    console.error("Dashboard API error:", err);
    return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  }
}
