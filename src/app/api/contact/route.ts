import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { getPrimaryOwnerId } from "@/lib/owner";

interface ContactPayload {
  services: string[];
  firstName: string;
  lastName: string;
  company: string;
  email: string;
  country?: string;
  phone?: string;
  website?: string;
  deadline?: string;
  goals?: string;
}

function buildMessage(body: ContactPayload): string {
  const lines = [
    body.services.length > 0 ? `Services: ${body.services.join(", ")}` : null,
    body.company ? `Company: ${body.company}` : null,
    body.country ? `Country/Region: ${body.country}` : null,
    body.phone ? `Telephone: ${body.phone}` : null,
    body.website ? `Website: ${body.website}` : null,
    body.deadline ? `Project deadline: ${body.deadline}` : null,
    body.goals ? `\nGoals:\n${body.goals}` : null,
  ].filter(Boolean);
  return lines.join("\n");
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ContactPayload;

    if (!body.firstName?.trim() || !body.lastName?.trim() || !body.company?.trim() || !body.email?.trim()) {
      return NextResponse.json(
        { error: "First name, last name, company, and email are required." },
        { status: 400 }
      );
    }

    const ownerId = await getPrimaryOwnerId();
    if (!ownerId) {
      return NextResponse.json({ error: "Unable to route this submission right now." }, { status: 500 });
    }

    const admin = createAdminClient();
    const { error } = await admin.from("contact_submissions").insert({
      owner_id: ownerId,
      name: `${body.firstName.trim()} ${body.lastName.trim()}`,
      email: body.email.trim(),
      message: buildMessage(body),
      read: false,
    });

    if (error) {
      console.error("Contact submission insert error:", error);
      return NextResponse.json({ error: "Failed to submit. Please try again." }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Contact submission error:", err);
    return NextResponse.json({ error: "Failed to submit. Please try again." }, { status: 500 });
  }
}
