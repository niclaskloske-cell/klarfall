import { addMonths, daysUntil, formatDate, startOfDay } from "@/lib/format";
import type { Contract, UserProfile } from "@/types/domain";

export interface ContractDates {
  /** Ende der Mindestlaufzeit (falls vorhanden) */
  termEnd?: Date;
  /** Spätester Tag, an dem die Kündigung beim Anbieter eingehen sollte */
  deadline: Date;
  /** Frühestmögliches Vertragsende bei Kündigung heute */
  earliestEnd: Date;
}

/**
 * Orientierungsrechnung für Kündigungstermine. Maßgeblich sind immer die
 * konkreten Vertragsbedingungen – die UI weist darauf hin.
 */
export function computeContractDates(contract: Contract, now = new Date()): ContractDates {
  const start = new Date(contract.startDate);
  const notice = contract.noticeMonths;
  const termEnd = contract.minTermMonths > 0 ? addMonths(start, contract.minTermMonths) : undefined;

  if (contract.renewal === "jaehrlich") {
    let periodEnd = addMonths(start, 12);
    while (addMonths(periodEnd, -notice) < now) periodEnd = addMonths(periodEnd, 12);
    return { termEnd, deadline: addMonths(periodEnd, -notice), earliestEnd: periodEnd };
  }

  if (termEnd && addMonths(termEnd, -notice) >= now) {
    return { termEnd, deadline: addMonths(termEnd, -notice), earliestEnd: termEnd };
  }

  // Nach der Mindestlaufzeit: monatlich kündbar zum nächsten Abrechnungsende nach Fristablauf.
  const earliestNotice = addMonths(now, notice);
  let periodEnd = new Date(start);
  while (periodEnd < earliestNotice) periodEnd = addMonths(periodEnd, 1);
  if (termEnd && periodEnd < termEnd) periodEnd = termEnd;
  return { termEnd, deadline: now, earliestEnd: periodEnd };
}

/** Liegt die Kündigungsfrist zum Ende der Mindestlaufzeit noch vor uns? */
function hasTermDeadline(contract: Contract, termEnd: Date | undefined, now: Date) {
  return !!termEnd && addMonths(termEnd, -contract.noticeMonths) >= startOfDay(now);
}

export function contractUrgency(contract: Contract, now = new Date()) {
  if (contract.status !== "aktiv") return "none" as const;
  const { deadline, termEnd } = computeContractDates(contract, now);
  // Monatlich kündbar (keine Mindestlaufzeit oder Frist zu deren Ende verstrichen) → kein Stichtag
  if (contract.renewal === "monatlich" && !hasTermDeadline(contract, termEnd, now)) return "none" as const;
  const days = daysUntil(deadline.toISOString(), now);
  if (days <= 14) return "high" as const;
  if (days <= 45) return "medium" as const;
  return "none" as const;
}

export type ContractPhase = "mindestlaufzeit" | "jaehrlich" | "flexibel" | "gekuendigt" | "beendet";

export interface ContractOverview {
  phase: ContractPhase;
  dates: ContractDates;
  /** Tage bis zur Kündigungsfrist (nur bei festem Stichtag) */
  deadlineDays?: number;
  urgency: ReturnType<typeof contractUrgency>;
  /** Fortschritt der laufenden (Mindest-)Laufzeit bzw. des Vertragsjahres, 0–1 */
  progress?: { ratio: number; from: Date; to: Date; label: string };
}

