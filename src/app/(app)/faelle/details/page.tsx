import type { Metadata } from "next";
import { Suspense } from "react";
import { CaseDetail } from "@/components/cases/case-detail";
import { PageSkeleton } from "@/components/states/states";

export const metadata: Metadata = { title: "Fall" };

/**
 * Statischer Export: keine dynamischen Segmente – die Fall-ID kommt als
 * Query-Parameter (?id=…), damit die Seite auch in der nativen App läuft.
 */
export default function CaseDetailPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={2} />}>
      <CaseDetail />
    </Suspense>
  );
}
