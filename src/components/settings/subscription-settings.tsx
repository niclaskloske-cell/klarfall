"use client";

import { ArrowLeftRight, CalendarClock, ExternalLink, FlaskConical, Receipt, RotateCcw, Users } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { CancelSubscriptionDialog } from "@/components/billing/cancel-subscription-dialog";
import { PlanChangeDialog } from "@/components/billing/plan-change-dialog";
import { UsageMeters, usageResetDate } from "@/components/billing/usage-meters";
import { PageSkeleton } from "@/components/states/states";
import { Button } from "@/components/ui/button";
import { PLANS } from "@/config/plans";
import { SITE } from "@/config/site";
import { BILLING_COPY, MANAGE_SUBSCRIPTION_URL, restorePurchases, useBillingChannel } from "@/lib/billing";
import { formatCurrency, formatDate } from "@/lib/format";
import { can } from "@/lib/permissions";
import { applyPendingPlanNow, cancelPendingPlanChange, changePlan, nextBillingDate } from "@/lib/store/actions";
import { useAppState } from "@/lib/store/store";
import { cn } from "@/lib/utils";
import { LinkRow, SettingRow, SettingsPage, SettingsSection } from "./settings-shell";

export function SubscriptionSettings() {
  const state = useAppState();
  const channel = useBillingChannel();
  const [changeOpen, setChangeOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [restoring, setRestoring] = useState(false);
  if (!state) return <PageSkeleton rows={2} />;

  const { profile } = state;
  const plan = PLANS[profile.plan];
  const pending = profile.pendingPlan;
  const paid = plan.priceMonthly > 0;
  const billing = formatDate(nextBillingDate(state).toISOString());
  const copy = BILLING_COPY[channel];
  const manageUrl = MANAGE_SUBSCRIPTION_URL[channel];
  const mayManage = can(profile, "subscription:manage");

  const status = pending
    ? pending === "free"
      ? { label: `Gekündigt zum ${billing}`, tone: "bg-warning-soft text-warning-strong" }
      : { label: `Wechsel zu ${PLANS[pending].name} am ${billing}`, tone: "bg-brand-soft text-brand-strong" }
    : { label: "Aktiv", tone: "bg-success-soft text-success-strong" };

  const undoPending = () => {
    cancelPendingPlanChange();
    toast.success(pending === "free" ? "Kündigung zurückgenommen" : "Wechsel zurückgenommen", { description: `Du bleibst bei ${plan.name}.` });
  };

  const restore = async () => {
    setRestoring(true);
    const res = await restorePurchases();
    setRestoring(false);
    if (res.restored) {
      changePlan(res.restored);
      toast.success(`${PLANS[res.restored].name} wiederhergestellt`);
    } else toast("Keine früheren Käufe gefunden", { description: res.demo ? "Demo-Modus: Es ist kein Store angebunden." : undefined });
  };

  return (
    <SettingsPage title="Abonnement" description="Tarif, Nutzung und Abrechnung – transparent an einem Ort.">
      <section aria-label="Dein Tarif" className="surface overflow-hidden rounded-3xl">
        <div className="relative p-5 sm:p-6">
          <div aria-hidden className={cn("absolute inset-x-0 top-0 h-1", plan.highlight ? "bg-gradient-brand" : "bg-brand/40")} />
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[13px] text-muted-foreground">Dein Tarif</p>
            <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", status.tone)}>{status.label}</span>
          </div>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="text-[28px] font-semibold tracking-tight">{plan.name}</h2>
            <p className="text-sm text-muted-foreground tabular-nums">{paid ? `${formatCurrency(plan.priceMonthly)} / Monat inkl. MwSt.` : "kostenlos"}</p>
          </div>

          <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-xs text-muted-foreground">Aktiv seit</dt>
              <dd className="mt-0.5 font-medium">{formatDate(profile.planSince)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{pending ? "Wechsel am" : paid ? "Nächste Abrechnung" : "Abrechnung"}</dt>
              <dd className="mt-0.5 font-medium">{pending || paid ? billing : "keine"}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Laufzeit</dt>
              <dd className="mt-0.5 font-medium">{paid ? "monatlich kündbar" : "unbefristet"}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Abrechnung über</dt>
              <dd className="mt-0.5 font-medium">{paid ? (channel === "web" ? "Zahlungsdienstleister" : copy.provider) : "—"}</dd>
            </div>
          </dl>

          {pending && (
            <div className="mt-5 flex flex-col gap-3 rounded-2xl bg-surface-2 p-4 text-sm sm:flex-row sm:items-center">
              <CalendarClock className="size-5 shrink-0 text-brand-strong" />
              <p className="flex-1">
                Ab dem <strong className="font-semibold">{billing}</strong> gilt {PLANS[pending].name}. Bis dahin nutzt du alle Leistungen von {plan.name}.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={undoPending}>
                  <RotateCcw /> {pending === "free" ? "Kündigung zurücknehmen" : "Zurücknehmen"}
                </Button>
                {SITE.demoMode && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      applyPendingPlanNow();
                      toast("Wechsel angewendet", { description: "Demo: So sieht es nach dem Stichtag aus." });
                    }}
                  >
                    <FlaskConical /> Stichtag simulieren
                  </Button>
                )}
              </div>
            </div>
          )}

          {mayManage && (
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <Button onClick={() => setChangeOpen(true)}>
                <ArrowLeftRight /> Tarif wechseln
              </Button>
              <Button variant="outline" asChild>
                <Link href="/tarife/">Tarife vergleichen</Link>
              </Button>
            </div>
          )}
        </div>
      </section>

      <SettingsSection
        title="Nutzung in diesem Monat"
        footer={`Analysen und KI-Schreiben setzen sich am ${formatDate(usageResetDate(state).toISOString())} zurück. Aktive Fälle und Speicher zählen laufend.`}
        bare
      >
        <div className="surface rounded-3xl p-5">
          <UsageMeters state={state} />
        </div>
      </SettingsSection>

      <SettingsSection title="Zahlung & Rechnungen">
        {channel === "web" ? (
          <>
            <SettingRow
              title="Zahlungsmethode"
              description={
                SITE.demoMode
                  ? "Im Demo-Modus ist keine Zahlungsmethode hinterlegt und es wird nichts abgebucht."
                  : "Karte, SEPA-Lastschrift oder PayPal – sicher beim Zahlungsdienstleister gespeichert."
              }
            />
            <SettingRow
              title={
                <span className="inline-flex items-center gap-2">
                  <Receipt className="size-4 text-muted-foreground" /> Rechnungen
                </span>
              }
              description={
                SITE.demoMode
                  ? "Ohne echte Zahlungen entstehen keine Rechnungen. Produktiv findest du hier jede Rechnung als PDF."
                  : "Noch keine Rechnungen vorhanden."
              }
            />
          </>
        ) : (
          <>
            <SettingRow
              title={`Abrechnung über ${copy.provider}`}
              description={copy.manageHint}
              control={
                manageUrl && (
                  <Button variant="outline" size="sm" asChild>
                    <a href={manageUrl}>
                      Verwalten <ExternalLink />
                    </a>
                  </Button>
                )
              }
            />
            <SettingRow
              title="Käufe wiederherstellen"
              description="Nach einer Neuinstallation oder auf einem neuen Gerät."
              control={
                <Button variant="outline" size="sm" onClick={restore} disabled={restoring}>
                  <RotateCcw className={cn(restoring && "animate-spin")} /> Wiederherstellen
                </Button>
              }
            />
          </>
        )}
      </SettingsSection>

      {plan.limits.familySeats > 0 && (
        <SettingsSection title="Familie">
          <LinkRow
            href="/einstellungen/familie/"
            icon={Users}
            title="Familienfreigabe"
            description={`${profile.family.length} von ${plan.limits.familySeats - 1} Einladungen genutzt`}
          />
        </SettingsSection>
      )}

      {paid && mayManage && (
        <SettingsSection title="Kündigung" id="kuendigen">
          {pending === "free" ? (
            <SettingRow
              title={`Gekündigt zum ${billing}`}
              description="Du hast es dir anders überlegt? Dann läuft dein Abo einfach weiter."
              control={
                <Button variant="outline" size="sm" onClick={undoPending}>
                  <RotateCcw /> Zurücknehmen
                </Button>
              }
            />
          ) : (
            <SettingRow
              title="Abo kündigen"
              description={`Jederzeit zum Ende des laufenden Abrechnungsmonats möglich – also zum ${billing}. Deine Daten bleiben im Free-Tarif erhalten.`}
              control={
                channel === "web" ? (
                  <Button variant="outline" size="sm" onClick={() => setCancelOpen(true)}>
                    Abo kündigen
                  </Button>
                ) : (
                  manageUrl && (
                    <Button variant="outline" size="sm" asChild>
                      <a href={manageUrl}>
                        {copy.cancelLabel} <ExternalLink />
                      </a>
                    </Button>
                  )
                )
              }
            />
          )}
        </SettingsSection>
      )}

      {!mayManage && (
        <p className="rounded-2xl bg-surface-2 p-4 text-sm text-muted-foreground">
          Du nutzt KLARFALL über eine Familienfreigabe. Tarif und Abrechnung verwaltet die Person, die dich eingeladen hat.
        </p>
      )}

      <PlanChangeDialog open={changeOpen} onOpenChange={setChangeOpen} />
      <CancelSubscriptionDialog open={cancelOpen} onOpenChange={setCancelOpen} />
    </SettingsPage>
  );
}