/** Zusammenfassung für Karten und Details – alles aus den Vertragsdaten abgeleitet. */
export function describeContract(contract: Contract, now = new Date()): ContractOverview {
  const dates = computeContractDates(contract, now);
  const urgency = contractUrgency(contract, now);
  if (contract.status !== "aktiv") {
    const ended = contract.status === "beendet" || (contract.cancellation && new Date(contract.cancellation.effectiveDate) < now);
    return { phase: ended ? "beendet" : "gekuendigt", dates, urgency };
  }
  const span = (from: Date, to: Date, label: string) => ({
    from,
    to,
    label,
    ratio: Math.min(1, Math.max(0, (now.getTime() - from.getTime()) / Math.max(1, to.getTime() - from.getTime()))),
  });
  if (contract.renewal === "jaehrlich") {
    return {
      phase: "jaehrlich",
      dates,
      urgency,
      deadlineDays: daysUntil(dates.deadline.toISOString(), now),
      progress: span(addMonths(dates.earliestEnd, -12), dates.earliestEnd, "Vertragsjahr"),
    };
  }
  if (dates.termEnd && hasTermDeadline(contract, dates.termEnd, now)) {
    return {
      phase: "mindestlaufzeit",
      dates,
      urgency,
      deadlineDays: daysUntil(dates.deadline.toISOString(), now),
      progress: span(new Date(contract.startDate), dates.termEnd, "Mindestlaufzeit"),
    };
  }
  return { phase: "flexibel", dates, urgency };
}

export const CONTRACT_HINTS: Partial<Record<Contract["category"], string>> = {
  mobilfunk:
    "Telekommunikationsverträge sind nach Ablauf der ersten Laufzeit jederzeit mit einer Frist von höchstens einem Monat kündbar (§ 56 TKG).",
  internet:
    "Telekommunikationsverträge sind nach Ablauf der ersten Laufzeit jederzeit mit einer Frist von höchstens einem Monat kündbar (§ 56 TKG).",
  versicherung:
    "Versicherungen verlängern sich meist um ein Jahr. Die Kündigung muss in der Regel drei Monate vor Ablauf des Versicherungsjahres eingehen.",
  energie: "Nach einer Preiserhöhung hast du bei Strom- und Gasverträgen in der Regel ein Sonderkündigungsrecht.",
};

export const GENERAL_CONTRACT_HINT =
  "Für viele Verträge, die ab dem 1. März 2022 geschlossen wurden, gilt: Nach der Mindestlaufzeit verlängern sie sich nur noch auf unbestimmte Zeit und sind dann monatlich kündbar (§ 309 Nr. 9 BGB). Online geschlossene Verträge kannst du meist über einen Kündigungsbutton beenden (§ 312k BGB).";

export interface CancellationOptions {
  /** ISO-Datum oder leer für „zum nächstmöglichen Zeitpunkt“ */
  date?: string;
  customerNumber?: string;
  noWinback: boolean;
}

export function cancellationLetter(contract: Contract, sender: Pick<UserProfile, "firstName" | "lastName">, opts: CancellationOptions) {
  const name = `${sender.firstName} ${sender.lastName}`.trim() || "[Dein Name]";
  const number = (opts.customerNumber ?? contract.customerNumber)?.trim() || "[Kundennummer]";
  const when = opts.date
    ? `zum ${formatDate(opts.date)}. Sollte eine Kündigung zu diesem Termin nicht möglich sein, kündige ich hilfsweise zum nächstmöglichen Zeitpunkt`
    : "zum nächstmöglichen Zeitpunkt";
  const body = [
    "Sehr geehrte Damen und Herren,",
    `hiermit kündige ich meinen Vertrag „${contract.name}“ (Kundennummer: ${number}) ordentlich und fristgerecht ${when}.`,
    "Bitte bestätigen Sie mir den Eingang dieser Kündigung sowie das genaue Vertragsende schriftlich.",
    opts.noWinback ? "Einer Kontaktaufnahme zu Werbe- oder Rückgewinnungszwecken widerspreche ich." : null,
    `Mit freundlichen Grüßen\n${name}`,
  ]
    .filter(Boolean)
    .join("\n\n");
  return {
    title: "Kündigungsschreiben",
    recipient: contract.provider,
    subject: `Kündigung ${contract.name} – Kundennummer ${number}`,
    body,
  };
}
