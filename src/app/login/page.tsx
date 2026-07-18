"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import "@/app/admin/admin.css";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [resetMessage, setResetMessage] = useState("");
  const [lampOn, setLampOn] = useState(false);
  const [pullY, setPullY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const router = useRouter();

  const dragStartY = useRef(0);
  const isDraggingRef = useRef(false);

  // The pointer handlers only drive the cord's *visual* stretch-and-spring
  // -- the actual toggle happens exactly once, in onClick, which the
  // browser fires after every pointerdown/up pair (mouse, touch, and
  // keyboard activation alike). Previously the toggle also lived in
  // handlePullEnd (on a distance threshold), so a single pull could fire
  // twice -- once from the drag-release check, once from the click the
  // browser sends right after -- and the two toggles canceled each other
  // out, making the lamp look unresponsive.
  const handlePullStart = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartY.current = e.clientY;
    isDraggingRef.current = true;
    setDragging(true);
  };

  const handlePullMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!isDraggingRef.current) return;
    const delta = Math.max(0, e.clientY - dragStartY.current);
    setPullY(Math.min(delta, 40));
  };

  const handlePullEnd = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setDragging(false);
    setPullY(0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const supabase = createClient();
    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (signInError) {
      setError(signInError.message);
      setLoading(false);
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user!.id)
      .single();

    if (profile?.role !== "admin") {
      setError("This account doesn't have admin access.");
      await supabase.auth.signOut();
      setLoading(false);
      return;
    }

    router.push("/admin");
    router.refresh();
  };

  const handleForgotPassword = async () => {
    setError("");
    setResetMessage("");
    if (!email.trim()) {
      setError("Enter your email above first, then click \"Forgot password?\".");
      return;
    }
    const supabase = createClient();
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/login`,
    });
    if (resetError) {
      setError(resetError.message);
      return;
    }
    setResetMessage("Password reset email sent — check your inbox.");
  };

  return (
    <div className="admin-shell relative flex min-h-[100svh] flex-col items-center justify-center gap-10 overflow-hidden px-6 py-16 md:flex-row md:gap-4 lg:gap-10">
      <Link
        href="/"
        className="ui-label absolute left-6 top-8 z-10 text-[var(--muted)] transition-colors hover:text-[var(--fg)]"
      >
        ← Back to site
      </Link>

      {/* Ambient room wash -- a huge, heavily blurred radial glow behind
          everything, centered on the lamp. Without this the light only
          existed inside the hard-edged cone below, which read as a cut-out
          shape pasted on top of the scene rather than a light actually
          filling the room the way the reference photo does. */}
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-0 z-0 transition-opacity duration-[1400ms] ${
          lampOn ? "opacity-100" : "opacity-0"
        }`}
        style={{
          background:
            "radial-gradient(60% 55% at 28% 32%, rgba(160,110,255,0.28), rgba(124,77,255,0.1) 45%, transparent 75%)",
          filter: "blur(30px)",
        }}
      />

      {/* Standing floor lamp -- flat disc shade on a thin pole standing on
          a base, with a pull cord + toggle bead hanging from the shade.
          The user pulls the cord to switch the lamp on and reveal the
          sign-in form, echoing a real reading-lamp interaction. Sits to the
          left of the card, casting its light cone toward it. */}
      <div className="relative z-10 flex w-full max-w-md flex-1 flex-col items-center justify-center pt-2">
        {/* Soft bloom layer -- a larger, blurred duplicate of the cone
            beneath the crisp one, so the cone's edges feather into the
            room instead of cutting off sharply. */}
        <span
          aria-hidden
          className={`pointer-events-none absolute top-4 h-[68vh] w-[170%] max-w-4xl transition-opacity duration-[1200ms] ${
            lampOn ? "opacity-100" : "opacity-0"
          }`}
          style={{
            clipPath: "polygon(44% 0%, 56% 0%, 100% 100%, 0% 100%)",
            background:
              "linear-gradient(to bottom, rgba(160,110,255,0.22), rgba(124,77,255,0.08) 60%, transparent 90%)",
            filter: "blur(28px)",
          }}
        />

        {/* Light cone -- widens from the shade down the page, only visible once lit. */}
        <span
          aria-hidden
          className={`pointer-events-none absolute top-8 h-[64vh] w-[150%] max-w-3xl transition-opacity duration-[1200ms] ${
            lampOn ? "opacity-100" : "opacity-0"
          }`}
          style={{
            clipPath: "polygon(42% 0%, 58% 0%, 100% 100%, 0% 100%)",
            background:
              "linear-gradient(to bottom, rgba(160,110,255,0.32), rgba(124,77,255,0.12) 55%, transparent 90%)",
          }}
        />

        {/* Shade -- scaled up so the whole fixture reads as the focal
            centerpiece rather than a small accent next to the card. */}
        <span
          aria-hidden
          className={`relative h-[14px] w-56 rounded-full bg-gradient-to-b from-[#2a2a2a] to-[#131313] shadow-[0_2px_6px_rgba(0,0,0,0.6)] transition-shadow duration-700 ${
            lampOn ? "shadow-[0_0_40px_14px_rgba(160,110,255,0.55)]" : ""
          }`}
        >
          {/* Bright hot core directly under the shade -- near-white at its
              center like a real bulb, rather than flat purple, so the
              source of the light reads as genuinely bright. */}
          <span
            aria-hidden
            className={`absolute left-1/2 top-full h-8 w-40 -translate-x-1/2 rounded-b-full transition-all duration-700 ${
              lampOn ? "opacity-100 blur-[8px]" : "opacity-0"
            }`}
            style={{
              background:
                "radial-gradient(ellipse 70% 100% at 50% 0%, rgba(255,255,255,0.95), rgba(216,191,255,0.6) 45%, transparent 80%)",
            }}
          />
          <span
            aria-hidden
            className={`absolute left-1/2 top-full h-4 w-44 -translate-x-1/2 rounded-b-full transition-all duration-700 ${
              lampOn ? "bg-[#c9a8ff] opacity-100 blur-[2px]" : "bg-white/10 opacity-60"
            }`}
          />
        </span>

        {/* Pull cord + toggle bead -- hangs just under the shade. A single
            click/tap anywhere in the (generously padded) hit area toggles
            the lamp; dragging just adds the stretch-and-spring visual on
            top of that same click. */}
        <button
          type="button"
          onClick={() => setLampOn((v) => !v)}
          onPointerDown={handlePullStart}
          onPointerMove={handlePullMove}
          onPointerUp={handlePullEnd}
          onPointerCancel={handlePullEnd}
          aria-label={lampOn ? "Turn the light off" : "Pull the cord to sign in"}
          className="group absolute left-1/2 top-[10px] z-10 flex -translate-x-1/2 cursor-grab touch-none flex-col items-center bg-transparent px-6 py-2 active:cursor-grabbing"
        >
          {/* The cord itself stretches as it's pulled, anchored at the
              shade -- rather than the whole cord+bead sliding down as one
              rigid unit, which read as detaching from the fixture instead
              of a string being pulled. */}
          <span
            aria-hidden
            className="w-px bg-white/25 transition-colors group-hover:bg-white/40"
            style={{
              height: `${84 + pullY}px`,
              transition: dragging ? "none" : "height 450ms cubic-bezier(0.34, 1.56, 0.64, 1)",
            }}
          />
          <span
            aria-hidden
            className={`h-5 w-3.5 rounded-b-full rounded-t-sm transition-colors duration-500 group-hover:scale-110 ${
              lampOn
                ? "bg-gradient-to-b from-[#d8bfff] to-[#8a5cff] shadow-[0_0_16px_5px_rgba(160,110,255,0.7)]"
                : "bg-gradient-to-b from-[#c7b3f0] to-[#7c5fc9]"
            }`}
          />
        </button>

        {/* Pole -- thin vertical rod running from the shade down to the base. */}
        <span aria-hidden className="h-80 w-1 rounded-full bg-gradient-to-b from-[#2a2a2a] to-[#151515]" />

        {/* Base -- the lamp's foot, standing on the "floor". */}
        <span aria-hidden className="h-3 w-56 rounded-full bg-gradient-to-b from-[#2a2a2a] to-[#101010] shadow-[0_3px_8px_rgba(0,0,0,0.6)]" />

        <p
          className={`mt-6 text-xs uppercase tracking-[0.2em] text-[var(--muted)] transition-opacity duration-500 ${
            lampOn ? "opacity-0" : "opacity-100"
          }`}
        >
          ( Pull the cord to sign in )
        </p>
      </div>

      {/* Sign-in card -- completely invisible in the dark, only appearing
          once the lamp is switched on, echoing the reference where nothing
          but the fixture itself exists until the light comes on. */}
      <div
        className={`relative z-10 w-full max-w-sm rounded-2xl border bg-[#0d0d0f]/80 p-8 transition-all duration-700 ease-out ${
          lampOn
            ? "scale-100 border-[#c9a8ff]/40 opacity-100 shadow-[0_0_0_1px_rgba(160,110,255,0.2),0_0_50px_rgba(160,110,255,0.18)]"
            : "pointer-events-none scale-[0.98] border-transparent opacity-0"
        }`}
      >
        <h1 className="mb-8 text-2xl font-semibold text-[var(--fg)]">Welcome Back</h1>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address"
            required
            tabIndex={lampOn ? 0 : -1}
            className="glass-input rounded-xl"
          />

          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              required
              tabIndex={lampOn ? 0 : -1}
              className="glass-input rounded-xl pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              tabIndex={lampOn ? 0 : -1}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted)] transition-colors hover:text-[var(--fg)]"
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>

          <button
            type="button"
            onClick={handleForgotPassword}
            tabIndex={lampOn ? 0 : -1}
            className="self-end text-xs font-medium text-[#c9a8ff] transition-colors hover:text-[#e0d1ff]"
          >
            Forgot Password?
          </button>

          {error && <p className="text-sm text-red-400">{error}</p>}
          {resetMessage && <p className="text-sm text-[#c9a8ff]">{resetMessage}</p>}

          <button
            type="submit"
            disabled={loading || !lampOn}
            tabIndex={lampOn ? 0 : -1}
            className="mt-2 w-full rounded-xl bg-gradient-to-r from-[#7c5fff] to-[#9d6bff] py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.15em] text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}
