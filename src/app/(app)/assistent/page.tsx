import type { Metadata } from "next";
import { Suspense } from "react";
import { AssistantView } from "@/components/assistant/assistant-view";
import { PageSkeleton } from "@/components/states/states";

export const metadata: Metadata = { title: "KI-Assistent" };

export default function AssistantPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={2} />}>
      <AssistantView />
    </Suspense>
  );
}
