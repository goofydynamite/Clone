import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const url = new URL(request.url);
    const type = url.searchParams.get("type") || "invoices"; // invoices | payments | expenses

    if (type === "invoices") {
      const { data: invoices } = await supabase
        .from("invoices")
        .select("*, profiles:client_id(full_name)")
        .eq("owner_id", user.id)
        .order("created_at", { ascending: false });

      const rows = (invoices || []).map((inv) => ({
        "Invoice #": inv.invoice_number,
        Client: inv.profiles?.full_name || "",
        Status: inv.status,
        Subtotal: inv.subtotal,
        Tax: inv.tax_amount,
        Discount: inv.discount,
        Total: inv.total,
        Currency: inv.currency,
        "Due Date": inv.due_date || "",
        "Paid At": inv.paid_at || "",
        "Created At": inv.created_at,
      }));

      return csvResponse(rows, "invoices");
    }

    if (type === "payments") {
      const { data: payments } = await supabase
        .from("payments")
        .select("*, invoices:invoice_id(invoice_number), profiles:client_id(full_name)")
        .eq("owner_id", user.id)
        .order("created_at", { ascending: false });

      const rows = (payments || []).map((p) => ({
        "Invoice #": p.invoices?.invoice_number || "",
        Client: p.profiles?.full_name || "",
        Amount: p.amount,
        Currency: p.currency,
        Method: p.method,
        Status: p.status,
        "Transaction ID": p.razorpay_payment_id || p.transaction_id || "",
        Date: p.created_at,
      }));

      return csvResponse(rows, "payments");
    }

    if (type === "expenses") {
      const { data: expenses } = await supabase
        .from("expenses")
        .select("*, projects:project_id(title)")
        .eq("owner_id", user.id)
        .order("date", { ascending: false });

      const rows = (expenses || []).map((e) => ({
        Description: e.description,
        Amount: e.amount,
        Currency: e.currency,
        Category: e.category,
        Project: e.projects?.title || "",
        Date: e.date,
      }));

      return csvResponse(rows, "expenses");
    }

    return NextResponse.json({ error: "Invalid type" }, { status: 400 });
  } catch (err) {
    console.error("Export error:", err);
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}

function csvResponse(rows: Record<string, unknown>[], filename: string) {
  if (rows.length === 0) {
    return new NextResponse("No data", { status: 200, headers: { "Content-Type": "text/plain" } });
  }

  const headers = Object.keys(rows[0]);
  const csvLines = [
    headers.join(","),
    ...rows.map((row) =>
      headers
        .map((h) => {
          const val = String(row[h] ?? "");
          // Escape commas and quotes
          if (val.includes(",") || val.includes('"') || val.includes("\n")) {
            return `"${val.replace(/"/g, '""')}"`;
          }
          return val;
        })
        .join(",")
    ),
  ];

  const csv = csvLines.join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="${filename}-${new Date().toISOString().split("T")[0]}.csv"`,
    },
  });
}
