import { isActiveStatus } from "@/config/case-meta";
import { describeContract } from "@/lib/contracts";
import { daysUntil } from "@/lib/format";
import type { AppState, CaseItem, Deadline } from "@/types/domain";

export interface UpcomingDeadline extends Deadline {
  source: { type: "case"; caseId: string; label: string } | { type: "contract"; contractId: string; label: string };
  days: number;
}

/** Alle offenen Fristen aus Fällen und Verträgen, aufsteigend nach Fälligkeit. */
export function getUpcomingDeadlines(state: AppState, horizonDays = 120, now = new Date()): UpcomingDeadline[] {
  const fromCases: UpcomingDeadline[] = state.cases
    .filter((c) => isActiveStatus(c.status))
    .flatMap((c) =>
      c.deadlines
        .filter((d) => !d.done)
        .map((d) => ({ ...d, source: { type: "case" as const, caseId: c.id, label: c.title }, days: daysUntil(d.dueDate, now) })),
    );

  const fromContracts: UpcomingDeadline[] = state.contracts
    .filter((c) => c.status === "aktiv")
    .map((c) => ({ c, overview: describeContract(c, now) }))
    // Nur echte Stichtage: laufende Mindestlaufzeit oder jährliche Verlängerung.
    // Monatlich kündbare Verträge haben keine drängende Frist.
    .filter(({ overview }) => overview.deadlineDays !== undefined)
    .map(({ c, overview: { dates } }) => {
      const { deadline, earliestEnd } = dates;
      return {
        id: `ctr-dl-${c.id}`,
        title: `Kündigungsfrist ${c.provider}`,
        dueDate: deadline.toISOString(),
        kind: "vertrag" as const,
        done: false,
        contractId: c.id,
        note: `Kündigung bis hier → Vertragsende ${earliestEnd.toLocaleDateString("de-DE")}`,
        source: { type: "contract" as const, contractId: c.id, label: `${c.provider} · ${c.name}` },
        days: daysUntil(deadline.toISOString(), now),
      };
    })
    .filter((d) => d.days >= 0);

  return [...fromCases, ...fromContracts]
    .filter((d) => d.days <= horizonDays)
    .sort((a, b) => a.days - b.days);
}

export function nextDeadlineForCase(c: CaseItem, now = new Date()) {
  return c.deadlines
    .filter((d) => !d.done)
    .map((d) => ({ ...d, days: daysUntil(d.dueDate, now) }))
    .sort((a, b) => a.days - b.days)[0];
}

export function urgencyTone(days: number) {
  if (days < 0) return "overdue" as const;
  if (days <= 3) return "urgent" as const;
  if (days <= 14) return "soon" as const;
  return "later" as const;
}
