"use client";

import { ArrowRight, LifeBuoy } from "lucide-react";
import Link from "next/link";
import { LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/session";
import { NotFoundGame } from "./not-found-game";

export function NotFoundView() {
  const session = useSession();
  return (
    <main id="inhalt" className="mx-auto grid min-h-dvh w-full max-w-lg content-center gap-8 px-5 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      <div>
        <div className="flex items-center gap-3">
          <LogoMark className="size-10" />
          <span className="text-5xl font-semibold tracking-tight tabular-nums text-muted-foreground/40" aria-hidden>
            404
          </span>
        </div>
        <h1 className="mt-6 text-[28px] leading-tight font-semibold tracking-tight text-balance">Diese Seite gibt es nicht</h1>
        <p className="mt-2 text-[15px] text-muted-foreground">
          Vielleicht wurde sie verschoben, oder der Link war nicht ganz klar. Ausgerechnet bei uns – wissen wir.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <Button size="lg" variant="brand" asChild>
            <Link href={session ? "/uebersicht/" : "/"}>
              {session ? "Zur Übersicht" : "Zur Startseite"} <ArrowRight />
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/hilfe/">
              <LifeBuoy /> Hilfe-Center
            </Link>
          </Button>
        </div>
      </div>
      <NotFoundGame />
    </main>
  );
}
