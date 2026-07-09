"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

type Props = {
  enabled: boolean;
  factorId?: string;
};

export default function TwoFactorSetup({ enabled, factorId }: Props) {
  const [step, setStep] = useState<"idle" | "enrolling" | "verifying" | "disabling">("idle");
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [newFactorId, setNewFactorId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleEnroll = async () => {
    setStep("enrolling");
    setError("");
    const supabase = createClient();

    const { data, error: enrollError } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: "Elif Studio Admin",
    });

    if (enrollError || !data) {
      setError(enrollError?.message || "Failed to start enrollment");
      setStep("idle");
      return;
    }

    setQrCode(data.totp.qr_code);
    setSecret(data.totp.secret);
    setNewFactorId(data.id);
    setStep("verifying");
  };

  const handleVerify = async () => {
    if (!code || code.length !== 6 || !newFactorId) return;
    setLoading(true);
    setError("");
    const supabase = createClient();

    const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({
      factorId: newFactorId,
    });

    if (challengeError || !challenge) {
      setError(challengeError?.message || "Failed to create challenge");
      setLoading(false);
      return;
    }

    const { error: verifyError } = await supabase.auth.mfa.verify({
      factorId: newFactorId,
      challengeId: challenge.id,
      code,
    });

    if (verifyError) {
      setError(verifyError.message);
      setLoading(false);
      return;
    }

    setLoading(false);
    setStep("idle");
    router.refresh();
  };

  const handleDisable = async () => {
    if (!factorId) return;
    setStep("disabling");
    setLoading(true);
    setError("");
    const supabase = createClient();

    const { error: unenrollError } = await supabase.auth.mfa.unenroll({
      factorId,
    });

    if (unenrollError) {
      setError(unenrollError.message);
      setLoading(false);
      setStep("idle");
      return;
    }

    setLoading(false);
    setStep("idle");
    router.refresh();
  };

  if (enabled) {
    return (
      <div>
        <div className="flex items-center gap-3 p-4 rounded-xl bg-green-500/5 border border-green-500/15 mb-4">
          <span className="text-green-400 text-lg">✓</span>
          <div>
            <p className="text-sm font-medium text-green-400">Two-factor authentication is active</p>
            <p className="text-xs text-[var(--muted)] mt-0.5">Your account is protected with an authenticator app.</p>
          </div>
        </div>
        {error && <p className="text-red-400 text-sm mb-3">{error}</p>}
        <button onClick={handleDisable} disabled={loading}
          className="ui-label text-red-400 hover:text-red-300 transition-colors disabled:opacity-50">
          {loading ? "Disabling..." : "Disable 2FA"}
        </button>
      </div>
    );
  }

  if (step === "verifying" && qrCode) {
    return (
      <div>
        <p className="text-sm text-[var(--muted)] mb-4">
          Scan this QR code with your authenticator app (Google Authenticator, Authy, 1Password), then enter the 6-digit code below.
        </p>

        <div className="flex flex-col items-center gap-6 p-6 rounded-xl bg-white border border-[var(--line)] mb-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qrCode} alt="QR Code for 2FA setup" className="w-48 h-48" />
        </div>

        {secret && (
          <div className="p-3 rounded-lg bg-[var(--bg-alt)] border border-[var(--line)] mb-6">
            <p className="text-[9px] font-mono uppercase tracking-wider text-[var(--muted)] mb-1">Manual entry key</p>
            <p className="text-xs font-mono text-[var(--fg)] break-all select-all">{secret}</p>
          </div>
        )}

        <div className="mb-4">
          <label className="eyebrow block mb-2">Verification Code</label>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="000000"
            maxLength={6}
            className="glass-input w-full text-center text-2xl font-mono tracking-[0.5em]"
            autoFocus
          />
        </div>

        {error && <p className="text-red-400 text-sm mb-3">{error}</p>}

        <div className="flex gap-3">
          <button onClick={handleVerify} disabled={loading || code.length !== 6}
            className="btn-accent disabled:opacity-50">
            {loading ? "Verifying..." : "Verify & Enable"}
          </button>
          <button onClick={() => { setStep("idle"); setQrCode(null); setSecret(null); }}
            className="ui-label text-[var(--muted)] hover:text-[var(--fg)] px-5 py-3 transition-colors">
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <p className="text-sm text-[var(--muted)] mb-4">
        Protect your admin account by requiring a 6-digit code from your authenticator app on every login.
      </p>
      <button onClick={handleEnroll} className="btn-accent">
        Set Up 2FA
      </button>
    </div>
  );
}
