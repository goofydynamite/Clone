import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import React from "react";
import { Document, Page, Text, View, Image, StyleSheet } from "@react-pdf/renderer";
import path from "path";
import fs from "fs";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

const A = "#7c3aed";

function getLogoDataUri(): string {
  try { return `data:image/png;base64,${fs.readFileSync(path.join(process.cwd(), "public", "logo-pdf.png")).toString("base64")}`; }
  catch { return ""; }
}
const LOGO = getLogoDataUri();

const s = StyleSheet.create({
  page: { padding: 48, fontFamily: "Helvetica", fontSize: 10, color: "#1a1a1a", position: "relative" },
  footer: { position: "absolute", bottom: 24, left: 48, right: 48, textAlign: "center", fontSize: 7, color: "#aaa" },
  watermark: { position: "absolute", bottom: 40, right: 48, width: 50, opacity: 0.06 },
  logo: { width: 120, marginBottom: 20 },
  // Typography
  sectionLabel: { fontSize: 8, letterSpacing: 2, textTransform: "uppercase", color: A, marginBottom: 6 },
  h2: { fontSize: 18, fontFamily: "Helvetica-Bold", marginBottom: 10 },
  body: { fontSize: 10, color: "#555", lineHeight: 1.8, marginBottom: 6 },
  bold: { fontFamily: "Helvetica-Bold", color: "#1a1a1a" },
  muted: { fontSize: 8, color: "#999" },
  // Layout
  row: { flexDirection: "row", paddingVertical: 8, borderTopWidth: 1, borderTopColor: "#eee", alignItems: "center" },
  statsRow: { flexDirection: "row", gap: 10, marginBottom: 16 },
  statCard: { flex: 1, padding: 12, borderWidth: 1, borderColor: "#eee", borderRadius: 6, textAlign: "center" },
  statValue: { fontSize: 16, fontFamily: "Helvetica-Bold", color: A },
  statLabel: { fontSize: 7, letterSpacing: 1, textTransform: "uppercase", color: "#999", marginTop: 4 },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: A, marginTop: 4, marginRight: 8 },
  delivRow: { flexDirection: "row", alignItems: "flex-start", marginBottom: 5 },
  totalCard: { padding: 20, borderWidth: 2, borderColor: `${A}40`, borderRadius: 8, textAlign: "center", marginBottom: 16 },
  sigBlock: { flexDirection: "row", gap: 40, marginTop: 20 },
  sigCol: { flex: 1 },
  sigLine: { borderBottomWidth: 1, borderBottomColor: "#ccc", height: 36, marginBottom: 4 },
  card: { padding: 14, borderWidth: 1, borderColor: "#eee", borderRadius: 6, marginBottom: 10 },
  cardLabel: { fontSize: 7, letterSpacing: 1, textTransform: "uppercase", color: "#999", marginBottom: 4 },
  pill: { fontSize: 8, color: "#666", paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: "#ddd", borderRadius: 4, marginRight: 6, marginBottom: 4 },
});

// eslint-disable-next-line jsx-a11y/alt-text
function Wm() { return LOGO ? <Image src={LOGO} style={s.watermark} /> : null; }
function Ft() { return <Text style={s.footer}>Elif Studio | elifstudio.in | info@elifstudio.in</Text>; }

// ─── Content parser (same logic as contract-parser.tsx) ───

type Section = { heading: string; lines: string[] };

function parseContent(content: string): Section[] {
  const lines = content.split("\n");
  const sections: Section[] = [];
  let cur: Section | null = null;
  const skip = [/^SERVICE AGREEMENT/i, /^Prepared for/i, /^$/];
  for (const raw of lines) {
    const line = raw.trim();
    if (!cur && skip.some(p => p.test(line))) continue;
    if (line.length >= 3 && line === line.toUpperCase() && /^[A-Z &/,()]+$/.test(line)) {
      if (cur) sections.push(cur);
      cur = { heading: titleCase(line), lines: [] };
    } else if (line) {
      if (!cur) cur = { heading: "", lines: [] };
      cur.lines.push(line);
    }
  }
  if (cur && (cur.heading || cur.lines.length > 0)) sections.push(cur);
  return sections;
}

function titleCase(str: string): string {
  return str.toLowerCase().split(" ").map(w => w.length <= 2 ? w : w[0].toUpperCase() + w.slice(1)).join(" ").replace(/^\w/, c => c.toUpperCase());
}

// ─── PDF Section Renderers ───

