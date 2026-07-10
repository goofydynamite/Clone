import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  Image,
  StyleSheet,
} from "@react-pdf/renderer";
import path from "path";
import fs from "fs";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

type LineItem = {
  description: string;
  quantity: number;
  rate: number;
  amount: number;
};

const A = "#7c3aed";

function getLogoDataUri(): string {
  try {
    return `data:image/png;base64,${fs
      .readFileSync(path.join(process.cwd(), "public", "logo-pdf.png"))
      .toString("base64")}`;
  } catch {
    return "";
  }
}
const LOGO = getLogoDataUri();

const s = StyleSheet.create({
  page: {
    padding: 48,
    fontFamily: "Helvetica",
    fontSize: 10,
    color: "#1a1a1a",
    position: "relative",
  },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 48,
    right: 48,
    textAlign: "center",
    fontSize: 7,
    color: "#aaa",
  },
  watermark: {
    position: "absolute",
    bottom: 40,
    right: 48,
    width: 50,
    opacity: 0.06,
  },
  logo: { width: 100, marginBottom: 0 },
  // Header
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 32,
  },
  invoiceTitle: {
    fontSize: 28,
    fontFamily: "Helvetica-Bold",
    letterSpacing: -0.5,
  },
  invoiceNumber: {
    fontSize: 10,
    color: "#666",
    marginTop: 4,
  },
  // Status
  statusBadge: {
    fontSize: 8,
    letterSpacing: 1.5,
    textTransform: "uppercase",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
    alignSelf: "flex-start",
    marginTop: 8,
    fontFamily: "Helvetica-Bold",
  },
  // Accent line
  accentLine: {
    width: 40,
    height: 2,
    backgroundColor: A,
    marginBottom: 24,
  },
  // Dates row
  datesRow: {
    flexDirection: "row",
    gap: 32,
    marginBottom: 24,
  },
  dateBlock: {},
  dateLabel: {
    fontSize: 7,
    letterSpacing: 2,
    textTransform: "uppercase",
    color: A,
    marginBottom: 4,
  },
  dateValue: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
  },
  // Parties
  partiesRow: {
    flexDirection: "row",
    gap: 14,
    marginBottom: 28,
  },
  partyCard: {
    flex: 1,
    padding: 14,
    borderWidth: 1,
    borderColor: "#eee",
    borderRadius: 6,
  },
  partyLabel: {
    fontSize: 7,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: "#999",
    marginBottom: 6,
  },
  partyName: {
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
    marginBottom: 2,
  },
  partyDetail: {
    fontSize: 9,
    color: "#666",
    marginTop: 2,
  },
  // Table
  sectionLabel: {
    fontSize: 7,
    letterSpacing: 2,
    textTransform: "uppercase",
    color: A,
    marginBottom: 10,
  },
  tableHeader: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#ddd",
    paddingBottom: 8,
    marginBottom: 0,
  },
  tableHeaderText: {
    fontSize: 7,
    letterSpacing: 1.5,
    textTransform: "uppercase",
    color: "#999",
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
    alignItems: "center",
  },
  colDesc: { flex: 5 },
  colQty: { flex: 1, textAlign: "right" },
  colRate: { flex: 2, textAlign: "right" },
  colAmount: { flex: 2, textAlign: "right" },
  cellText: { fontSize: 10, color: "#333" },
  cellBold: { fontSize: 10, fontFamily: "Helvetica-Bold", color: "#1a1a1a" },
  cellMono: { fontSize: 10, fontFamily: "Helvetica", color: "#333" },
  // Totals
  totalsBlock: {
    marginTop: 16,
    alignItems: "flex-end",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: 220,
    paddingVertical: 5,
  },
  totalLabel: {
    color: "#666",
    fontSize: 10,
  },
  totalValue: {
    fontSize: 10,
    textAlign: "right",
  },
  grandTotalCard: {
    width: 220,
    padding: 14,
    borderWidth: 2,
    borderColor: `${A}40`,
    borderRadius: 8,
    marginTop: 8,
    textAlign: "center",
  },
  grandTotalLabel: {
    fontSize: 7,
    letterSpacing: 2,
    textTransform: "uppercase",
    color: A,
    marginBottom: 4,
  },
  grandTotalValue: {
    fontSize: 22,
    fontFamily: "Helvetica-Bold",
  },
  // Notes
  notesCard: {
    marginTop: 28,
    padding: 16,
    borderWidth: 1,
    borderColor: "#eee",
    borderRadius: 6,
  },
  notesLabel: {
    fontSize: 7,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: "#999",
    marginBottom: 6,
  },
  notesText: {
    fontSize: 9,
    color: "#666",
    lineHeight: 1.7,
  },
  // Payment
  paidBanner: {
    marginTop: 24,
    padding: 14,
    borderWidth: 1,
    borderColor: "#22c55e40",
    borderRadius: 8,
    backgroundColor: "#22c55e08",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
});

