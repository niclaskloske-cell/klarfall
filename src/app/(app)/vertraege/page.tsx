import type { Metadata } from "next";
import { Suspense } from "react";
import { ContractsView } from "@/components/contracts/contracts-view";
import { PageSkeleton } from "@/components/states/states";

export const metadata: Metadata = { title: "Verträge" };

export default function ContractsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ContractsView />
    </Suspense>
  );
}
