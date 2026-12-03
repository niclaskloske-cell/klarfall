import { motion } from "motion/react";
import { CATEGORY_META, PRIORITY_META, STATUS_FLOW, STATUS_META } from "@/config/case-meta";
import { cn } from "@/lib/utils";
import type { CaseCategory, CaseStatus, Priority } from "@/types/domain";

export function StatusBadge({ status, className }: { status: CaseStatus; className?: string }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset",
        meta.badge,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", meta.dot)} aria-hidden />
      {meta.label}
    </span>
  );
}

/**
 * Visuelle Status-Schiene statt Tabelle: sechs Segmente für den Ablauf
 * Neu → Gelöst. Das aktuelle Segment pulsiert dezent.
 */
export function StatusRail({ status, className, animate = true }: { status: CaseStatus; className?: string; animate?: boolean }) {
  const step = STATUS_META[status].step;
  const closed = status === "geschlossen";
  return (
    <div
      className={cn("flex items-center gap-1", className)}
      role="img"
      aria-label={`Fortschritt: ${STATUS_META[status].label}, Schritt ${Math.min(step + 1, STATUS_FLOW.length)} von ${STATUS_FLOW.length}`}
    >
      {STATUS_FLOW.map((s, i) => {
        const filled = i <= step;
        const current = i === step && !closed && status !== "geloest";
        return (
          <span key={s} className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-surface-3">
            {filled && (
              <motion.span
                className={cn(
                  "absolute inset-0 rounded-full",
                  closed ? "bg-muted-foreground/50" : status === "geloest" ? "bg-success" : "bg-gradient-brand",
                )}
                initial={animate ? { scaleX: 0 } : false}
                animate={{ scaleX: 1 }}
                style={{ originX: 0 }}
                transition={{ duration: 0.35, delay: animate ? i * 0.07 : 0, ease: [0.22, 1, 0.36, 1] }}
              />
            )}
            {current && <span className="absolute inset-0 animate-pulse rounded-full bg-white/40" />}
          </span>
        );
      })}
    </div>
  );
}

export function CategoryIcon({ category, size = "md", className }: { category: CaseCategory; size?: "sm" | "md" | "lg"; className?: string }) {
  const meta = CATEGORY_META[category];
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center bg-gradient-to-br ring-1 ring-black/[0.03] ring-inset dark:ring-white/[0.06]",
        meta.tint,
        size === "sm" && "size-8 rounded-lg [&_svg]:size-4",
        size === "md" && "size-10 rounded-xl [&_svg]:size-[18px]",
        size === "lg" && "size-12 rounded-2xl [&_svg]:size-5",
        className,
      )}
    >
      <meta.icon />
    </span>
  );
}

export function PriorityIndicator({ priority, showLabel = false }: { priority: Priority; showLabel?: boolean }) {
  const meta = PRIORITY_META[priority];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium", meta.className)} title={`Priorität: ${meta.label}`}>
      <span className="flex items-end gap-[2px]" aria-hidden>
        {[1, 2, 3].map((b) => (
          <span
            key={b}
            className={cn("w-[3px] rounded-full", b <= meta.bars ? "bg-current" : "bg-border-strong")}
            style={{ height: 4 + b * 3 }}
          />
        ))}
      </span>
      <span className={showLabel ? "" : "sr-only"}>Priorität {meta.label}</span>
    </span>
  );
}
