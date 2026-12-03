"use client";

import { Home, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

/** Gemeinsame Fehleransicht für error.tsx-Grenzen – ruhig, ohne Fachjargon. */
export function ErrorPage({ error, reset, compact }: { error: Error & { digest?: string }; reset: () => void; compact?: boolean }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className={compact ? "grid place-items-center py-16" : "grid min-h-dvh place-items-center px-5 pt-safe pb-safe"}>
      <div role="alert" className="grid max-w-sm justify-items-center gap-4 text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-destructive-soft">
          <RefreshCw className="size-6 text-destructive-strong" />
        </span>
        <h1 className="text-xl font-semibold tracking-tight">Da hat etwas nicht geklappt</h1>
        <p className="text-sm text-muted-foreground">
          Deine Daten sind sicher. Versuch es bitte noch einmal – meist reicht das schon.
          {error.digest && <span className="mt-2 block font-mono text-xs">Fehlercode: {error.digest}</span>}
        </p>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <Button onClick={reset} size="lg">
            <RefreshCw /> Erneut versuchen
          </Button>
          <Button variant="outline" size="lg" asChild>
            <Link href="/uebersicht/">
              <Home /> Zur Übersicht
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
