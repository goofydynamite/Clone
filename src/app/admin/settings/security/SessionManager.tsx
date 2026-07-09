"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

type Session = {
  id: string;
  user_agent: string;
  ip_address: string;
  last_active: string;
  created_at: string;
};

function parseUserAgent(ua: string): { browser: string; os: string; device: string } {
  let browser = "Unknown Browser";
  let os = "Unknown OS";
  let device = "";

  // Browser detection (order matters — check specific before generic)
  if (ua.includes("Edg/")) browser = "Microsoft Edge";
  else if (ua.includes("OPR/") || ua.includes("Opera")) browser = "Opera";
  else if (ua.includes("Brave")) browser = "Brave";
  else if (ua.includes("Chrome/") && !ua.includes("Edg")) browser = "Google Chrome";
  else if (ua.includes("Firefox/")) browser = "Firefox";
  else if (ua.includes("Safari/") && !ua.includes("Chrome")) browser = "Safari";

  // OS + version detection
  const winMatch = ua.match(/Windows NT (\d+\.\d+)/);
  const macMatch = ua.match(/Mac OS X (\d+[._]\d+)/);
  const androidMatch = ua.match(/Android (\d+(\.\d+)?)/);
  const iosMatch = ua.match(/(?:iPhone|iPad) OS (\d+[._]\d+)/);
  const linuxMatch = ua.includes("Linux") && !ua.includes("Android");

  if (winMatch) {
    const ver = winMatch[1];
    const winVersions: Record<string, string> = { "10.0": "10/11", "6.3": "8.1", "6.2": "8", "6.1": "7" };
    os = `Windows ${winVersions[ver] || ver}`;
  } else if (macMatch) {
    os = `macOS ${macMatch[1].replace(/_/g, ".")}`;
  } else if (iosMatch) {
    os = ua.includes("iPad") ? `iPadOS ${iosMatch[1].replace(/_/g, ".")}` : `iOS ${iosMatch[1].replace(/_/g, ".")}`;
  } else if (androidMatch) {
    os = `Android ${androidMatch[1]}`;
  } else if (linuxMatch) {
    os = ua.includes("Ubuntu") ? "Ubuntu Linux" : "Linux";
  }

  // Device type
  if (ua.includes("iPhone")) device = "iPhone";
  else if (ua.includes("iPad")) device = "iPad";
  else if (ua.includes("Macintosh")) device = "Mac";
  else if (androidMatch) {
    // Try to extract device model: "SM-G991B", "Pixel 7", etc.
    const modelMatch = ua.match(/;\s*([^;)]+)\s*Build\//);
    device = modelMatch ? modelMatch[1].trim() : "Android Device";
  } else if (winMatch) device = "PC";
  else if (linuxMatch) device = "Linux PC";

  return { browser, os, device };
}

export default function SessionManager({ userId }: { userId: string }) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [signingOut, setSigningOut] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("user_sessions")
      .select("*")
      .eq("user_id", userId)
      .order("last_active", { ascending: false })
      .then(({ data }) => {
        setSessions(data || []);
        setLoading(false);
      });
  }, [userId]);

  const handleSignOutAll = async () => {
    setSigningOut(true);
    const supabase = createClient();

    // Delete all sessions from DB
    await supabase.from("user_sessions").delete().eq("user_id", userId);

    // Sign out globally (invalidates all refresh tokens)
    await supabase.auth.signOut({ scope: "global" });

    // Redirect to login
    router.push("/login");
  };

  const handleRemoveSession = async (sessionId: string) => {
    const supabase = createClient();
    await supabase.from("user_sessions").delete().eq("id", sessionId);
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
  };

  if (loading) {
    return <p className="text-sm text-[var(--muted)]">Loading sessions...</p>;
  }

  const currentUA = typeof navigator !== "undefined" ? navigator.userAgent : "";

  return (
    <div>
      {sessions.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">No active sessions tracked. Sessions will appear after your next login.</p>
      ) : (
        <div className="flex flex-col mb-6">
          {sessions.map((s) => {
            const { browser, os, device } = parseUserAgent(s.user_agent || "");
            const isCurrent = s.user_agent === currentUA;
            return (
              <div key={s.id} className="flex items-center justify-between py-4 border-t border-[var(--line)]">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-[var(--bg-alt)] border border-[var(--line)] flex items-center justify-center text-sm">
                    {device === "iPhone" || device === "iPad" || device === "Android Device" || device.includes("SM-") || device.includes("Pixel") ? "📱" : device === "Mac" ? "💻" : "🖥"}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium">{browser}</p>
                      {isCurrent && (
                        <span className="text-[8px] font-mono uppercase px-2 py-0.5 rounded bg-green-500/10 text-green-400 border border-green-500/20">Current</span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--muted)] mt-0.5">
                      {device ? `${device} · ` : ""}{os}
                    </p>
                    <div className="flex items-center gap-3 mt-0.5">
                      <span className="text-[10px] font-mono text-[var(--muted)]">{s.ip_address || "Unknown IP"}</span>
                      <span className="text-[10px] font-mono text-[var(--muted)]">
                        Active {new Date(s.last_active).toLocaleString("en-IN", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                  </div>
                </div>
                {!isCurrent && (
                  <button onClick={() => handleRemoveSession(s.id)}
                    className="ui-label text-[var(--muted)] hover:text-red-400 transition-colors">
                    Revoke
                  </button>
                )}
              </div>
            );
          })}
          <div className="border-t border-[var(--line)]" />
        </div>
      )}

      <button onClick={handleSignOutAll} disabled={signingOut}
        className="ui-label text-red-400 hover:text-red-300 transition-colors disabled:opacity-50">
        {signingOut ? "Signing out..." : "Sign Out All Devices"}
      </button>
    </div>
  );
}
