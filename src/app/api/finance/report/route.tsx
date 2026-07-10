import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import React from "react";
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";

export const runtime = "nodejs";

const styles = StyleSheet.create({
  page: { padding: 48, fontFamily: "Helvetica", fontSize: 10, color: "#1a1a1a" },
  brand: { fontSize: 8, letterSpacing: 3, textTransform: "uppercase", color: "#888" },
  title: { fontSize: 22, fontFamily: "Helvetica-Bold", marginBottom: 4, marginTop: 16 },
  subtitle: { fontSize: 10, color: "#666", marginBottom: 24 },
  section: { marginBottom: 20 },
  sectionTitle: { fontSize: 8, letterSpacing: 2, textTransform: "uppercase", color: "#888", marginBottom: 10 },
  statRow: { flexDirection: "row", gap: 16, marginBottom: 16 },
  statBox: { flex: 1, padding: 12, backgroundColor: "#f8f8f8", borderRadius: 4 },
  statLabel: { fontSize: 8, letterSpacing: 1, textTransform: "uppercase", color: "#888", marginBottom: 4 },
  statValue: { fontSize: 16, fontFamily: "Helvetica-Bold" },
  statSub: { fontSize: 8, color: "#888", marginTop: 2 },
  tableHeader: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#e0e0e0", paddingBottom: 6, marginBottom: 4, fontSize: 8, letterSpacing: 1, textTransform: "uppercase", color: "#888" },
  tableRow: { flexDirection: "row", paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: "#f0f0f0" },
  col1: { flex: 3 },
  col2: { flex: 2 },
  col3: { flex: 1, textAlign: "right" },
  col4: { flex: 1, textAlign: "right" },
  footer: { position: "absolute", bottom: 32, left: 48, right: 48, textAlign: "center", fontSize: 8, color: "#aaa" },
});

function formatINR(n: number) {
  return `₹${n.toLocaleString("en-IN")}`;
}

