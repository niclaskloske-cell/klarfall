import type { Metadata } from "next";
import { NotificationSettings } from "@/components/settings/notification-settings";

export const metadata: Metadata = { title: "Benachrichtigungen · Einstellungen" };

export default function Page() {
  return <NotificationSettings />;
}
