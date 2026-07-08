/**
 * Send a formatted Telegram message via the Bot API.
 * Fire-and-forget — never blocks the main flow.
 */

const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHAT_ID = process.env.TELEGRAM_CHAT_ID;

type AlertEvent =
  | { type: "new_client"; name: string; company?: string; email?: string }
  | { type: "payment_received"; client: string; invoice: string; amount: string }
  | { type: "ticket_created"; subject: string; category: string; priority: string; client?: string }
  | { type: "project_launched"; project: string; client: string }
  | { type: "contract_signed"; title: string; client: string }
  | { type: "invoice_sent"; invoice: string; client: string; amount: string }
  | { type: "custom"; title: string; message: string };

const EMOJIS: Record<string, string> = {
  new_client: "🆕",
  payment_received: "💳",
  ticket_created: "🎫",
  project_launched: "🚀",
  contract_signed: "✍️",
  invoice_sent: "📄",
  custom: "📢",
};

function formatMessage(event: AlertEvent): string {
  const emoji = EMOJIS[event.type] || "📌";
  const time = new Date().toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const line = "━━━━━━━━━━━━━━━━";

  switch (event.type) {
    case "new_client":
      return `${emoji} *New Client*\n${line}\nName: ${event.name}${event.company ? `\nCompany: ${event.company}` : ""}${event.email ? `\nEmail: ${event.email}` : ""}\n${line}\n${time}`;

    case "payment_received":
      return `${emoji} *Payment Received*\n${line}\nClient: ${event.client}\nInvoice: ${event.invoice}\nAmount: ${event.amount}\n${line}\n${time}`;

    case "ticket_created":
      return `${emoji} *New Support Ticket*\n${line}\nSubject: ${event.subject}\nCategory: ${event.category}\nPriority: ${event.priority}${event.client ? `\nClient: ${event.client}` : ""}\n${line}\n${time}`;

    case "project_launched":
      return `${emoji} *Project Launched*\n${line}\nProject: ${event.project}\nClient: ${event.client}\n${line}\n${time}`;

    case "contract_signed":
      return `${emoji} *Contract Signed*\n${line}\nContract: ${event.title}\nClient: ${event.client}\n${line}\n${time}`;

    case "invoice_sent":
      return `${emoji} *Invoice Sent*\n${line}\nInvoice: ${event.invoice}\nClient: ${event.client}\nAmount: ${event.amount}\n${line}\n${time}`;

    case "custom":
      return `${emoji} *${event.title}*\n${line}\n${event.message}\n${line}\n${time}`;
  }
}

export async function sendTelegramAlert(event: AlertEvent): Promise<void> {
  if (!TOKEN || !CHAT_ID) return;

  try {
    await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: CHAT_ID,
        text: formatMessage(event),
        parse_mode: "Markdown",
      }),
    });
  } catch (err) {
    console.error("[telegram] Failed to send alert:", err);
  }
}