function FinanceReport({
  totalRevenue, totalExpenses, netProfit, outstanding, margin,
  paidInvoices, pendingInvoices, overdueInvoices,
  topClients, monthlyData, period,
}: {
  totalRevenue: number; totalExpenses: number; netProfit: number; outstanding: number; margin: number;
  paidInvoices: number; pendingInvoices: number; overdueInvoices: number;
  topClients: { name: string; revenue: number; invoices: number }[];
  monthlyData: { month: string; revenue: number; expenses: number }[];
  period: string;
}) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.brand}>Elif Studio</Text>
        <Text style={styles.title}>Financial Report</Text>
        <Text style={styles.subtitle}>{period} · Generated {new Date().toLocaleDateString("en-IN", { month: "long", day: "numeric", year: "numeric" })}</Text>

        {/* Summary stats */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Summary</Text>
          <View style={styles.statRow}>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Total Revenue</Text>
              <Text style={styles.statValue}>{formatINR(totalRevenue)}</Text>
              <Text style={styles.statSub}>{paidInvoices} paid invoices</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Total Expenses</Text>
              <Text style={styles.statValue}>{formatINR(totalExpenses)}</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Net Profit</Text>
              <Text style={styles.statValue}>{formatINR(netProfit)}</Text>
              <Text style={styles.statSub}>{margin}% margin</Text>
            </View>
          </View>
          <View style={styles.statRow}>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Outstanding</Text>
              <Text style={styles.statValue}>{formatINR(outstanding)}</Text>
              <Text style={styles.statSub}>{pendingInvoices} pending, {overdueInvoices} overdue</Text>
            </View>
          </View>
        </View>

        {/* Monthly breakdown */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Monthly Breakdown</Text>
          <View style={styles.tableHeader}>
            <Text style={styles.col1}>Month</Text>
            <Text style={styles.col3}>Revenue</Text>
            <Text style={styles.col3}>Expenses</Text>
            <Text style={styles.col4}>Net</Text>
          </View>
          {monthlyData.filter((m) => m.revenue > 0 || m.expenses > 0).map((m, i) => (
            <View key={i} style={styles.tableRow}>
              <Text style={styles.col1}>{m.month}</Text>
              <Text style={styles.col3}>{formatINR(m.revenue)}</Text>
              <Text style={styles.col3}>{formatINR(m.expenses)}</Text>
              <Text style={styles.col4}>{formatINR(m.revenue - m.expenses)}</Text>
            </View>
          ))}
        </View>

        {/* Top clients */}
        {topClients.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Top Clients by Revenue</Text>
            <View style={styles.tableHeader}>
              <Text style={styles.col1}>Client</Text>
              <Text style={styles.col3}>Revenue</Text>
              <Text style={styles.col4}>Invoices</Text>
            </View>
            {topClients.map((c, i) => (
              <View key={i} style={styles.tableRow}>
                <Text style={styles.col1}>{c.name}</Text>
                <Text style={styles.col3}>{formatINR(c.revenue)}</Text>
                <Text style={styles.col4}>{c.invoices}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <Text style={styles.footer}>Elif Studio · elifstudio.in · Confidential</Text>
      </Page>
    </Document>
  );
}

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const [invoicesRes, paymentsRes, expensesRes, clientsRes] = await Promise.all([
      supabase.from("invoices").select("*").order("created_at", { ascending: false }),
      supabase.from("payments").select("*, profiles:client_id(full_name)").eq("status", "success"),
      supabase.from("expenses").select("*"),
      supabase.from("profiles").select("id, full_name").eq("role", "client"),
    ]);

    const invoices = invoicesRes.data || [];
    const payments = paymentsRes.data || [];
    const expenses = expensesRes.data || [];
    const clients = clientsRes.data || [];

    const totalRevenue = payments.reduce((sum, p) => sum + Number(p.amount), 0);
    const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
    const netProfit = totalRevenue - totalExpenses;
    const outstanding = invoices.filter((i) => i.status === "sent" || i.status === "overdue").reduce((sum, i) => sum + Number(i.total), 0);
    const margin = totalRevenue > 0 ? Math.round((netProfit / totalRevenue) * 100) : 0;

    // Monthly data
    const now = new Date();
    const monthlyData: { month: string; revenue: number; expenses: number }[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
      monthlyData.push({
        month: label,
        revenue: payments.filter((p) => p.created_at.startsWith(key)).reduce((sum, p) => sum + Number(p.amount), 0),
        expenses: expenses.filter((e) => e.date?.startsWith(key)).reduce((sum, e) => sum + Number(e.amount), 0),
      });
    }

    // Top clients
    const clientRevenue: Record<string, { revenue: number; invoices: number }> = {};
    invoices.filter((i) => i.status === "paid").forEach((inv) => {
      if (!inv.client_id) return;
      if (!clientRevenue[inv.client_id]) clientRevenue[inv.client_id] = { revenue: 0, invoices: 0 };
      clientRevenue[inv.client_id].revenue += Number(inv.total);
      clientRevenue[inv.client_id].invoices += 1;
    });

    const topClients = Object.entries(clientRevenue)
      .map(([id, data]) => ({
        name: clients.find((c) => c.id === id)?.full_name || "Unknown",
        ...data,
      }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);

    const reportElement = (
      <FinanceReport
        totalRevenue={totalRevenue}
        totalExpenses={totalExpenses}
        netProfit={netProfit}
        outstanding={outstanding}
        margin={margin}
        paidInvoices={invoices.filter((i) => i.status === "paid").length}
        pendingInvoices={invoices.filter((i) => i.status === "sent").length}
        overdueInvoices={invoices.filter((i) => i.status === "overdue").length}
        topClients={topClients}
        monthlyData={monthlyData}
        period="Last 12 Months"
      />
    );

    const buffer = await renderToBuffer(reportElement);

    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="elif-finance-report-${new Date().toISOString().split("T")[0]}.pdf"`,
      },
    });
  } catch (err) {
    console.error("Finance report error:", err);
    return NextResponse.json({ error: "Failed to generate report" }, { status: 500 });
  }
}
