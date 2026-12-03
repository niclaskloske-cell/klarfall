import type { Metadata } from "next";
import { NotFoundView } from "@/components/easter-eggs/not-found-view";

export const metadata: Metadata = { title: "Seite nicht gefunden" };

export default function NotFound() {
  return <NotFoundView />;
}
