import type { Metadata } from "next";
import { Suspense } from "react";
import { DocumentsView } from "@/components/documents/documents-view";
import { PageSkeleton } from "@/components/states/states";

export const metadata: Metadata = { title: "Dokumente" };

export default function DocumentsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DocumentsView />
    </Suspense>
  );
}
