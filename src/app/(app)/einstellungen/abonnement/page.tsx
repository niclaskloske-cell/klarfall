import type { Metadata } from "next";
import { SubscriptionSettings } from "@/components/settings/subscription-settings";

export const metadata: Metadata = { title: "Abonnement · Einstellungen" };

export default function Page() {
  return <SubscriptionSettings />;
}
