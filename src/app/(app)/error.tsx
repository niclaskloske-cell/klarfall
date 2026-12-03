"use client";

import { ErrorPage } from "@/components/states/error-page";

/** Fehler innerhalb der App: Navigation bleibt sichtbar. */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorPage error={error} reset={reset} compact />;
}
