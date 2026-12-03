import type { Metadata } from "next";
import { NotificationCenter } from "@/components/notifications/notification-center";

export const metadata: Metadata = { title: "Benachrichtigungen" };

export default function NotificationsPage() {
  return <NotificationCenter />;
}
