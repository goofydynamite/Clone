"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, X } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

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

// Each service card fills with its own accent on hover/select instead of
// every card using the same brand purple -- pulled from colors already
// used elsewhere in the app (admin stat cards, template icons) so the
// palette stays consistent with the rest of the site.
const CARD_COLORS = ["#7c4dff", "#4d67ff", "#22c55e", "#f59e0b", "#ec4899"];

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

  const pageRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const cardArrowRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const cardFillRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const cardLetterRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const cardLabelRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const selectedServicesRef = useRef<string[]>([]);

  useEffect(() => {
    selectedServicesRef.current = selectedServices;
  }, [selectedServices]);

  // Fills the card with the brand color (wiping up from the bottom, like a
  // colored highlighter) and flips its text to white -- used both for the
  // permanent "selected" state and the transient hover preview, so picking
  // a card feels like a continuation of the hover instead of a hard cut.
  const setCardFilled = (i: number, filled: boolean) => {
    const color = CARD_COLORS[i % CARD_COLORS.length];
    gsap.to(cardFillRefs.current[i], {
      scaleY: filled ? 1 : 0,
      duration: 0.45,
      ease: "power3.out",
      overwrite: true,
    });
    gsap.to([cardLetterRefs.current[i], cardLabelRefs.current[i]], {
      color: filled ? "#ffffff" : "#eeeeee",
      duration: 0.3,
    });
    gsap.to(cardRefs.current[i], {
      borderColor: filled ? color : "rgba(255,255,255,0.1)",
      duration: 0.3,
    });
    gsap.to(cardLetterRefs.current[i], {
      borderColor: filled ? "#ffffff" : "rgba(255,255,255,0.2)",
      duration: 0.3,
    });
  };

  const toggleService = (id: string, i: number) => {
    const next = selectedServices.includes(id)
      ? selectedServices.filter((s) => s !== id)
      : [...selectedServices, id];
    setSelectedServices(next);
    setCardFilled(i, next.includes(id));
  };

  const handleCardEnter = (i: number) => {
    gsap.to(cardRefs.current[i], { y: -6, scale: 1.02, duration: 0.35, ease: "power3.out" });
    gsap.to(cardArrowRefs.current[i], { opacity: 1, x: 0, y: 0, rotate: 0, duration: 0.3, ease: "back.out(2)" });
    setCardFilled(i, true);
  };

  const handleCardLeave = (i: number, id: string) => {
    gsap.to(cardRefs.current[i], { y: 0, scale: 1, duration: 0.4, ease: "power3.out" });
    gsap.to(cardArrowRefs.current[i], { opacity: 0, x: -6, y: 6, rotate: -45, duration: 0.25, ease: "power2.out" });
    if (!selectedServicesRef.current.includes(id)) setCardFilled(i, false);
  };

  const formSectionRef = useRef<HTMLFormElement>(null);
  const hasSelection = selectedServices.length > 0;

  // The details form stays dimmed and non-interactive -- like the
  // "Which language do you prefer to speak?" step in the reference, which
  // only lights up once the previous step has an answer -- until at least
  // one service is picked, instead of the whole page being interactive at
  // full brightness from the start.
  useEffect(() => {
    if (!formSectionRef.current) return;
    gsap.to(formSectionRef.current, {
      opacity: hasSelection ? 1 : 0.35,
      duration: 0.5,
      ease: "power2.out",
    });
  }, [hasSelection]);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      // Every element carrying .reveal-up fades and rises into place the
      // first time it scrolls into view -- headings, service cards, and
      // form fields all opt into the same entrance via one shared batch
      // instead of a bespoke ScrollTrigger per element.
      ScrollTrigger.batch(".reveal-up", {
        start: "top 88%",
        once: true,
        onEnter: (elements) =>
          gsap.to(elements, {
            opacity: 1,
            y: 0,
            duration: 0.7,
            stagger: 0.08,
            ease: "power3.out",
          }),
      });
    }, pageRef);

    return () => ctx.revert();
  }, []);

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
    <div ref={pageRef} className="dark min-h-screen bg-black text-foreground">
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
              <h1 className="reveal-up text-4xl font-black leading-[1.05] opacity-0 translate-y-6 md:text-5xl lg:text-6xl">
                How can we help?
              </h1>
              <p className="reveal-up mt-4 text-muted-foreground opacity-0 translate-y-6">
                You can select multiple services
              </p>

              <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
                {SERVICE_OPTIONS.map((opt, i) => {
                  const active = selectedServices.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      ref={(el) => {
                        cardRefs.current[i] = el;
                      }}
                      type="button"
                      onClick={() => toggleService(opt.id, i)}
                      onMouseEnter={() => handleCardEnter(i)}
                      onMouseLeave={() => handleCardLeave(i, opt.id)}
                      style={
                        active
                          ? { boxShadow: `0 0 0 1px ${CARD_COLORS[i]}4d, 0 20px 40px -20px ${CARD_COLORS[i]}99` }
                          : undefined
                      }
                      className="reveal-up relative flex flex-col items-start gap-8 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02] p-6 text-left opacity-0 translate-y-6"
                    >
                      {/* Per-card color wipe -- scales up from the bottom
                          on hover/select instead of an instant color swap,
                          so picking a card reads as a continuation of the
                          hover rather than a hard cut. Each card gets its
                          own accent instead of every card using the same
                          brand purple. */}
                      <span
                        ref={(el) => {
                          cardFillRefs.current[i] = el;
                        }}
                        aria-hidden
                        style={{ backgroundColor: CARD_COLORS[i] }}
                        className="pointer-events-none absolute inset-0 origin-bottom scale-y-0"
                      />
                      <span
                        ref={(el) => {
                          cardArrowRefs.current[i] = el;
                        }}
                        className="pointer-events-none absolute right-5 top-5 -translate-x-1.5 translate-y-1.5 -rotate-45 text-white opacity-0"
                        aria-hidden
                      >
                        <ArrowUpRight className="size-4" />
                      </span>
                      <span
                        ref={(el) => {
                          cardLetterRefs.current[i] = el;
                        }}
                        className="relative flex size-8 items-center justify-center rounded-full border border-white/20 text-xs font-mono text-muted-foreground"
                      >
                        {opt.letter}
                      </span>
                      <span
                        ref={(el) => {
                          cardLabelRefs.current[i] = el;
                        }}
                        className="relative text-lg font-medium leading-tight"
                      >
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Details form -- dimmed and inert until a service is picked above. */}
            <form
              ref={formSectionRef}
              onSubmit={handleSubmit}
              className={`mt-24 opacity-[0.35] ${!hasSelection ? "pointer-events-none" : ""}`}
            >
              <h2 className="reveal-up text-3xl font-bold opacity-0 translate-y-6 md:text-4xl">
                Tell us about you and your project
              </h2>
              <p className="reveal-up mt-2 text-sm text-muted-foreground opacity-0 translate-y-6">
                {hasSelection ? "Fields marked with * are required" : "Pick at least one service above to continue"}
              </p>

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
                    className="group relative flex min-h-[140px] w-full flex-col items-start justify-end overflow-hidden rounded-2xl bg-brand p-6 text-left text-white transition-transform duration-300 hover:-translate-y-1 disabled:pointer-events-none disabled:opacity-50"
                  >
                    <ArrowUpRight className="absolute right-6 top-6 size-5 -translate-x-1.5 translate-y-1.5 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100" />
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
