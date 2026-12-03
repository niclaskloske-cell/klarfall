import type { Metadata } from "next";
import { FamilySettings } from "@/components/settings/family-settings";

export const metadata: Metadata = { title: "Familie · Einstellungen" };

export default function Page() {
  return <FamilySettings />;
}
