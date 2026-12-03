"use client";

import { ArrowUpRight, BookOpenText, Bot, CalendarRange, FileSignature, Info, Lightbulb, ListChecks, Scale } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Stagger, StaggerItem } from "@/components/motion/primitives";
import { Button } from "@/components/ui/button";
import { GUIDANCE, caseSummary, derivedFacts } from "@/lib/guidance";
import { cn } from "@/lib/utils";
import type { CaseItem } from "@/types/domain";

/** Überblick: Zusammenfassung aus Falldaten, abgeleitete Fristen, allgemeine Orientierung mit Quellen. */
export function CaseOverview({ item, onWriteLetter }: { item: CaseItem; onWriteLetter: () => void }) {
  const guidance = GUIDANCE[item.category];
  const facts = derivedFacts(item);
  const [done, setDone] = useState<number[]>([]);

  return (
    <Stagger className="grid gap-4">
      <StaggerItem>
        <section aria-labelledby="zusammenfassung" className="surface rounded-3xl p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 id="zusammenfassung" className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
              <BookOpenText className="size-4 text-muted-foreground" /> Zusammenfassung
            </h2>
            <span className="text-[11px] text-muted-foreground">aus deinen Falldaten</span>
          </div>
          <p className="mt-3 text-[15px] leading-relaxed text-foreground/90">{caseSummary(item)}</p>
          {facts.length > 0 && (
            <dl className="mt-4 grid gap-2 sm:grid-cols-2">
              {facts.map((f) => (
                <div key={f.label} className="flex items-start gap-3 rounded-2xl bg-surface-2/70 p-3 ring-1 ring-border ring-inset">
                  <CalendarRange className="mt-0.5 size-4 shrink-0 text-brand-strong" />
                  <div className="min-w-0">
                    <dt className="text-xs text-muted-foreground">{f.label}</dt>
                    <dd className="text-sm font-semibold">{f.value}</dd>
                    {f.hint && <dd className="text-[11px] text-muted-foreground">{f.hint}</dd>}
                  </div>
                </div>
              ))}
            </dl>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="sm" onClick={onWriteLetter}>
              <FileSignature /> Schreiben vorbereiten
            </Button>
            <Button size="sm" variant="outline" asChild>
              <Link href={`/assistent/?fall=${encodeURIComponent(item.id)}`}>
                <Bot /> Mit Assistent besprechen
              </Link>
            </Button>
          </div>
        </section>
      </StaggerItem>

      <StaggerItem>
        <section aria-labelledby="empfehlungen" className="surface rounded-3xl p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 id="empfehlungen" className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
              <ListChecks className="size-4 text-muted-foreground" /> Mögliche nächste Schritte
            </h2>
            <span className="text-xs text-muted-foreground tabular-nums">
              {done.length}/{guidance.steps.length}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Allgemeine Orientierung für Fälle dieser Art – keine Rechtsberatung im Einzelfall.</p>
          <ol className="mt-4 space-y-1">
            {guidance.steps.map((s, i) => {
              const checked = done.includes(i);
              return (
                <li key={s.title}>
                  <button
                    type="button"
                    aria-pressed={checked}
                    onClick={() => setDone((d) => (checked ? d.filter((x) => x !== i) : [...d, i]))}
                    className="group flex w-full items-start gap-3 rounded-2xl p-2.5 text-left transition-colors outline-none hover:bg-surface-2/70 focus-visible:ring-[3px] focus-visible:ring-ring/40"
                  >
                    <span
                      className={cn(
                        "grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold tabular-nums ring-1 transition-colors ring-inset",
                        checked ? "bg-success text-white ring-success" : "bg-card text-muted-foreground ring-border-strong group-hover:ring-brand",
                      )}
                    >
                      {checked ? "✓" : i + 1}
                    </span>
                    <span className="min-w-0">
                      <span className={cn("block text-sm font-medium", checked && "text-muted-foreground line-through")}>{s.title}</span>
                      <span className="block text-[13px] text-muted-foreground">{s.detail}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="mt-4 flex gap-3 rounded-2xl bg-brand-soft/60 p-3.5 text-[13px] text-foreground/85 ring-1 ring-brand/15 ring-inset">
            <Lightbulb className="mt-0.5 size-4 shrink-0 text-brand-strong" />
            <p>{guidance.caveat}</p>
          </div>
        </section>
      </StaggerItem>

      <StaggerItem>
        <section aria-labelledby="quellen" className="surface rounded-3xl p-5">
          <h2 id="quellen" className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
            <Scale className="size-4 text-muted-foreground" /> Quellen
          </h2>
          <ul className="mt-3 grid gap-1">
            {guidance.sources.map((src) => (
              <li key={src.href}>
                <a
                  href={src.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex min-h-11 items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-sm transition-colors outline-none hover:bg-surface-2/70 focus-visible:ring-[3px] focus-visible:ring-ring/40"
                >
                  <span>{src.label}</span>
                  <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  <span className="sr-only">(öffnet in neuem Tab)</span>
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
            <Info className="mt-px size-3.5 shrink-0" />
            KLARFALL hilft beim Ordnen und Formulieren. Für eine verbindliche Einschätzung wende dich an eine Verbraucherzentrale oder eine Anwältin bzw. einen Anwalt.
          </p>
        </section>
      </StaggerItem>
    </Stagger>
  );
}
