"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Zurück wie in einer nativen App; ohne Verlauf (Direktaufruf) zum Fallback. */
export function BackButton({ fallback = "/", label = "Zurück" }: { fallback?: string; label?: string }) {
  const router = useRouter();
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      onClick={() => {
        if (window.history.length > 1) router.back();
        else router.push(fallback);
      }}
    >
      <ChevronLeft className="size-6" />
    </Button>
  );
}

/**
 * Eigenständige Seite außerhalb der App-Navigation (Hilfe, Rechtliches):
 * fixierte Kopfzeile mit Zurück, Inhalt in Lesebreite, Safe Areas.
 */
export function PublicPage({
  title,
  eyebrow,
  description,
  children,
  wide,
  fallback = "/",
}: {
  title: string;
  eyebrow?: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  wide?: boolean;
  fallback?: string;
}) {
  return (
    <div className="min-h-dvh pb-safe">
      <header className="sticky top-0 z-20 border-b border-border/70 bg-background/85 pt-safe backdrop-blur-xl">
        <div className={cn("mx-auto grid h-14 grid-cols-[44px_1fr_44px] items-center px-2 sm:px-4", wide ? "max-w-4xl" : "max-w-3xl")}>
          <BackButton fallback={fallback} />
          <Link href="/" aria-label="KLARFALL – Start" className="justify-self-center rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40">
            <Logo />
          </Link>
        </div>
      </header>
      <main id="inhalt" tabIndex={-1} className={cn("mx-auto px-5 pt-8 pb-16 outline-none sm:px-8 sm:pt-12", wide ? "max-w-4xl" : "max-w-2xl")}>
        {eyebrow && <p className="mb-1.5 text-[13px] font-medium text-brand-strong">{eyebrow}</p>}
        <h1 className="text-[30px] leading-tight font-semibold tracking-tight text-balance sm:text-4xl">{title}</h1>
        {description && <div className="mt-3 text-[15px] text-muted-foreground sm:text-base">{description}</div>}
        <div className="mt-8">{children}</div>
      </main>
    </div>
  );
}
