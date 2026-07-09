"use client";

import { useState } from "react";
import { Send, CheckCircle, AlertCircle } from "lucide-react";

const EVENTS = [
  { emoji: "🆕", label: "New Client", desc: "When a new client is created" },
  { emoji: "💳", label: "Payment Received", desc: "When a payment is confirmed via Razorpay" },
  { emoji: "🎫", label: "New Ticket", desc: "When a client submits a support ticket" },
  { emoji: "🚀", label: "Project Launched", desc: "When a project status changes to launched" },
  { emoji: "✍️", label: "Contract Signed", desc: "When a client signs a contract" },
];

export default function TelegramSettings({ configured }: { configured: boolean }) {
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<"success" | "error" | null>(null);

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/telegram/test", { method: "POST" });
      setTestResult(res.ok ? "success" : "error");
    } catch {
      setTestResult("error");
    }
    setTesting(false);
  };

  return (
    <div className="max-w-xl">
      {/* Status */}
      <div className={`glass-card p-5 mb-8 border ${configured ? "border-emerald-500/20 bg-emerald-500/5" : "border-amber-500/20 bg-amber-500/5"}`}>
        <div className="flex items-center gap-3">
          {configured ? (
            <CheckCircle className="w-5 h-5 text-emerald-400" />
          ) : (
            <AlertCircle className="w-5 h-5 text-amber-400" />
          )}
          <div>
            <p className={`text-sm font-semibold ${configured ? "text-emerald-400" : "text-amber-400"}`}>
              {configured ? "Telegram Connected" : "Not Configured"}
            </p>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              {configured
                ? "Your bot is active and sending alerts."
                : "Add TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID to your environment variables."}
            </p>
          </div>
        </div>
      </div>

      {/* Events */}
      <div className="mb-8">
        <p className="eyebrow mb-4">Active Events</p>
        <div className="flex flex-col">
          {EVENTS.map((evt) => (
            <div key={evt.label} className="flex items-center gap-4 py-4 border-t border-[var(--line)]">
              <span className="text-xl">{evt.emoji}</span>
              <div className="flex-1">
                <p className="text-sm font-medium">{evt.label}</p>
                <p className="text-xs text-[var(--muted)] mt-0.5">{evt.desc}</p>
              </div>
              <span className={`text-[9px] font-mono uppercase px-2 py-1 rounded ${configured ? "bg-emerald-500/10 text-emerald-400" : "bg-[var(--bg-alt)] text-[var(--muted)]"}`}>
                {configured ? "Active" : "Inactive"}
              </span>
            </div>
          ))}
          <div className="border-t border-[var(--line)]" />
        </div>
      </div>

      {/* Test */}
      {configured && (
        <div className="mb-8">
          <button onClick={handleTest} disabled={testing}
            className="btn-accent flex items-center gap-2 disabled:opacity-50">
            <Send className="w-4 h-4" />
            {testing ? "Sending..." : "Send Test Alert"}
          </button>
          {testResult === "success" && (
            <p className="text-emerald-400 text-sm mt-3">Test alert sent! Check your Telegram.</p>
          )}
          {testResult === "error" && (
            <p className="text-red-400 text-sm mt-3">Failed to send. Check your bot token and chat ID.</p>
          )}
        </div>
      )}

      {/* Setup guide */}
      <div className="mb-8">
        <p className="eyebrow mb-4">Setup Guide</p>
        <div className="space-y-4 text-sm text-[var(--muted)] leading-relaxed">
          <div className="flex gap-3">
            <span className="text-[var(--accent)] font-mono font-bold shrink-0">1.</span>
            <p>Message <strong className="text-[var(--fg)]">@BotFather</strong> on Telegram and send <code className="text-[var(--accent)]">/newbot</code></p>
          </div>
          <div className="flex gap-3">
            <span className="text-[var(--accent)] font-mono font-bold shrink-0">2.</span>
            <p>Copy the bot token and add it as <code className="text-[var(--accent)]">TELEGRAM_BOT_TOKEN</code> in your environment variables</p>
          </div>
          <div className="flex gap-3">
            <span className="text-[var(--accent)] font-mono font-bold shrink-0">3.</span>
            <p>Message your bot, then visit <code className="text-[var(--accent)]">api.telegram.org/bot&lt;TOKEN&gt;/getUpdates</code> to get your chat ID</p>
          </div>
          <div className="flex gap-3">
            <span className="text-[var(--accent)] font-mono font-bold shrink-0">4.</span>
            <p>Add the chat ID as <code className="text-[var(--accent)]">TELEGRAM_CHAT_ID</code> in your environment variables</p>
          </div>
        </div>
      </div>

      {/* Message preview */}
      <div>
        <p className="eyebrow mb-4">Message Format</p>
        <div className="glass-card p-4 font-mono text-xs leading-relaxed text-[var(--muted)]">
          <p>💳 <strong className="text-[var(--fg)]">Payment Received</strong></p>
          <p className="text-[var(--line)]">━━━━━━━━━━━━━━━━</p>
          <p>Client: John Doe</p>
          <p>Invoice: INV-001</p>
          <p>Amount: ₹75,003</p>
          <p className="text-[var(--line)]">━━━━━━━━━━━━━━━━</p>
          <p>24 Apr 2026, 10:30 AM</p>
        </div>
      </div>
    </div>
  );
}
