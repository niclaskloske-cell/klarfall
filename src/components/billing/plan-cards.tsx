import { Check, Minus, Sparkles, Users } from "lucide-react";
import { COMPARISON_ROWS, PLAN_ORDER, PLANS, type PlanDefinition } from "@/config/plans";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { PlanId } from "@/types/domain";

/**
 * Tarifkarten – genutzt in der App (/tarife) und auf der öffentlichen
 * Preisseite. Reihenfolge immer aufsteigend nach Preis, keine künstliche
 * Verknappung, keine „Beliebteste Wahl“-Behauptungen.
 */
export function PlanCards({
  current,
  recommended,
  action,
  note,
  className,
}: {
  current?: PlanId;
  recommended?: PlanId;
  action: (plan: PlanDefinition) => React.ReactNode;
  note?: (plan: PlanDefinition) => React.ReactNode;
  className?: string;
}) {
  return (
    <ul className={cn("grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-3", className)}>
      {PLAN_ORDER.map((id) => {
        const plan = PLANS[id];
        const isCurrent = current === id;
        const isRecommended = recommended === id && !isCurrent;
        return (
          <li key={id} className={cn("flex min-w-0 rounded-[28px]", plan.highlight ? "bg-gradient-brand p-px shadow-glow" : "")}>
            <article
              aria-labelledby={`plan-${id}`}
              className={cn(
                "flex w-full flex-col rounded-[27px] p-5 sm:p-6",
                plan.highlight ? "bg-card" : "surface",
                isCurrent && !plan.highlight && "ring-2 ring-brand/50",
              )}
            >
              <div className="flex flex-wrap items-center gap-2">
                <h3 id={`plan-${id}`} className="text-lg font-semibold tracking-tight">
                  {plan.name}
                </h3>
                {isCurrent && <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand-strong">Dein Tarif</span>}
                {isRecommended && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-semibold text-success-strong">
                    <Sparkles className="size-3" /> Passt zu deiner Nutzung
                  </span>
                )}
                {plan.limits.familySeats > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-muted-foreground ring-1 ring-border ring-inset">
                    <Users className="size-3" /> Familie
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{plan.tagline}</p>

              <p className="mt-5 flex items-baseline gap-1.5">
                <span className="text-[34px] leading-none font-semibold tracking-tight tabular-nums">
                  {plan.priceMonthly ? formatCurrency(plan.priceMonthly) : "0 €"}
                </span>
                <span className="text-sm text-muted-foreground">{plan.priceMonthly ? "/ Monat" : "dauerhaft"}</span>
              </p>
              <p className="mt-1.5 text-xs text-muted-foreground">
                {plan.priceMonthly ? "inkl. MwSt. · monatlich kündbar" : "Keine Zahlungsdaten nötig"}
              </p>

              <ul className="mt-5 mb-6 space-y-2.5 text-sm">
                {plan.features.map((f) => (
                  <li key={f} className="flex gap-2.5">
                    <Check className="mt-0.5 size-4 shrink-0 text-brand-strong" aria-hidden />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-auto grid gap-2">
                {action(plan)}
                {note?.(plan)}
              </div>
            </article>
          </li>
        );
      })}
    </ul>
  );
}

/** Vergleichstabelle als echte Tabelle (Screenreader lesen Zeilen- und Spaltenköpfe vor). */
export function ComparisonTable({ current, className }: { current?: PlanId; className?: string }) {
  const groups = [...new Set(COMPARISON_ROWS.map((r) => r.group))];
  return (
    <div className={cn("surface overflow-hidden rounded-3xl", className)}>
      <table className="w-full table-fixed border-collapse text-sm">
        <caption className="sr-only">Leistungen der Tarife im Vergleich</caption>
        <colgroup>
          <col className="w-[38%] sm:w-[40%]" />
          {PLAN_ORDER.map((id) => (
            <col key={id} className={cn(current === id && "bg-brand-soft/40")} />
          ))}
        </colgroup>
        <thead>
          <tr className="border-b border-border">
            <td className="p-3 sm:px-5" />
            {PLAN_ORDER.map((id) => (
              <th key={id} scope="col" className="px-1 py-3 text-center align-bottom sm:px-3">
                <span className="block text-[13px] font-semibold sm:text-sm">{PLANS[id].name}</span>
                <span className="block text-[11px] font-normal text-muted-foreground tabular-nums sm:text-xs">
                  {PLANS[id].priceMonthly ? formatCurrency(PLANS[id].priceMonthly) : "0 €"}
                </span>
                {current === id && <span className="mt-1 block text-[10px] font-semibold tracking-wide text-brand-strong uppercase">Aktuell</span>}
              </th>
            ))}
          </tr>
        </thead>
        {groups.map((group) => (
          <tbody key={group}>
            <tr>
              <th colSpan={4} scope="colgroup" className="bg-surface-2/70 px-3 py-2 text-left text-[11px] font-semibold tracking-wide text-muted-foreground uppercase sm:px-5">
                {group}
              </th>
            </tr>
            {COMPARISON_ROWS.filter((r) => r.group === group).map((row) => (
              <tr key={row.label} className="border-t border-border first:border-t-0">
                <th scope="row" className="p-3 text-left text-[13px] font-normal text-foreground/90 sm:px-5 sm:text-sm">
                  {row.label}
                </th>
                {PLAN_ORDER.map((id) => {
                  const v = row.values[id];
                  return (
                    <td key={id} className="px-1 py-3 text-center text-[12px] sm:px-3 sm:text-[13px]">
                      {v === true ? (
                        <>
                          <Check className="mx-auto size-4 text-brand-strong" aria-hidden />
                          <span className="sr-only">enthalten</span>
                        </>
                      ) : v === false ? (
                        <>
                          <Minus className="mx-auto size-4 text-muted-foreground/60" aria-hidden />
                          <span className="sr-only">nicht enthalten</span>
                        </>
                      ) : (
                        <span className="font-medium tabular-nums">{v}</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}
