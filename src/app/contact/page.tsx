"use client";

import { useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";

import { Nav } from "@/components/Nav";

interface ServiceOption {
  letter: string;
  id: string;
  label: string;
}

const SERVICE_OPTIONS: ServiceOption[] = [
  { letter: "A", id: "brand", label: "Brand Identity" },
  { letter: "B", id: "uiux", label: "UI/UX Design" },
  { letter: "C", id: "webdev", label: "Web Development" },
  { letter: "D", id: "marketing", label: "Digital Marketing" },
  { letter: "E", id: "automation", label: "Automation" },
];

const DEADLINE_OPTIONS = ["ASAP", "1–3 months", "3–6 months", "Flexible / not sure yet"];

const GOALS_MAX = 450;

export default function ContactPage() {
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [country, setCountry] = useState("");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState("");
  const [deadline, setDeadline] = useState("");
  const [goals, setGoals] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const toggleService = (id: string) => {
    setSelectedServices((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          services: selectedServices.map((id) => SERVICE_OPTIONS.find((s) => s.id === id)?.label || id),
          firstName,
          lastName,
          company,
          email,
          country,
          phone,
          website,
          deadline,
          goals,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Something went wrong. Please try again.");
        setStatus("error");
        return;
      }
      setStatus("success");
    } catch {
      setErrorMsg("Something went wrong. Please try again.");
      setStatus("error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="dark min-h-screen bg-black text-foreground">
      <div className="px-6 md:px-12 lg:px-[72px] pt-6">
        <Nav />
      </div>

      <div className="mx-auto w-full max-w-[1000px] px-6 py-16 md:px-0 md:py-24">
        {status === "success" ? (
          <div className="flex flex-col items-center gap-4 py-32 text-center">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-brand">Thank you</p>
            <h1 className="text-4xl font-bold md:text-5xl">We got your project details.</h1>
            <p className="max-w-md text-muted-foreground">
              Someone from our team will reach out within 1–2 business days to schedule your consultation.
            </p>
            <Link
              href="/"
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand px-7 py-3.5 text-sm font-medium text-white transition-transform hover:-translate-y-0.5"
            >
              ← Back to site
            </Link>
          </div>
        ) : (
          <>
            {/* Eyebrow row */}
            <div className="flex items-start justify-between gap-6">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">New Project</p>
              <div className="text-center">
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
                  Just want to chat?
                </p>
                <a
                  href="mailto:elifstudioindia@gmail.com"
                  className="text-sm font-medium text-foreground underline underline-offset-4 hover:text-brand"
                >
                  elifstudioindia@gmail.com
                </a>
              </div>
              <Link
                href="/"
                aria-label="Close and back to site"
                className="flex size-9 shrink-0 items-center justify-center rounded-full border border-white/10 text-muted-foreground transition-colors hover:border-brand/40 hover:text-foreground"
              >
                <X className="size-4" />
              </Link>
            </div>

            {/* Services step */}
            <div className="mt-16">
              <h1 className="text-4xl font-black leading-[1.05] md:text-5xl lg:text-6xl">How can we help?</h1>
              <p className="mt-4 text-muted-foreground">You can select multiple services</p>

              <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
                {SERVICE_OPTIONS.map((opt) => {
                  const active = selectedServices.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => toggleService(opt.id)}
                      className={`flex flex-col items-start gap-8 rounded-2xl border p-6 text-left transition-all ${
                        active
                          ? "border-brand bg-brand/10"
                          : "border-white/10 bg-white/[0.02] hover:border-white/25"
                      }`}
                    >
                      <span
                        className={`flex size-8 items-center justify-center rounded-full border text-xs font-mono ${
                          active ? "border-brand bg-brand text-white" : "border-white/20 text-muted-foreground"
                        }`}
                      >
                        {opt.letter}
                      </span>
                      <span className="text-lg font-medium leading-tight">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Details form */}
            <form onSubmit={handleSubmit} className="mt-24">
              <h2 className="text-3xl font-bold md:text-4xl">Tell us about you and your project</h2>
              <p className="mt-2 text-sm text-muted-foreground">Fields marked with * are required</p>

              <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
                <FormField label="First name" required>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="contact-input"
                    placeholder="Jon"
                  />
                </FormField>
                <FormField label="Last name" required>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="contact-input"
                    placeholder="Snow"
                  />
                </FormField>
                <FormField label="Company" required>
                  <input
                    type="text"
                    required
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="contact-input"
                    placeholder="Your company"
                  />
                </FormField>

                <FormField label="Email" required>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="contact-input"
                    placeholder="you@example.com"
                  />
                </FormField>
                <FormField label="Country / Region" optional>
                  <input
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="contact-input"
                    placeholder="India"
                  />
                </FormField>
                <FormField label="Telephone" optional>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="contact-input"
                    placeholder="+91 123456789"
                  />
                </FormField>

                <FormField label="Website" optional>
                  <input
                    type="text"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    className="contact-input"
                    placeholder="yourcompany.com"
                  />
                </FormField>
                <FormField label="Project deadline" optional>
                  <select
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="contact-input appearance-none"
                  >
                    <option value="">Select one</option>
                    {DEADLINE_OPTIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </FormField>

                <div className="md:col-span-3 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <FormField label="What are your goals with this project?" optional>
                    <div className="relative">
                      <textarea
                        value={goals}
                        maxLength={GOALS_MAX}
                        onChange={(e) => setGoals(e.target.value)}
                        rows={5}
                        className="contact-input resize-none"
                        placeholder="Enter your goals"
                      />
                      <span className="absolute bottom-3 right-3 font-mono text-[10px] text-muted-foreground">
                        {goals.length}/{GOALS_MAX}
                      </span>
                    </div>
                  </FormField>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex min-h-[140px] w-full flex-col items-start justify-end rounded-2xl bg-brand p-6 text-left text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                  >
                    <span className="text-3xl font-bold">{submitting ? "Sending…" : "Submit"}</span>
                  </button>
                </div>
              </div>

              {status === "error" && <p className="mt-4 text-sm text-red-400">{errorMsg}</p>}
            </form>
          </>
        )}
      </div>
    </div>
  );
}

function FormField({
  label,
  required,
  optional,
  children,
}: {
  label: string;
  required?: boolean;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-2">
      <span className="text-sm text-foreground">
        {label}
        {required && "*"}
        {optional && <span className="text-muted-foreground"> (optional):</span>}
        {required && <span>:</span>}
      </span>
      {children}
    </label>
  );
}
