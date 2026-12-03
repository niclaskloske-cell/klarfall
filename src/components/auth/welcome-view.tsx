"use client";

import { CalendarClock, PackageX, ReceiptText } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { LogoMark } from "@/components/brand/logo";
import { Splash } from "@/components/layout/auth-guard";
import { Button } from "@/components/ui/button";
import { SITE } from "@/config/site";
import { signInDemo } from "@/lib/auth";
import { BrandBackdrop, Notice, Spinner, useRedirectIfSignedIn } from "./auth-ui";

/** Rein illustrative Karten (aria-hidden) – zeigen, wie KLARFALL aussieht, nicht echte Ergebnisse. */
const CARDS = [
  { icon: PackageX, kind: "Reklamation", title: "Kopfhörer defekt", chip: "Schreiben bereit", tone: "bg-[#5b4dff]/25 text-[#c9c4ff]", rot: -3, x: "-7%", delay: 0 },
  { icon: CalendarClock, kind: "Handyvertrag", title: "Kündigungsfrist", chip: "in 9 Tagen", tone: "bg-[#f59e0b]/20 text-[#fcd28a]", rot: 2.5, x: "7%", delay: 0.8 },
  { icon: ReceiptText, kind: "Stromrechnung", title: "Abschlag prüfen", chip: "In Bearbeitung", tone: "bg-[#38d6ff]/20 text-[#a9f0ff]", rot: -1.5, x: "-3%", delay: 1.6 },
];

function Illustration() {
  return (
    <div aria-hidden className="relative mx-auto grid h-full w-full max-w-[330px] content-center gap-2.5 px-8 lg:scale-125">
      {CARDS.map((c, i) => (
        <motion.div
          key={c.kind}
          initial={{ opacity: 0, y: 24, rotate: c.rot, x: c.x }}
          animate={{ opacity: 1, y: [0, -6, 0], rotate: c.rot, x: c.x }}
          transition={{
            opacity: { duration: 0.5, delay: 0.15 + i * 0.12 },
            y: { duration: 6, repeat: Infinity, ease: "easeInOut", delay: c.delay },
          }}
          className="flex items-center gap-3 rounded-2xl bg-white/[0.08] p-3.5 shadow-[0_12px_40px_-12px_rgb(0_0_0/0.5)] ring-1 ring-white/15 backdrop-blur-md"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10">
            <c.icon className="size-5 text-white/90" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center justify-between gap-2">
              <span className="truncate text-[11px] text-white/60">{c.kind}</span>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${c.tone}`}>{c.chip}</span>
            </span>
            <span className="mt-0.5 block truncate text-sm font-semibold text-white">{c.title}</span>
          </span>
        </motion.div>
      ))}
    </div>
  );
}

export function WelcomeView() {
  const router = useRouter();
  const params = useSearchParams();
  const deleted = params.get("konto") === "geloescht";
  const [busy, setBusy] = useState(false);
  const session = useRedirectIfSignedIn(busy);

  if (session !== false) return <Splash />;

  const tryDemo = async () => {
    setBusy(true);
    await signInDemo();
    router.replace("/uebersicht/");
  };

  return (
    <div className="flex min-h-dvh flex-col bg-background lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <section
        aria-label="KLARFALL"
        className="relative isolate flex h-[clamp(270px,44dvh,440px)] shrink-0 flex-col overflow-hidden rounded-b-[32px] bg-gradient-ink pt-safe text-white lg:h-auto lg:min-h-dvh lg:rounded-none"
      >
        <BrandBackdrop />
        <div className="flex h-14 shrink-0 items-center gap-2.5 px-5 lg:px-12 lg:pt-6">
          <LogoMark className="size-8" />
          <span className="text-[15px] font-bold tracking-[0.08em]">KLARFALL</span>
        </div>
        <div className="min-h-0 flex-1 pb-6">
          <Illustration />
        </div>
      </section>

      <main id="inhalt" className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pt-7 pb-[max(1rem,env(safe-area-inset-bottom))] lg:justify-center lg:py-12">
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="text-[34px] leading-[1.08] font-semibold tracking-tight lg:text-5xl"
        >
          Deine Rechte.
          <br />
          <span className="text-brand-strong">Deine Klarheit.</span>
        </motion.h1>
        <p className="mt-3 text-[15px] text-muted-foreground lg:text-base">
          Reklamationen, Verträge, Kündigungen und Fristen an einem Ort – verständlich erklärt und mit KI-Unterstützung.
        </p>

        {deleted && <Notice tone="success" className="mt-5">Dein Konto und alle Daten wurden von diesem Gerät gelöscht.</Notice>}

        <div className="mt-auto grid gap-2.5 pt-8 lg:mt-10">
          <Button size="xl" variant="brand" asChild>
            <Link href="/registrieren/">Konto erstellen</Link>
          </Button>
          <Button size="xl" variant="outline" asChild>
            <Link href="/login/">Anmelden</Link>
          </Button>
          {SITE.demoMode && (
            <Button size="xl" variant="ghost" onClick={tryDemo} disabled={busy} className="text-muted-foreground">
              {busy && <Spinner />}
              Ohne Konto ausprobieren
            </Button>
          )}
        </div>

        <nav aria-label="Rechtliches" className="mt-4 flex justify-center gap-x-4 text-xs text-muted-foreground">
          <Link href="/datenschutz/" className="rounded py-2 underline-offset-4 hover:text-foreground hover:underline">
            Datenschutz
          </Link>
          <Link href="/nutzungsbedingungen/" className="rounded py-2 underline-offset-4 hover:text-foreground hover:underline">
            Nutzungsbedingungen
          </Link>
          <Link href="/impressum/" className="rounded py-2 underline-offset-4 hover:text-foreground hover:underline">
            Impressum
          </Link>
        </nav>
      </main>
    </div>
  );
}
