import type { Metadata } from "next";
import { Suspense } from "react";
import { CasesView } from "@/components/cases/cases-view";
import { PageSkeleton } from "@/components/states/states";

export const metadata: Metadata = { title: "Meine Fälle" };

export default function CasesPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CasesView />
    </Suspense>
  );
}
