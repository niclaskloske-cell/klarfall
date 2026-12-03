"use client";

import { Check, ChevronLeft, Eye, EyeOff, FileCheck2, Info, ShieldCheck, TimerReset } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo, LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SITE } from "@/config/site";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";

/** Weiche, langsame Lichtflächen und Raster – dieselbe Sprache wie der Dashboard-Hero. */
export function BrandBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      <div className="absolute -top-24 -left-16 size-72 animate-aurora rounded-full bg-[#38d6ff]/25 blur-3xl" />
      <div className="absolute -right-10 -bottom-32 size-80 animate-aurora rounded-full bg-[#5b4dff]/35 blur-3xl [animation-delay:-6s]" />
      <div className="absolute top-1/3 right-1/4 size-40 animate-aurora rounded-full bg-[#496bff]/30 blur-3xl [animation-delay:-11s]" />
      <div
        className="absolute inset-0 opacity-[0.07] mask-radial"
        style={{
          backgroundImage: "linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />
    </div>
  );
}

const PROMISES = [
  { icon: FileCheck2, title: "Schreiben in Minuten", text: "Reklamation, Widerruf oder Kündigung – verständlich vorbereitet." },
  { icon: TimerReset, title: "Keine Frist verpassen", text: "Erinnerungen, bevor es teuer wird." },
  { icon: ShieldCheck, title: "Deine Daten bleiben deine", text: "Kein Verkauf, Export und Löschung jederzeit." },
];

/** Markenfläche neben dem Formular auf großen Bildschirmen. */
function BrandPanel() {
  return (
    <aside className="relative isolate hidden overflow-hidden bg-gradient-ink p-12 text-white lg:flex lg:flex-col">
      <BrandBackdrop />
      <Link href="/" className="inline-flex items-center gap-2.5 self-start rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-white/40">
        <LogoMark className="size-9" />
        <span className="text-[15px] font-bold tracking-[0.08em]">KLARFALL</span>
      </Link>
      <div className="my-auto max-w-md">
        <p className="text-[40px] leading-[1.05] font-semibold tracking-tight text-balance">
          Deine Rechte.
          <br />
          Deine Klarheit.
        </p>
        <ul className="mt-10 grid gap-6">
          {PROMISES.map((p) => (
            <li key={p.title} className="flex gap-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/15">
                <p.icon className="size-5 text-[#8af0ff]" />
              </span>
              <span>
                <span className="block font-medium">{p.title}</span>
                <span className="block text-sm text-white/70">{p.text}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <p className="text-xs text-white/55">KLARFALL unterstützt dich bei Verbraucherfragen und ersetzt keine Rechtsberatung.</p>
    </aside>
  );
}

/**
 * Rahmen für Anmelden, Registrieren und Passwort-Hilfe.
 * Mobil wie ein nativer Screen (Safe Areas, Zurück oben links),
 * ab lg zweispaltig mit Markenfläche.
 */
export function AuthScreen({
  title,
  description,
  back = "/",
  children,
  footer,
}: {
  title: string;
  description?: React.ReactNode;
  back?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <BrandPanel />
      <div className="flex min-h-dvh flex-col pt-safe pb-safe">
        <header className="grid h-14 shrink-0 grid-cols-[44px_1fr_44px] items-center px-2 sm:px-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href={back} aria-label="Zurück">
              <ChevronLeft className="size-6" />
            </Link>
          </Button>
          <Link href="/" className="justify-self-center rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 lg:hidden" aria-label="KLARFALL – Start">
            <Logo />
          </Link>
        </header>
        <main id="inhalt" tabIndex={-1} className="mx-auto flex w-full max-w-[400px] flex-1 flex-col px-5 pt-4 pb-6 outline-none sm:pt-10 lg:justify-center lg:pt-0">
          <h1 className="text-[28px] leading-tight font-semibold tracking-tight text-balance">{title}</h1>
          {description && <div className="mt-2 text-[15px] text-muted-foreground">{description}</div>}
          <div className="mt-7">{children}</div>
          {footer && <div className="mt-auto pt-8 text-center text-sm text-muted-foreground lg:mt-10">{footer}</div>}
        </main>
      </div>
    </div>
  );
}

/** Hinweisbox (Info/Erfolg) mit Icon – Farbe ist nie das einzige Signal. */
export function Notice({ children, tone = "info", className }: { children: React.ReactNode; tone?: "info" | "success"; className?: string }) {
  const Icon = tone === "success" ? Check : Info;
  return (
    <div
      role="status"
      className={cn(
        "flex items-start gap-2.5 rounded-2xl p-3.5 text-sm",
        tone === "success" ? "bg-success-soft text-foreground" : "bg-brand-soft text-foreground",
        className,
      )}
    >
      <Icon className={cn("mt-0.5 size-4 shrink-0", tone === "success" ? "text-success-strong" : "text-brand-strong")} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function DemoHint({ children }: { children: React.ReactNode }) {
  if (!SITE.demoMode) return null;
  return <p className="rounded-xl border border-dashed border-border-strong px-3 py-2.5 text-xs text-muted-foreground">{children}</p>;
}

/** Passwortfeld mit Anzeigen/Verbergen (WCAG 3.3.8: Einfügen und Anzeigen erlaubt). */
export function PasswordInput({ className, ...props }: React.ComponentProps<typeof Input>) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={visible ? "text" : "password"} autoCapitalize="none" autoCorrect="off" spellCheck={false} className={cn("pr-12", className)} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Passwort verbergen" : "Passwort anzeigen"}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-xl text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40"
      >
        {visible ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
      </button>
    </div>
  );
}

const PASSWORD_RULES: { label: string; test: (pw: string) => boolean }[] = [
  { label: "Mindestens 10 Zeichen", test: (pw) => pw.length >= 10 },
  { label: "Ein Großbuchstabe", test: (pw) => /[A-ZÄÖÜ]/.test(pw) },
  { label: "Ein Kleinbuchstabe", test: (pw) => /[a-zäöüß]/.test(pw) },
  { label: "Eine Ziffer", test: (pw) => /[0-9]/.test(pw) },
];

/** Live-Checkliste statt Rätselraten – jede Regel mit Symbol und Text. */
export function PasswordRules({ value, id }: { value: string; id?: string }) {
  return (
    <ul id={id} className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs" aria-label="Anforderungen an das Passwort">
      {PASSWORD_RULES.map((r) => {
        const ok = r.test(value);
        return (
          <li key={r.label} className={cn("flex items-center gap-1.5", ok ? "text-foreground" : "text-muted-foreground")}>
            <span
              className={cn(
                "grid size-4 shrink-0 place-items-center rounded-full border transition-colors",
                ok ? "border-success-strong bg-success-strong text-white" : "border-border-strong",
              )}
            >
              {ok && <Check className="size-2.5" strokeWidth={3.5} />}
            </span>
            {r.label}
            <span className="sr-only">{ok ? "(erfüllt)" : "(noch offen)"}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** Angemeldet? Dann direkt in die App – außer während eines laufenden Absendens. */
export function useRedirectIfSignedIn(paused: boolean, target = "/uebersicht/") {
  const session = useSession();
  const router = useRouter();
  useEffect(() => {
    if (session === true && !paused) router.replace(target);
  }, [session, paused, router, target]);
  return session;
}

export function Spinner() {
  return <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />;
}

/** Fokus auf das erste fehlerhafte Feld (WCAG 3.3.1). */
export function focusFirstInvalid(form: HTMLFormElement | null) {
  requestAnimationFrame(() => form?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
}
