import type { Metadata } from "next";
import { PrivacySettings } from "@/components/settings/privacy-settings";

export const metadata: Metadata = { title: "Datenschutz & Daten · Einstellungen" };

export default function Page() {
  return <PrivacySettings />;
}