function formatINR(n: number) {
  return `₹${n.toLocaleString("en-IN")}`;
}

const statusColors: Record<string, { bg: string; text: string }> = {
  draft: { bg: "#f0f0f0", text: "#666" },
  sent: { bg: "#4d67ff15", text: "#4d67ff" },
  paid: { bg: "#22c55e15", text: "#22c55e" },
  overdue: { bg: "#ef444415", text: "#ef4444" },
  partial: { bg: "#f59e0b15", text: "#f59e0b" },
  cancelled: { bg: "#f0f0f0", text: "#999" },
};

// eslint-disable-next-line jsx-a11y/alt-text
function Wm() {
  return LOGO ? <Image src={LOGO} style={s.watermark} /> : null;
}
function Ft() {
  return (
    <Text style={s.footer}>
      Elif Studio | elifstudio.in | info@elifstudio.in
    </Text>
  );
}

function InvoicePDF({
  invoice,
  lineItems,
  clientName,
  clientEmail,
  clientCompany,
  payments,
}: {
  invoice: Record<string, unknown>;
  lineItems: LineItem[];
  clientName: string;
  clientEmail: string;
  clientCompany: string;
  payments: Array<{ amount: number; method: string; razorpay_payment_id?: string; created_at: string }>;
}) {
  const status = invoice.status as string;
  const sc = statusColors[status] || statusColors.draft;
  const fmtDate = (d: string) =>
    new Date(d).toLocaleDateString("en-IN", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });

  return (
    <Document>
      <Page size="A4" style={s.page}>
        {/* Header: Logo + Invoice title */}
        <View style={s.headerRow}>
          <View>
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            {LOGO && <Image src={LOGO} style={s.logo} />}
            <Text
              style={{
                fontSize: 8,
                letterSpacing: 3,
                textTransform: "uppercase",
                color: A,
                marginTop: 8,
              }}
            >
              Elif Studio
            </Text>
            <Text style={{ fontSize: 9, color: "#999", marginTop: 2 }}>
              info@elifstudio.in
            </Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={s.invoiceTitle}>Invoice</Text>
            <Text style={s.invoiceNumber}>
              {invoice.invoice_number as string}
            </Text>
            <View
              style={{
                ...s.statusBadge,
                backgroundColor: sc.bg,
                color: sc.text,
              }}
            >
              <Text
                style={{
                  fontSize: 8,
                  letterSpacing: 1.5,
                  textTransform: "uppercase",
                  color: sc.text,
                  fontFamily: "Helvetica-Bold",
                }}
              >
                {status.toUpperCase()}
              </Text>
            </View>
          </View>
        </View>

        {/* Accent line */}
        <View style={s.accentLine} />

        {/* Dates */}
        <View style={s.datesRow}>
          <View style={s.dateBlock}>
            <Text style={s.dateLabel}>Issued</Text>
            <Text style={s.dateValue}>
              {fmtDate(invoice.created_at as string)}
            </Text>
          </View>
          {invoice.due_date ? (
            <View style={s.dateBlock}>
              <Text style={s.dateLabel}>Due</Text>
              <Text style={s.dateValue}>
                {fmtDate(invoice.due_date as string)}
              </Text>
            </View>
          ) : null}
          {invoice.paid_at ? (
            <View style={s.dateBlock}>
              <Text style={s.dateLabel}>Paid</Text>
              <Text style={{ ...s.dateValue, color: "#22c55e" }}>
                {fmtDate(invoice.paid_at as string)}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Parties */}
        <View style={s.partiesRow}>
          <View style={s.partyCard}>
            <Text style={s.partyLabel}>From</Text>
            <Text style={s.partyName}>Elif Studio</Text>
            <Text style={s.partyDetail}>info@elifstudio.in</Text>
          </View>
          <View style={s.partyCard}>
            <Text style={s.partyLabel}>Bill To</Text>
            <Text style={s.partyName}>{clientName}</Text>
            <Text style={s.partyDetail}>{clientEmail}</Text>
            {clientCompany ? (
              <Text style={s.partyDetail}>{clientCompany}</Text>
            ) : null}
          </View>
        </View>

        {/* Line items */}
        <Text style={s.sectionLabel}>Line Items</Text>
        <View style={s.tableHeader}>
          <Text style={{ ...s.tableHeaderText, ...s.colDesc }}>
            Description
          </Text>
          <Text style={{ ...s.tableHeaderText, ...s.colQty }}>Qty</Text>
          <Text style={{ ...s.tableHeaderText, ...s.colRate }}>Rate</Text>
          <Text style={{ ...s.tableHeaderText, ...s.colAmount }}>Amount</Text>
        </View>
        {lineItems.map((item, i) => (
          <View key={i} style={s.tableRow}>
            <Text style={{ ...s.cellText, ...s.colDesc }}>
              {item.description}
            </Text>
            <Text style={{ ...s.cellMono, ...s.colQty }}>{item.quantity}</Text>
            <Text style={{ ...s.cellMono, ...s.colRate }}>
              {formatINR(item.rate)}
            </Text>
            <Text style={{ ...s.cellBold, ...s.colAmount }}>
              {formatINR(item.amount)}
            </Text>
          </View>
        ))}

        {/* Totals */}
        <View style={s.totalsBlock}>
          <View style={s.totalRow}>
            <Text style={s.totalLabel}>Subtotal</Text>
            <Text style={s.totalValue}>
              {formatINR(Number(invoice.subtotal))}
            </Text>
          </View>
          {Number(invoice.tax_amount) > 0 && (
            <View style={s.totalRow}>
              <Text style={s.totalLabel}>
                Tax ({invoice.tax_percent as number}% GST)
              </Text>
              <Text style={s.totalValue}>
                {formatINR(Number(invoice.tax_amount))}
              </Text>
            </View>
          )}
          {Number(invoice.discount) > 0 && (
            <View style={s.totalRow}>
              <Text style={s.totalLabel}>Discount</Text>
              <Text style={{ ...s.totalValue, color: "#22c55e" }}>
                -{formatINR(Number(invoice.discount))}
              </Text>
            </View>
          )}
          <View style={s.grandTotalCard}>
            <Text style={s.grandTotalLabel}>Total Amount</Text>
            <Text style={s.grandTotalValue}>
              {(invoice.currency as string) || "INR"}{" "}
              {Number(invoice.total).toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        {/* Notes */}
        {invoice.notes ? (
          <View style={s.notesCard}>
            <Text style={s.notesLabel}>Notes</Text>
            <Text style={s.notesText}>{invoice.notes as string}</Text>
          </View>
        ) : null}

        {/* Paid banner */}
        {status === "paid" && payments.length > 0 ? (
          <View style={s.paidBanner}>
            <Text style={{ fontSize: 16 }}>✓</Text>
            <View>
              <Text
                style={{
                  fontSize: 10,
                  fontFamily: "Helvetica-Bold",
                  color: "#22c55e",
                }}
              >
                Payment Received
              </Text>
              <Text style={{ fontSize: 8, color: "#666", marginTop: 2 }}>
                {formatINR(payments[0].amount)} via {payments[0].method}
                {payments[0].razorpay_payment_id
                  ? ` · ${payments[0].razorpay_payment_id}`
                  : ""}
                {" · "}
                {new Date(payments[0].created_at).toLocaleDateString("en-IN", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </Text>
            </View>
          </View>
        ) : null}

        <Wm />
        <Ft />
      </Page>
    </Document>
  );
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const adminSupabase = createAdminClient();

    const { data: invoice } = await adminSupabase
      .from("invoices")
      .select("*, profiles:client_id(full_name, company)")
      .eq("id", id)
      .single();

    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    // Check access: admin can see all, client can only see their own
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "admin" && invoice.client_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Get client email from auth.users
    const {
      data: { user: clientUser },
    } = await adminSupabase.auth.admin.getUserById(invoice.client_id);

    // Get payment records
    const { data: payments } = await adminSupabase
      .from("payments")
      .select("amount, method, razorpay_payment_id, created_at")
      .eq("invoice_id", id)
      .eq("status", "success")
      .order("created_at", { ascending: false });

    const lineItems: LineItem[] = Array.isArray(invoice.line_items)
      ? invoice.line_items
      : [];

    const buffer = await renderToBuffer(
      <InvoicePDF
        invoice={invoice}
        lineItems={lineItems}
        clientName={invoice.profiles?.full_name || "Client"}
        clientEmail={clientUser?.email || ""}
        clientCompany={invoice.profiles?.company || ""}
        payments={payments || []}
      />
    );

    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${invoice.invoice_number}.pdf"`,
      },
    });
  } catch (err) {
    console.error("PDF generation error:", err);
    return NextResponse.json({ error: "Failed to generate PDF" }, { status: 500 });
  }
}
