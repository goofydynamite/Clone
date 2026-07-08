"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import PageHeading from "@/components/admin-dashboard/PageHeading";

export default function NewClientPage() {
  const searchParams = useSearchParams();
  const [fullName, setFullName] = useState(searchParams.get("name") || "");
  const [email, setEmail] = useState(searchParams.get("email") || "");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [createProject, setCreateProject] = useState(true);
  const [projectTitle, setProjectTitle] = useState("");
  const [sendEmail, setSendEmail] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await fetch("/api/clients/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName,
        email,
        phone,
        company,
        createProject,
        projectTitle,
        sendEmail,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      setError(data.error || "Failed to create client");
      setLoading(false);
      return;
    }

    router.push("/admin/clients");
  };

  return (
    <>
      <PageHeading
        title="New Client"
        actions={
          <Link href="/admin/clients" className="ui-label text-[var(--muted)] hover:text-[var(--fg)] transition-colors">
            Cancel
          </Link>
        }
      />

      <form onSubmit={handleSubmit} className="max-w-xl flex flex-col gap-6">
        <p className="eyebrow">Personal Info</p>

        <div>
          <label htmlFor="name" className="eyebrow block mb-2">Full Name</label>
          <input id="name" type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} required className="glass-input w-full" />
        </div>

        <div>
          <label htmlFor="email" className="eyebrow block mb-2">Email</label>
          <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="glass-input w-full" />
        </div>

        <div>
          <label htmlFor="phone" className="eyebrow block mb-2">Phone</label>
          <input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="glass-input w-full" />
        </div>

        <div>
          <label htmlFor="company" className="eyebrow block mb-2">Company</label>
          <input id="company" type="text" value={company} onChange={(e) => setCompany(e.target.value)} className="glass-input w-full" />
        </div>

        <div className="border-t border-[var(--line)] pt-6">
          <p className="eyebrow mb-4">Initial Setup</p>

          <label className="flex items-center gap-3 cursor-pointer mb-4">
            <input type="checkbox" checked={createProject} onChange={(e) => setCreateProject(e.target.checked)} className="w-4 h-4 accent-[var(--accent)]" />
            <span className="text-sm">Create a project for this client</span>
          </label>

          {createProject && (
            <div className="mb-4">
              <label htmlFor="project" className="eyebrow block mb-2">Project Title</label>
              <input id="project" type="text" value={projectTitle} onChange={(e) => setProjectTitle(e.target.value)} placeholder="e.g. Website Redesign" className="glass-input w-full" />
            </div>
          )}

          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={sendEmail} onChange={(e) => setSendEmail(e.target.checked)} className="w-4 h-4 accent-[var(--accent)]" />
            <span className="text-sm">Send welcome email with login credentials</span>
          </label>
        </div>

        {error && <p className="text-red-500 text-sm">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="btn-accent w-fit disabled:opacity-50"
        >
          {loading ? "Creating..." : "Create Client & Send Email →"}
        </button>
      </form>
    </>
  );
}
