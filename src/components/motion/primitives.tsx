"use client";

import { animate, motion, useInView, useReducedMotion, type HTMLMotionProps, type Variants } from "motion/react";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export function FadeIn({
  delay = 0,
  y = 10,
  className,
  children,
  ...props
}: HTMLMotionProps<"div"> & { delay?: number; y?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: EASE_OUT }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

const staggerParent: Variants = {
  hidden: {},
  show: (stagger: number = 0.06) => ({ transition: { staggerChildren: stagger, delayChildren: 0.04 } }),
};

const staggerChild: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE_OUT } },
};

export function Stagger({
  className,
  children,
  stagger = 0.06,
  as = "div",
  ...props
}: HTMLMotionProps<"div"> & { stagger?: number; as?: "div" | "ul" | "ol" | "section" }) {
  const Comp = motion[as] as typeof motion.div;
  return (
    <Comp variants={staggerParent} custom={stagger} initial="hidden" animate="show" className={className} {...props}>
      {children}
    </Comp>
  );
}

export function StaggerItem({
  className,
  children,
  as = "div",
  ...props
}: HTMLMotionProps<"div"> & { as?: "div" | "li" | "article" | "section" }) {
  const Comp = motion[as] as typeof motion.div;
  return (
    <Comp variants={staggerChild} className={className} {...props}>
      {children}
    </Comp>
  );
}

/** Sanfte Zahlenanimation; respektiert reduzierte Bewegung. */
export function AnimatedNumber({
  value,
  format = (n) => Math.round(n).toLocaleString("de-DE"),
  className,
  duration = 0.9,
}: {
  value: number;
  format?: (n: number) => string;
  className?: string;
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const from = useRef(0);

  useEffect(() => {
    const node = ref.current;
    if (!node || !inView) return;
    if (reduce) {
      node.textContent = format(value);
      from.current = value;
      return;
    }
    const controls = animate(from.current, value, {
      duration,
      ease: EASE_OUT,
      onUpdate: (v) => {
        node.textContent = format(v);
      },
    });
    from.current = value;
    return () => controls.stop();
  }, [value, inView, reduce, duration, format]);

  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      {format(reduce ? value : 0)}
    </span>
  );
}

/** Animierter Fortschrittsbalken (role=progressbar für Screenreader). */
export function AnimatedProgress({
  value,
  label,
  tone = "brand",
  className,
  barClassName,
  segments,
}: {
  value: number;
  label: string;
  tone?: "brand" | "warning" | "destructive" | "success" | "muted";
  className?: string;
  barClassName?: string;
  segments?: number;
}) {
  const pct = Math.max(0, Math.min(100, value * 100));
  const toneClass = {
    brand: "bg-gradient-brand",
    warning: "bg-warning",
    destructive: "bg-destructive",
    success: "bg-success",
    muted: "bg-muted-foreground/40",
  }[tone];
  // Spur = hellere Stufe derselben Farbe, damit der Zustand über den ganzen Balken lesbar ist
  const trackClass = {
    brand: "bg-brand/12",
    warning: "bg-warning/18",
    destructive: "bg-destructive/15",
    success: "bg-success/15",
    muted: "bg-surface-3",
  }[tone];
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      className={cn("relative h-1.5 w-full overflow-hidden rounded-full", trackClass, className)}
    >
      <motion.div
        className={cn("h-full rounded-full", toneClass, barClassName)}
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.9, ease: EASE_OUT, delay: 0.1 }}
      />
      {segments && segments > 1 && (
        <div aria-hidden className="pointer-events-none absolute inset-0 flex">
          {Array.from({ length: segments - 1 }).map((_, i) => (
            <span key={i} className="h-full flex-1 border-r-2 border-card" />
          ))}
          <span className="flex-1" />
        </div>
      )}
    </div>
  );
}

/** Zeigt Kinder erst nach der Hydration (für Uhrzeit/Datum, um Mismatches zu vermeiden). */
export function ClientOnly({ children, fallback = null }: { children: React.ReactNode; fallback?: React.ReactNode }) {
  const hydrated = useHydrated();
  return hydrated ? <>{children}</> : <>{fallback}</>;
}

const noopSubscribe = () => () => {};
export function useHydrated() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}
