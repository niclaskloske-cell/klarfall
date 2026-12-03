"use client";

import { ArrowRight, BookOpen, CircleHelp, FileText, LogOut, Scale, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import { toast } from "sonner";
import { UsageMeters } from "@/components/billing/usage-meters";
import { PageSkeleton } from "@/components/states/states";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { BADGES } from "@/config/badges";
import { PLANS } from "@/config/plans";
import { SETTINGS_NAV } from "@/config/settings-nav";
import { APP_VERSION, SITE } from "@/config/site";
import { signOut } from "@/lib/auth";
import { BILLING_COPY, useBillingChannel } from "@/lib/billing";
import { formatCurrency, formatDate } from "@/lib/format";
import { nextBillingDate } from "@/lib/store/actions";
import { useAppState } from "@/lib/store/store";
import { emitUiEvent } from "@/lib/store/ui-events";
import { LinkRow, SettingsPage, SettingsSection, ValueRow } from "./settings-shell";

const PLATFORM_LABEL = { web: "Web", appstore: "iOS-App", playstore: "Android-App" } as const;

export function SettingsOverview() {
  const state = useAppState();
  const router = useRouter();
  const channel = useBillingChannel();
  const taps = useRef<number[]>([]);
  if (!state) return <PageSkeleton rows={2} />;

  const { profile } = state;
  const plan = PLANS[profile.plan];
  const fullName = `${profile.firstName} ${profile.lastName}`.trim();
  const unlocked = Object.keys(state.badges).length;
  const billing = formatDate(nextBillingDate(state).toISOString());
  const planStatus = profile.pendingPlan
    ? `Wechsel zu ${PLANS[profile.pendingPlan].name} am ${billing}`
    : plan.priceMonthly
      ? `Verlängert sich am ${billing}`
      : "Kostenlos, ohne Laufzeit";

  // Version kopieren – und wer siebenmal tippt, bekommt eine kleine Überraschung.
  const onVersion = async (e: React.MouseEvent) => {
    const now = Date.now();
    taps.current = [...taps.current.filter((t) => now - t < 2500), now];
    if (taps.current.length >= 7) {
      taps.current = [];
      emitUiEvent({ type: "confetti", origin: { x: e.clientX, y: e.clientY } });
      toast("Entwicklermodus? Gibt’s hier nicht.", { description: "Aber Klarheit – die gibt’s gratis. Danke fürs Ausprobieren!" });
      return;
    }
    if (taps.current.length > 1) return;
    try {
      await navigator.clipboard.writeText(`KLARFALL ${APP_VERSION} (${PLATFORM_LABEL[channel]})`);
      toast.success("Version kopiert", { description: "Praktisch, falls du uns einen Fehler meldest." });
    } catch {
      /* Zwischenablage nicht verfügbar */
    }
  };

  return (
    <SettingsPage root title="Einstellungen" description="Änderungen werden automatisch gespeichert.">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2">
        <Link
          href="/einstellungen/profil/"
          className="surface group flex flex-col gap-4 rounded-3xl p-5 outline-none transition-shadow hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/40"
        >
          <span className="flex items-center gap-3.5">
            <Avatar name={fullName || profile.email} hue={profile.avatarHue} className="size-12 text-base" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{fullName || "Ohne Namen"}</span>
              <span className="block truncate text-sm text-muted-foreground">{profile.email}</span>
            </span>
          </span>
          <span className="mt-auto flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              <span className="font-semibold text-foreground tabular-nums">{unlocked}</span> von {Object.keys(BADGES).length} Abzeichen entdeckt
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-brand-strong">
              Profil <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </span>
        </Link>

        <Link
          href="/einstellungen/abonnement/"
          className="surface group flex flex-col gap-4 rounded-3xl p-5 outline-none transition-shadow hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/40"
        >
          <span className="flex items-start justify-between gap-3">
            <span>
              <span className="block text-[13px] text-muted-foreground">Dein Tarif</span>
              <span className="mt-0.5 flex items-baseline gap-2">
                <span className="text-lg font-semibold tracking-tight">{plan.name}</span>
                <span className="text-sm text-muted-foreground tabular-nums">{plan.priceMonthly ? `${formatCurrency(plan.priceMonthly)} / Monat` : "0 €"}</span>
              </span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{planStatus}</span>
            </span>
            <span className="inline-flex items-center gap-1 text-sm font-medium text-brand-strong">
              Verwalten <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </span>
          <UsageMeters state={state} only={["activeCases", "letters"]} className="space-y-3" />
        </Link>
      </div>

      <SettingsSection title="Alle Einstellungen" className="lg:hidden">
        {SETTINGS_NAV.slice(1).map((item) => (
          <LinkRow key={item.href} href={item.href} icon={item.icon} title={item.label} description={item.description} />
        ))}
      </SettingsSection>

      <SettingsSection title="Hilfe & Rechtliches">
        <LinkRow href="/hilfe/" icon={CircleHelp} title="Hilfe-Center" description="Antworten, Anleitungen und Kontakt" />
        <LinkRow href="/datenschutz/" icon={ShieldCheck} title="Datenschutzerklärung" />
        <LinkRow href="/nutzungsbedingungen/" icon={FileText} title="Nutzungsbedingungen" />
        <LinkRow href="/impressum/" icon={BookOpen} title="Impressum" />
      </SettingsSection>

      <SettingsSection
        title="Über KLARFALL"
        footer={
          <span className="inline-flex items-start gap-1.5">
            <Scale className="mt-0.5 size-3.5 shrink-0" />
            KLARFALL bietet allgemeine Informationen und Hilfe beim Organisieren – keine Rechtsberatung im Einzelfall.
          </span>
        }
      >
        <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm sm:px-5">
          <span className="text-muted-foreground">Version</span>
          <button
            type="button"
            onClick={onVersion}
            aria-label={`Version ${APP_VERSION} kopieren`}
            className="rounded-md font-medium tabular-nums outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
          >
            {APP_VERSION}
          </button>
        </div>
        <ValueRow label="Plattform" value={PLATFORM_LABEL[channel]} />
        <ValueRow label="Datenspeicherung" value={SITE.demoMode ? "Nur auf diesem Gerät (Demo)" : "In deinem KLARFALL-Konto"} />
        <ValueRow label="Abrechnung" value={BILLING_COPY[channel].provider} />
      </SettingsSection>

      <Button
        variant="outline"
        size="lg"
        className="w-full sm:w-auto"
        onClick={async () => {
          await signOut();
          router.push("/login/?abgemeldet=1");
        }}
      >
        <LogOut /> Abmelden
      </Button>
    </SettingsPage>
  );
}
