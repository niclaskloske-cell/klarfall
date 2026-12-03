import type { Metadata } from "next";
import { LegalArticle } from "@/components/legal/legal-article";

export const metadata: Metadata = { title: "Impressum" };

export default function Page() {
  return <LegalArticle doc="impressum" />;
}
