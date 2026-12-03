"use client";

import { CalendarCheck2, CalendarClock, CircleCheck, Clock3, Hourglass } from "lucide-react";
import { motion } from "motion/react";
import { CONTRACT_CATEGORY_ICON } from "@/config/case-meta";
import type { ContractOverview } from "@/lib/contracts";
import { daysUntil, formatDate, formatDateCompact, formatDateShort, formatDaysUntil } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Contract } from "@/types/domain";

export function ContractIcon({ contract, className }: { contract: Contract; className?: string }) {
  const Icon = CONTRACT_CATEGORY_ICON[contract.category];
  return (
    <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl bg-surface-2 ring-1 ring-border ring-inset", className)}>
      <Icon className="size-5 text-foreground/70" />
    </span>
  );
}

/** Kurzes Datum ohne Jahr nur, wenn es eindeutig ist. */
export const dateLabel = (iso: string) => (Math.abs(daysUntil(iso)) < 300 ? formatDateCompact(iso) : formatDateShort(iso));

const TONE = {
  high: "bg-destructive-soft text-destructive-strong",
  medium: "bg-warning-soft text-warning-strong",
  none: "bg-surface-2 text-muted-foreground ring-1 ring-border ring-inset",
  ok: "bg-success-soft text-success-strong",
};

/** Kurzstatus eines Vertrags – Farbe nie allein: immer mit Icon und Text. */
export function ContractPhaseBadge({ contract, overview, className }: { contract: Contract; overview: ContractOverview; className?: string }) {
  const base = "inline-flex max-w-full items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium";
  if (overview.phase === "gekuendigt" && contract.cancellation) {
    return (
      <span className={cn("flex flex-wrap items-center gap-1.5", className)}>
        <span className={cn(base, TONE.none)}>
          <CalendarCheck2 className="size-3.5 shrink-0" /> Gekündigt zum {dateLabel(contract.cancellation.effectiveDate)}
        </span>
        <span className={cn(base, contract.cancellation.confirmed ? TONE.ok : TONE.medium)}>
          {contract.cancellation.confirmed ? <CircleCheck className="size-3.5" /> : <Hourglass className="size-3.5" />}
          {contract.cancellation.confirmed ? "Bestätigt" : "Bestätigung ausstehend"}
        </span>
      </span>
    );
  }
  if (overview.phase === "beendet") {
    return (
      <span className={cn(base, TONE.none, className)}>
        <CircleCheck className="size-3.5 shrink-0" /> Beendet{contract.cancellation ? ` am ${dateLabel(contract.cancellation.effectiveDate)}` : ""}
      </span>
    );
  }
  if (overview.phase === "flexibel") {
    return (
      <span className={cn(base, TONE.ok, className)}>
        <Clock3 className="size-3.5 shrink-0" />
        <span className="truncate">Jederzeit kündbar · Ende frühestens {dateLabel(overview.dates.earliestEnd.toISOString())}</span>
      </span>
    );
  }
  const deadline = overview.dates.deadline.toISOString();
  return (
    <span className={cn(base, TONE[overview.urgency], className)}>
      <CalendarClock className="size-3.5 shrink-0" />
      <span className="truncate">
        Kündbar bis {dateLabel(deadline)} · {formatDaysUntil(deadline)}
      </span>
    </span>
  );
}

export function TermProgress({ overview, className }: { overview: ContractOverview; className?: string }) {
  if (!overview.progress) return null;
  const { ratio, to, label } = overview.progress;
  const pct = Math.round(ratio * 100);
  return (
    <div className={className}>
      <div className="flex justify-between gap-2 text-[11px] text-muted-foreground">
        <span>
          {label} · {pct} %
        </span>
        <span>bis {formatDate(to.toISOString())}</span>
      </div>
      <div
        className="mt-1.5 h-1 overflow-hidden rounded-full bg-surface-3"
        role="progressbar"
        aria-label={`${label} zu ${pct} Prozent abgelaufen`}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <motion.div
          className={cn("h-full rounded-full", overview.urgency === "high" ? "bg-destructive" : overview.urgency === "medium" ? "bg-warning" : "bg-brand")}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
    </div>
  );
}