function SectionHeader({ num, title }: { num: number; title: string }) {
  return (
    <View style={{ marginBottom: 10 }}>
      <Text style={s.sectionLabel}>Section {num}</Text>
      <Text style={s.h2}>{title}</Text>
    </View>
  );
}

function renderSection(section: Section, index: number) {
  const h = section.heading.toLowerCase();
  const full = section.lines.join(" ");
  const bullets = section.lines.filter(l => /^[•\-–]/.test(l)).map(l => l.replace(/^[•\-–]\s*/, ""));
  const paragraphs = section.lines.filter(l => !/^[•\-–]/.test(l));

  const isPayment = /compensation|payment|total|price|cost/.test(h);
  const isTimeline = /timeline|schedule|milestone/.test(h) && !isPayment;
  const isRevision = /revision|modification/.test(h);
  const isExclusion = /exclusion/.test(h);

  // ═══ TIMELINE ═══
  if (isTimeline) {
    const kvs = section.lines.filter(l => l.includes(":")).map(l => {
      const idx = l.indexOf(":");
      return { label: l.slice(0, idx).trim(), value: l.slice(idx + 1).trim() };
    }).filter(kv => kv.label && kv.value);
    return (
      <View key={index} style={{ marginBottom: 20 }}>
        <SectionHeader num={index + 1} title={section.heading} />
        {kvs.length > 0 && (
          <View style={s.statsRow}>
            {kvs.map((kv, j) => (
              <View key={j} style={s.statCard}>
                <Text style={{ fontSize: 14, fontFamily: "Helvetica-Bold" }}>{kv.value}</Text>
                <Text style={s.statLabel}>{kv.label}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    );
  }

  // ═══ EXCLUSIONS ═══
  if (isExclusion) {
    const items = full.split(/,\s*/).map(s => s.trim().replace(/\.$/, "")).filter(Boolean);
    return (
      <View key={index} style={{ marginBottom: 20 }}>
        <SectionHeader num={index + 1} title={section.heading} />
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
          {items.map((item, j) => (
            <Text key={j} style={s.pill}>{item}</Text>
          ))}
        </View>
      </View>
    );
  }

  // ═══ REVISIONS ═══
  if (isRevision) {
    const rounds = full.match(/(\d+)\s*rounds?\s*included/i);
    const extra = full.match(/₹([\d,]+)\s*(?:each|per)/i) || full.match(/Extra rounds?[:\s]*₹([\d,]+)/i);
    const window = full.match(/Review window[:\s]*(\d+)/i) || full.match(/(\d+)\s*business\s*days/i);
    const stats = [
      rounds && { value: rounds[1], label: "Rounds Included" },
      window && { value: window[1], label: "Day Review Window" },
      extra && { value: `INR ${extra[1]}`, label: "Per Extra Round" },
    ].filter(Boolean) as { value: string; label: string }[];
    return (
      <View key={index} style={{ marginBottom: 20 }}>
        <SectionHeader num={index + 1} title={section.heading} />
        {stats.length > 0 && (
          <View style={s.statsRow}>
            {stats.map((st, j) => (
              <View key={j} style={s.statCard}>
                <Text style={s.statValue}>{st.value}</Text>
                <Text style={s.statLabel}>{st.label}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    );
  }

  // ═══ COMPENSATION ═══
  if (isPayment) {
    const totalMatch = full.match(/Total[:\s]*₹([\d,]+)/i);
    const isMilestone = (t: string) => /\d+%/.test(t) && /₹[\d,]/.test(t) && !/^Total/i.test(t) && !/inclusive/i.test(t);
    const milestones = section.lines.filter(l => isMilestone(l));
    return (
      <View key={index} style={{ marginBottom: 20 }}>
        <SectionHeader num={index + 1} title={section.heading} />
        {totalMatch && (
          <View style={s.totalCard}>
            <Text style={{ fontSize: 7, letterSpacing: 2, textTransform: "uppercase", color: A, marginBottom: 6 }}>Total Investment</Text>
            <Text style={{ fontSize: 24, fontFamily: "Helvetica-Bold" }}>INR {totalMatch[1]}</Text>
          </View>
        )}
        {milestones.length > 0 && (
          <View>
            <Text style={{ ...s.cardLabel, marginBottom: 6 }}>Payment Schedule</Text>
            {milestones.map((m, j) => {
              const clean = m.replace(/^[•\-–]\s*/, "");
              const pct = clean.match(/(\d+)%/);
              const amt = clean.match(/₹[\d,]+/);
              const parts = clean.split(/\s*[—–]\s*|\s+-\s+/).map(s => s.trim()).filter(Boolean);
              const label = parts[0]?.replace(/\d+%/, "").replace(/₹[\d,]+/, "").replace(/[:]\s*$/, "").trim() || `Milestone ${j + 1}`;
              const desc = parts.slice(1).filter(p => !/₹/.test(p) && !/\d+%/.test(p)).join(" ").trim();
              return (
                <View key={j} style={s.row}>
                  <View style={{ flex: 3 }}>
                    <Text style={{ fontSize: 10, fontFamily: "Helvetica-Bold" }}>{label}</Text>
                    {desc ? <Text style={{ fontSize: 8, color: "#666" }}>{desc}</Text> : null}
                  </View>
                  <Text style={{ flex: 1, textAlign: "right", color: A, fontFamily: "Helvetica-Bold", fontSize: 10 }}>{pct?.[0] || ""}</Text>
                  <Text style={{ flex: 1, textAlign: "right", fontFamily: "Helvetica-Bold", fontSize: 10 }}>{amt?.[0] || ""}</Text>
                </View>
              );
            })}
          </View>
        )}
      </View>
    );
  }

  // ═══ DEFAULT: Scope, Legal, etc. ═══
  return (
    <View key={index} style={{ marginBottom: 20 }}>
      <SectionHeader num={index + 1} title={section.heading} />
      {paragraphs.map((p, j) => (
        <Text key={j} style={s.body}>{p}</Text>
      ))}
      {bullets.length > 0 && (
        <View style={{ marginTop: 4 }}>
          {bullets.map((b, j) => (
            <View key={j} style={s.delivRow}>
              <View style={s.dot} />
              <Text style={{ ...s.body, flex: 1, marginBottom: 0 }}>{b}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

// ─── Main PDF Component ───

function ContractPDF({ contract, clientName, clientCompany }: {
  contract: { title: string; content?: string; contract_data: Record<string, unknown>; signed_at?: string; signer_name?: string; created_at: string };
  clientName: string; clientCompany: string;
}) {
  const today = new Date(contract.created_at).toLocaleDateString("en-IN", { month: "long", day: "numeric", year: "numeric" });
  const content = (contract.content as string) || "";
  const sections = parseContent(content);

  return (
    <Document>
      {/* Cover */}
      <Page size="A4" style={s.page}>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center", textAlign: "center" }}>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          {LOGO && <Image src={LOGO} style={s.logo} />}
          <Text style={{ fontSize: 8, letterSpacing: 3, textTransform: "uppercase", color: A }}>Service Agreement</Text>
          <Text style={{ fontSize: 26, fontFamily: "Helvetica-Bold", marginTop: 14 }}>{contract.title}</Text>
          <View style={{ width: 40, height: 2, backgroundColor: A, marginVertical: 14 }} />
          <Text style={{ fontSize: 11, color: "#444" }}>Prepared for {clientName}{clientCompany ? ` | ${clientCompany}` : ""}</Text>
          <Text style={{ fontSize: 9, color: "#999", marginTop: 6 }}>{today}</Text>
        </View>
        <Wm /><Ft />
      </Page>

      {/* Content pages */}
      <Page size="A4" style={s.page}>
        {/* Parties */}
        <View style={{ flexDirection: "row", gap: 14, marginBottom: 20 }}>
          <View style={{ flex: 1, ...s.card }}>
            <Text style={s.cardLabel}>Service Provider</Text>
            <Text style={{ fontSize: 13, fontFamily: "Helvetica-Bold", marginBottom: 2 }}>Elif Studio</Text>
            <Text style={{ fontSize: 8, color: "#999", marginTop: 6 }}>info@elifstudio.in</Text>
          </View>
          <View style={{ flex: 1, ...s.card }}>
            <Text style={s.cardLabel}>Client</Text>
            <Text style={{ fontSize: 13, fontFamily: "Helvetica-Bold", marginBottom: 2 }}>{clientName}</Text>
            {clientCompany ? <Text style={{ fontSize: 9, color: "#666" }}>{clientCompany}</Text> : null}
          </View>
        </View>

        {/* Render parsed sections */}
        {sections.slice(0, 4).map((sec, i) => renderSection(sec, i))}

        <Wm /><Ft />
      </Page>

      {/* More sections if needed */}
      {sections.length > 4 && (
        <Page size="A4" style={s.page}>
          {sections.slice(4).map((sec, i) => renderSection(sec, i + 4))}

          {/* Signature */}
          <View style={{ marginTop: 24, padding: 18, borderWidth: 1, borderColor: "#ddd", borderRadius: 8 }}>
            <Text style={{ fontSize: 16, fontFamily: "Helvetica-Bold", marginBottom: 4 }}>Execution</Text>
            <Text style={{ ...s.body, marginBottom: 18 }}>By signing, both parties agree to the terms of this Agreement.</Text>
            <View style={s.sigBlock}>
              <View style={s.sigCol}>
                <Text style={s.cardLabel}>Service Provider</Text>
                <View style={s.sigLine}><Text style={{ fontSize: 14, fontStyle: "italic", color: A, marginTop: 14 }}>Elif Studio</Text></View>
                <Text style={{ fontSize: 10, fontFamily: "Helvetica-Bold" }}>Elif Studio</Text>
                <Text style={{ fontSize: 8, color: "#999", marginTop: 2 }}>{today}</Text>
              </View>
              <View style={s.sigCol}>
                <Text style={s.cardLabel}>Client</Text>
                <View style={s.sigLine}>
                  {contract.signer_name ? <Text style={{ fontSize: 14, fontStyle: "italic", color: A, marginTop: 14 }}>{contract.signer_name}</Text> : null}
                </View>
                <Text style={{ fontSize: 10, fontFamily: "Helvetica-Bold" }}>{clientName}</Text>
                <Text style={{ fontSize: 8, color: "#999", marginTop: 2 }}>
                  {contract.signed_at ? new Date(contract.signed_at).toLocaleDateString("en-IN", { month: "long", day: "numeric", year: "numeric" }) : "Awaiting signature"}
                </Text>
              </View>
            </View>
          </View>

          <Wm />
          <Text style={{ ...s.footer }}>Elif Studio | elifstudio.in | Confidential</Text>
        </Page>
      )}

      {/* Signature page if 4 or fewer sections */}
      {sections.length <= 4 && (
        <Page size="A4" style={s.page}>
          <View style={{ padding: 18, borderWidth: 1, borderColor: "#ddd", borderRadius: 8 }}>
            <Text style={{ fontSize: 16, fontFamily: "Helvetica-Bold", marginBottom: 4 }}>Execution</Text>
            <Text style={{ ...s.body, marginBottom: 18 }}>By signing, both parties agree to the terms of this Agreement.</Text>
            <View style={s.sigBlock}>
              <View style={s.sigCol}>
                <Text style={s.cardLabel}>Service Provider</Text>
                <View style={s.sigLine}><Text style={{ fontSize: 14, fontStyle: "italic", color: A, marginTop: 14 }}>Elif Studio</Text></View>
                <Text style={{ fontSize: 10, fontFamily: "Helvetica-Bold" }}>Elif Studio</Text>
                <Text style={{ fontSize: 8, color: "#999", marginTop: 2 }}>{today}</Text>
              </View>
              <View style={s.sigCol}>
                <Text style={s.cardLabel}>Client</Text>
                <View style={s.sigLine}>
                  {contract.signer_name ? <Text style={{ fontSize: 14, fontStyle: "italic", color: A, marginTop: 14 }}>{contract.signer_name}</Text> : null}
                </View>
                <Text style={{ fontSize: 10, fontFamily: "Helvetica-Bold" }}>{clientName}</Text>
                <Text style={{ fontSize: 8, color: "#999", marginTop: 2 }}>
                  {contract.signed_at ? new Date(contract.signed_at).toLocaleDateString("en-IN", { month: "long", day: "numeric", year: "numeric" }) : "Awaiting signature"}
                </Text>
              </View>
            </View>
          </View>
          <Wm />
          <Text style={{ ...s.footer }}>Elif Studio | elifstudio.in | Confidential</Text>
        </Page>
      )}
    </Document>
  );
}

// ─── Route Handler ───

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

    const { data: contract } = await adminSupabase
      .from("contracts")
      .select("*")
      .eq("id", id)
      .single();

    if (!contract) {
      return NextResponse.json({ error: "Contract not found" }, { status: 404 });
    }

    // Check access: admin can see all, client can only see their own
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "admin" && contract.client_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { data: clientProfile } = await adminSupabase
      .from("profiles")
      .select("full_name, company")
      .eq("id", contract.client_id)
      .single();

    const pdfElement = (
      <ContractPDF
        contract={contract}
        clientName={clientProfile?.full_name || "Client"}
        clientCompany={clientProfile?.company || ""}
      />
    );

    const buffer = await renderToBuffer(pdfElement);

    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${contract.title.replace(/[^a-zA-Z0-9]/g, "-")}.pdf"`,
      },
    });
  } catch (err) {
    console.error("Contract PDF generation error:", err);
    return NextResponse.json({ error: "Failed to generate PDF" }, { status: 500 });
  }
}
