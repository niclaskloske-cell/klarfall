import type { Metadata } from "next";
import { HelpCenter } from "@/components/help/help-center";

export const metadata: Metadata = { title: "Hilfe", description: "Antworten zu Fällen, Verträgen, dem KI-Assistenten, Tarifen und deinem Konto." };

export default function Page() {
  return <HelpCenter />;
}
