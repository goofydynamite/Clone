import PageHeading from "@/components/admin-dashboard/PageHeading";
import TelegramSettings from "./TelegramSettings";

export const dynamic = "force-dynamic";

const isConfigured = !!(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID);

export default function WebhooksPage() {
  return (
    <>
      <PageHeading title="Telegram Alerts" subtitle="Real-time notifications on your phone" />
      <TelegramSettings configured={isConfigured} />
    </>
  );
}
