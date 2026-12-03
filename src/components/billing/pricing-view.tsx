"use client";

import { ArrowRight, CalendarClock, CircleCheck, RotateCcw, Sparkles, TrendingDown, TrendingUp } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader, SectionTitle } from "@/components/layout/page-header";
import { FadeIn } from "@/components/motion/primitives";
import { PageSkeleton } from "@/components/states/states";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { PLANS, PRICING_FAQ, planRank, type PlanDefinition } from "@/config/plans";
import { recommendPlan, restorePurchases, useBillingChannel } from "@/lib/billing";
import { formatBytes, formatDate } from "@/lib/format";
import { countActiveCases } from "@/lib/permissions";
import { cancelPendingPlanChange, changePlan, nextBillingDate } from "@/lib/store/actions";
import { useAppState } from "@/lib/store/store";
import { cn } from "@/lib/utils";
import type { AppState, PlanId } from "@/types/domain";
import { ComparisonTable, PlanCards } from "./plan-cards";
import { PlanChangeDialog } from "./plan-change-dialog";

export function PricingView() {
  const state = useAppState();
  const channel = useBillingChannel();
  const [dialog, setDialog] = useState<{ open: boolean; plan?: PlanId }>({ open: false });
  const [restoring, setRestoring] = useState(false);
  if (!state) return <PageSkeleton />;

  const current = state.profile.plan;
  const pending = state.profile.pendingPlan;
  const billing = formatDate(nextBillingDate(state).toISOString());
  const recommended = recommendPlan(state);

  const action = (plan: PlanDefinition) => {
    if (plan.id === current) {
      return (
        <p className="grid h-11 place-items-center rounded-xl bg-surface-2 text-sm font-medium text-muted-foreground ring-1 ring-border ring-inset">
          {pending ? `Aktiv bis ${billing}` : "Dein aktueller Tarif"}
        </p>
      );
    }
    if (plan.id === pending) {
      return (
        <>
          <p className="grid h-11 place-items-center rounded-xl bg-brand-soft text-sm font-medium text-brand-strong">Vorgemerkt ab {billing}</p>
          <Button
            variant="ghost"
            onClick={() => {
              cancelPendingPlanChange();
              toast.success("Wechsel zurückgenommen", { description: `Du bleibst bei ${PLANS[current].name}.` });
            }}
          >
            <RotateCcw /> Wechsel zurücknehmen
          </Button>
        </>
      );
    }
    const up = planRank(plan.id) > planRank(current);
    return (
      <Button size="lg" variant={up ? (plan.highlight ? "brand" : "default") : "outline"} onClick={() => setDialog({ open: true, plan: plan.id })}>
        Zu {plan.name} wechseln
        {up && <ArrowRight />}
      </Button>
    );
  };

  const note = (plan: PlanDefinition) =>
    plan.id !== current && planRank(plan.id) < planRank(current) && plan.id !== pending ? (
      <p className="text-center text-xs text-muted-foreground">gilt ab {billing}, bis dahin bleibt alles wie gewohnt</p>
    ) : null;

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
    <div>
      <PageHeader
        eyebrow="Tarife"
        title="Wähle, was zu dir passt"
        description="Alle Preise inkl. MwSt. Monatlich kündbar, keine Mindestlaufzeit, kein Kleingedrucktes."
        actions={
          <Button variant="outline" asChild>
            <Link href="/einstellungen/abonnement/">Abo verwalten</Link>
          </Button>
        }
      />

      <FadeIn>
        <Recommendation state={state} recommended={recommended} onChoose={(plan) => setDialog({ open: true, plan })} />
      </FadeIn>

      {pending && (
        <div className="mb-6 flex flex-col gap-3 rounded-2xl bg-brand-soft/60 p-4 text-sm sm:flex-row sm:items-center">
          <CalendarClock className="size-5 shrink-0 text-brand-strong" />
          <p className="flex-1">
            Am <strong className="font-semibold">{billing}</strong> wechselst du von {PLANS[current].name} zu {PLANS[pending].name}. Bis dahin bleibt alles wie gewohnt.
          </p>
        </div>
      )}

      <PlanCards current={current} recommended={recommended} action={action} note={note} />

      {channel !== "web" && (
        <div className="mt-4 flex justify-center">
          <Button variant="ghost" onClick={restore} disabled={restoring}>
            <RotateCcw className={restoring ? "animate-spin" : undefined} /> Käufe wiederherstellen
          </Button>
        </div>
      )}

      <section aria-labelledby="vergleich" className="mt-12">
        <SectionTitle id="vergleich" title="Alle Leistungen im Vergleich" description="Jeder Tarif enthält Fristenüberwachung, Vertragsübersicht und Datenexport." />
        <ComparisonTable current={current} />
      </section>

      <section aria-labelledby="faq" className="mt-12 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className="self-start">
          <h2 id="faq" className="text-[15px] font-semibold tracking-tight">
            Häufige Fragen
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Noch etwas unklar?{" "}
            <Link href="/hilfe/" className="font-medium text-brand-strong hover:underline">
              Im Hilfe-Center
            </Link>{" "}
            findest du mehr.
          </p>
        </div>
        <Accordion type="single" collapsible className="surface rounded-3xl px-5">
          {PRICING_FAQ.map((f, i) => (
            <AccordionItem key={f.q} value={`faq-${i}`}>
              <AccordionTrigger>{f.q}</AccordionTrigger>
              <AccordionContent>{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      <PlanChangeDialog open={dialog.open} initialPlan={dialog.plan} onOpenChange={(open) => setDialog((d) => ({ ...d, open }))} />
    </div>
  );
}

/** Ehrliche Empfehlung – auch dann, wenn ein günstigerer Tarif reicht. */
function Recommendation({ state, recommended, onChoose }: { state: AppState; recommended: PlanId; onChoose: (plan: PlanId) => void }) {
  const current = state.profile.plan;
  const diff = planRank(recommended) - planRank(current);
  if (state.profile.pendingPlan && diff < 0) return null;

  const tone = diff === 0 ? "ok" : diff < 0 ? "down" : "up";
  const Icon = tone === "ok" ? CircleCheck : tone === "down" ? TrendingDown : TrendingUp;
  const title =
    tone === "ok"
      ? "Dein Tarif passt zu deiner Nutzung"
      : tone === "down"
        ? `Für deine aktuelle Nutzung würde auch ${PLANS[recommended].name} reichen`
        : `Deine Nutzung übersteigt ${PLANS[current].name}`;
  const body =
    tone === "ok"
      ? "Du musst nichts ändern. Wir melden uns dezent, falls du an eine Grenze stößt."
      : tone === "down"
        ? "Ein Wechsel gilt zum Monatsende und kostet dich keine Daten. Du kannst jederzeit wieder upgraden."
        : `${PLANS[recommended].name} deckt deine aktuelle Nutzung vollständig ab.`;

  const stats = [
    { label: "aktive Fälle", value: countActiveCases(state).toLocaleString("de-DE") },
    { label: "Analysen", value: state.usage.analysesUsed.toLocaleString("de-DE") },
    { label: "KI-Schreiben", value: state.usage.lettersUsed.toLocaleString("de-DE") },
    { label: "Speicher", value: formatBytes(state.usage.storageBytes) },
  ];

  return (
    <section aria-label="Empfehlung" className="surface mb-6 flex flex-col gap-4 rounded-3xl p-5 sm:p-6 lg:flex-row lg:items-center">
      <div className="flex min-w-0 flex-1 gap-3.5 sm:gap-4">
        <span
          className={cn(
            "grid size-10 shrink-0 place-items-center rounded-2xl sm:size-11",
            tone === "ok" ? "bg-success-soft text-success-strong" : "bg-brand-soft text-brand-strong",
          )}
        >
          <Icon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{body}</p>
          <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <dt className="sr-only">Deine Nutzung in diesem Monat</dt>
            {stats.map((s) => (
              <dd key={s.label}>
                <span className="font-semibold text-foreground tabular-nums">{s.value}</span> {s.label}
              </dd>
            ))}
          </dl>
        </div>
      </div>
      {tone !== "ok" && (
        <Button variant={tone === "up" ? "brand" : "outline"} onClick={() => onChoose(recommended)} className="shrink-0">
          <Sparkles /> Zu {PLANS[recommended].name} wechseln
        </Button>
      )}
    </section>
  );
}
