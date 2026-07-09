import { createClient } from "@/lib/supabase/server";
import PageHeading from "@/components/admin-dashboard/PageHeading";
import TwoFactorSetup from "./TwoFactorSetup";
import SessionManager from "./SessionManager";

export const dynamic = "force-dynamic";

export default async function SecurityPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Check if MFA is enrolled
  const { data: factors } = await supabase.auth.mfa.listFactors();
  const totpFactor = factors?.totp?.[0];
  const mfaEnabled = totpFactor?.status === "verified";

  return (
    <>
      <PageHeading title="Security" subtitle="Two-factor authentication & sessions" />

      <div className="max-w-2xl space-y-10">
        {/* 2FA Section */}
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="font-semibold text-lg">Two-Factor Authentication</p>
              <p className="text-[var(--muted)] text-sm mt-1">
                Add an extra layer of security to your account using an authenticator app.
              </p>
            </div>
            {mfaEnabled && (
              <span className="text-[9px] font-mono uppercase px-3 py-1 rounded-lg bg-green-500/10 border border-green-500/20 text-green-400">Enabled</span>
            )}
          </div>
          <TwoFactorSetup enabled={mfaEnabled} factorId={totpFactor?.id} />
        </div>

        {/* Session Management */}
        <div className="glass-card p-6">
          <p className="font-semibold text-lg mb-1">Active Sessions</p>
          <p className="text-[var(--muted)] text-sm mb-6">
            Manage your active sessions and sign out from other devices.
          </p>
          <SessionManager userId={user!.id} />
        </div>
      </div>
    </>
  );
}
