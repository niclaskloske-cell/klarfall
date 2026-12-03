"use client";

import { ArrowRight, Check, CircleAlert, CreditCard, FlaskConical, Lock, RotateCcw } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PLAN_ORDER, PLANS, planRank } from "@/config/plans";
import { SITE } from "@/config/site";
import { BILLING_COPY, purchasePlan, restorePurchases, useBillingChannel } from "@/lib/billing";
import { formatCurrency, formatDate } from "@/lib/format";
import { countActiveCases } from "@/lib/permissions";
import { changePlan, nextBillingDate } from "@/lib/store/actions";
import { useAppState } from "@/lib/store/store";
import { emitUiEvent } from "@/lib/store/ui-events";
import { cn } from "@/lib/utils";
import type { PlanId } from "@/types/domain";

type Step = "choose" | "confirm" | "done";

export function PlanChangeDialog({
  open,
  onOpenChange,
  initialPlan,
  reason,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialPlan?: PlanId;
  reason?: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        {open && <Flow key={`${initialPlan}-${reason}`} initialPlan={initialPlan} reason={reason} onClose={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function Flow({ initialPlan, reason, onClose }: { initialPlan?: PlanId; reason?: string; onClose: () => void }) {
  const state = useAppState();
  const current = state?.profile.plan ?? "free";
  const [selected, setSelected] = useState<PlanId>(
    initialPlan ?? (PLAN_ORDER.find((p) => planRank(p) > planRank(current)) ?? "pro"),
  );
  const [step, setStep] = useState<Step>(initialPlan && initialPlan !== current ? "confirm" : "choose");
  const [result, setResult] = useState<"upgraded" | "scheduled" | "unchanged">();
  const [busy, setBusy] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const channel = useBillingChannel();
  if (!state) return null;

  const isUpgrade = planRank(selected) > planRank(current);
  const target = PLANS[selected];
  const billing = nextBillingDate(state);
  const activeCases = countActiveCases(state);
  const caseLimit = target.limits.activeCases;

  const confirm = async (e: React.MouseEvent) => {
    const origin = { x: e.clientX, y: e.clientY };
    setBusy(true);
    if (isUpgrade && target.priceMonthly > 0) {
      // Kauf über den Kanal der Plattform (Web: Zahlungsdienstleister, iOS: StoreKit, Android: Play Billing)
      const purchase = await purchasePlan(selected).catch(() => ({ ok: false, demo: false, cancelled: false }));
      if (!purchase.ok) {
        setBusy(false);
        if (!purchase.cancelled) toast.error("Der Kauf konnte nicht abgeschlossen werden", { description: "Es wurde nichts abgebucht. Bitte versuche es erneut." });
        return;
      }
    } else {
      await new Promise((r) => setTimeout(r, 500));
    }
    const res = changePlan(selected);
    setResult(res);
    setBusy(false);
    setStep("done");
    if (res === "upgraded") emitUiEvent({ type: "confetti", origin });
  };

  const restore = async () => {
    setRestoring(true);
    const res = await restorePurchases();
    setRestoring(false);
    if (res.restored) {
      changePlan(res.restored);
      toast.success(`${PLANS[res.restored].name} wiederhergestellt`);
    } else {
      toast("Keine früheren Käufe gefunden", { description: res.demo ? "Demo-Modus: Es ist kein Store angebunden." : undefined });
    }
  };

  return (
    <AnimatePresence mode="wait" initial={false}>
      {step === "choose" && (
        <motion.div key="choose" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="grid gap-5">
          <DialogHeader>
            <DialogTitle>{reason ? "Limit erreicht" : "Tarif wechseln"}</DialogTitle>
            <DialogDescription>
              Du nutzt aktuell <strong className="font-medium text-foreground">{PLANS[current].name}</strong>. Wähle in Ruhe – du kannst monatlich wechseln oder kündigen.
            </DialogDescription>
          </DialogHeader>
          {reason && (
            <div className="flex gap-3 rounded-2xl bg-warning-soft p-3.5 text-sm">
              <CircleAlert className="mt-0.5 size-4 shrink-0 text-warning-strong" />
              <p className="text-foreground/90">{reason}</p>
            </div>
          )}
          <div role="radiogroup" aria-label="Tarif" className="grid gap-2">
            {PLAN_ORDER.filter((p) => p !== current).map((id) => {
              const plan = PLANS[id];
              const active = selected === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSelected(id)}
                  className={cn(
                    "flex items-center gap-4 rounded-2xl border p-4 text-left transition-all outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40",
                    active ? "border-brand bg-brand-soft/50 shadow-glow" : "border-border hover:border-border-strong",
                  )}
                >
                  <span className={cn("grid size-5 shrink-0 place-items-center rounded-full border-2", active ? "border-brand-strong" : "border-border-strong")}>
                    {active && <span className="size-2.5 rounded-full bg-brand-strong" />}
                  </span>
                  <span className="flex-1">
                    <span className="flex items-center gap-2 text-sm font-semibold">
                      {plan.name}
                      {plan.highlight && <span className="rounded-md bg-gradient-brand px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-white uppercase">Familie</span>}
                    </span>
                    <span className="block text-xs text-muted-foreground">{plan.features.slice(0, 3).join(" · ")}</span>
                  </span>
                  <span className="text-right">
                    <span className="block text-sm font-semibold tabular-nums">{plan.priceMonthly ? formatCurrency(plan.priceMonthly) : "0 €"}</span>
                    <span className="block text-[11px] text-muted-foreground">pro Monat</span>
                  </span>
                </button>
              );
            })}
          </div>
          {reason && (
            <p className="text-xs text-muted-foreground">
              Lieber nicht wechseln? Du kannst auch{" "}
              <Link href="/faelle/?ansicht=aktiv" onClick={onClose} className="font-medium text-brand-strong hover:underline">
                erledigte Fälle abschließen
              </Link>{" "}
              oder bis zum Monatsanfang warten – dann setzen sich die Kontingente zurück.
            </p>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {channel !== "web" && (
              <Button variant="ghost" onClick={restore} disabled={restoring} className="sm:mr-auto">
                <RotateCcw className={cn(restoring && "animate-spin")} /> Käufe wiederherstellen
              </Button>
            )}
            <Button variant="ghost" onClick={onClose}>
              Später
            </Button>
            <Button onClick={() => setStep("confirm")}>
              Weiter <ArrowRight />
            </Button>
          </div>
        </motion.div>
      )}

      {step === "confirm" && (
        <motion.div key="confirm" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="grid gap-5">
          <DialogHeader>
            <DialogTitle>{`Zu ${target.name} wechseln`}</DialogTitle>
            <DialogDescription>
              {isUpgrade
                ? "Die neuen Leistungen stehen dir sofort zur Verfügung."
                : `Du behältst deine aktuellen Leistungen bis zum ${formatDate(billing.toISOString())}. Danach gilt ${target.name}.`}
            </DialogDescription>
          </DialogHeader>

          <div className="overflow-hidden rounded-2xl border border-border">
            <div className="flex items-center justify-between bg-surface-2/60 px-4 py-3 text-sm">
              <span className="text-muted-foreground">Tarif</span>
              <span className="flex items-center gap-2 font-medium">
                {PLANS[current].name} <ArrowRight className="size-3.5 text-muted-foreground" /> {target.name}
              </span>
            </div>
            <div className="flex items-center justify-between px-4 py-3 text-sm">
              <span className="text-muted-foreground">Preis</span>
              <span className="text-right font-medium tabular-nums">
                {target.priceMonthly ? `${formatCurrency(target.priceMonthly)} / Monat` : "kostenlos"}
                {target.priceMonthly > 0 && <span className="block text-[11px] font-normal text-muted-foreground">inkl. MwSt.</span>}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-border px-4 py-3 text-sm">
              <span className="text-muted-foreground">Gültig ab</span>
              <span className="font-medium">{isUpgrade ? "sofort" : formatDate(billing.toISOString())}</span>
            </div>
            <div className="flex items-center justify-between border-t border-border px-4 py-3 text-sm">
              <span className="text-muted-foreground">Laufzeit</span>
              <span className="font-medium">monatlich kündbar</span>
            </div>
            {isUpgrade && target.priceMonthly > 0 && (
              <div className="flex items-center justify-between border-t border-border px-4 py-3 text-sm">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <CreditCard className="size-4" /> Zahlungsmethode
                </span>
                <span className="font-medium text-muted-foreground">{SITE.demoMode && channel === "web" ? "Demo – keine Zahlung" : BILLING_COPY[channel].provider}</span>
              </div>
            )}
          </div>

          {!isUpgrade && caseLimit !== null && activeCases > caseLimit && (
            <div className="flex gap-3 rounded-2xl bg-warning-soft p-3.5 text-sm">
              <CircleAlert className="mt-0.5 size-4 shrink-0 text-warning-strong" />
              <p>
                Du hast {activeCases} aktive Fälle, {target.name} erlaubt {caseLimit}. Deine Fälle bleiben vollständig erhalten – neue kannst du anlegen,
                sobald weniger als {caseLimit} aktiv sind.
              </p>
            </div>
          )}

          {isUpgrade && target.priceMonthly > 0 && (
            <p className="text-xs leading-relaxed text-muted-foreground">
              {BILLING_COPY[channel].renewalNote} Es gelten die{" "}
              <Link href="/nutzungsbedingungen/" target="_blank" className="font-medium text-foreground underline underline-offset-2">
                Nutzungsbedingungen
              </Link>{" "}
              und die{" "}
              <Link href="/datenschutz/" target="_blank" className="font-medium text-foreground underline underline-offset-2">
                Datenschutzhinweise
              </Link>
              .
            </p>
          )}

          {SITE.demoMode && (
            <p className="flex items-start gap-2 rounded-xl border border-dashed border-border-strong p-3 text-xs text-muted-foreground">
              <FlaskConical className="mt-0.5 size-3.5 shrink-0" />
              Demo-Modus: Es wird kein Vertrag geschlossen und keine Zahlung ausgelöst. Im Produktivbetrieb erfolgt die Abrechnung über {BILLING_COPY[channel].via}.
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
            <Button variant="ghost" onClick={() => setStep("choose")}>
              Zurück
            </Button>
            <Button variant={isUpgrade ? "brand" : "default"} onClick={confirm} disabled={busy}>
              {busy ? (
                <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              ) : isUpgrade ? (
                <Lock />
              ) : (
                <Check />
              )}
              {isUpgrade ? (target.priceMonthly ? "Zahlungspflichtig abonnieren" : "Wechsel bestätigen") : "Wechsel bestätigen"}
            </Button>
          </div>
        </motion.div>
      )}

      {step === "done" && (
        <motion.div key="done" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="grid justify-items-center gap-4 py-4 text-center">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 16, delay: 0.05 }}
            className="grid size-16 place-items-center rounded-full bg-success-soft"
          >
            <motion.svg viewBox="0 0 24 24" className="size-8 text-success-strong" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
              <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, delay: 0.25 }} />
            </motion.svg>
          </motion.div>
          <DialogTitle className="text-xl">
            {result === "upgraded" ? `Willkommen bei ${target.name}` : result === "scheduled" ? "Wechsel vorgemerkt" : "Alles beim Alten"}
          </DialogTitle>
          <DialogDescription className="max-w-sm">
            {result === "upgraded"
              ? "Deine neuen Kontingente sind ab sofort aktiv. Eine Bestätigung findest du in der Abo-Verwaltung."
              : result === "scheduled"
                ? `Ab dem ${formatDate(billing.toISOString())} gilt ${target.name}. Du kannst den Wechsel bis dahin jederzeit zurücknehmen.`
                : "Es wurde nichts geändert."}
          </DialogDescription>
          <div className="mt-2 flex gap-2">
            <Button variant="outline" asChild>
              <Link href="/einstellungen/abonnement/" onClick={onClose}>
                Abo verwalten
              </Link>
            </Button>
            <Button onClick={onClose}>Fertig</Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
