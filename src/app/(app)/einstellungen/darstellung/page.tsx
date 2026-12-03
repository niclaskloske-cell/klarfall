import type { Metadata } from "next";
import { AppearanceSettings } from "@/components/settings/appearance-settings";

export const metadata: Metadata = { title: "Darstellung · Einstellungen" };

export default function Page() {
  return <AppearanceSettings />;
}
