import { CircleAlert, Infinity as InfinityIcon } from "lucide-react";
import { AnimatedProgress } from "@/components/motion/primitives";
import { formatBytes } from "@/lib/format";
import { getUsage, isNearLimit, type LimitKey } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import type { AppState } from "@/types/domain";

/** Zurücksetzungsdatum der monatlichen Kontingente. */
export function usageResetDate(state: AppState) {
  const reset = new Date(state.usage.periodStart);
  reset.setMonth(reset.getMonth() + 1);
  return reset;
}

/**
 * Kontingent-Meter. Einfarbig (Marke), Warnfarben nur ab 80 % bzw. 100 % –
 * und dann immer mit Icon und Prozentzahl, nie Farbe allein.
 */
export function UsageMeters({ state, only, className }: { state: AppState; only?: LimitKey[]; className?: string }) {
  const lines = getUsage(state).filter((l) => !only || only.includes(l.key));
  return (
    <ul className={cn("space-y-4", className)}>
      {lines.map((l) => {
        const near = isNearLimit(l);
        const value = l.unit === "bytes" ? formatBytes(l.used) : l.used.toLocaleString("de-DE");
        const limit = l.limit === null ? "unbegrenzt" : l.unit === "bytes" ? formatBytes(l.limit) : l.limit.toLocaleString("de-DE");
        return (
          <li key={l.key} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="flex min-w-0 items-center gap-1.5">
                <span className="truncate">{l.label}</span>
                {near && (
                  <span className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-medium text-warning-strong">
                    <CircleAlert className="size-3" /> {Math.round(l.ratio * 100)} %
                  </span>
                )}
              </span>
              <span className="shrink-0 text-[13px] text-muted-foreground tabular-nums">
                <span className="font-medium text-foreground">{value}</span> / {limit}
              </span>
            </div>
            {l.limit === null ? (
              <div className="flex items-center gap-2" role="img" aria-label={`${l.label}: ${value}, unbegrenzt`}>
                <div className="h-1.5 flex-1 rounded-full bg-success/15" />
                <InfinityIcon className="size-3.5 text-success-strong" />
              </div>
            ) : (
              <AnimatedProgress value={l.ratio} label={`${l.label}: ${value} von ${limit}`} tone={l.ratio >= 1 ? "destructive" : near ? "warning" : "brand"} />
            )}
          </li>
        );
      })}
    </ul>
  );
}
