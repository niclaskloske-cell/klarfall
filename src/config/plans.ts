import type { PlanId } from "@/types/domain";

/**
 * Zentrale Tarifkonfiguration – einzige Quelle für Preise, Limits und
 * Features. Wird von Pricing-Seite, Upgrade-Flow, Limits und Abo-Verwaltung
 * gleichermaßen genutzt.
 */

export interface PlanLimits {
  /** null = unbegrenzt */
  activeCases: number | null;
  analysesPerMonth: number;
  lettersPerMonth: number;
  storageBytes: number;
  familySeats: number;
}

export interface PlanDefinition {
  id: PlanId;
  name: string;
  tagline: string;
  /** Monatspreis in Cent */
  priceMonthly: number;
  limits: PlanLimits;
  features: string[];
  highlight?: boolean;
}

const MB = 1024 * 1024;
const GB = 1024 * MB;

export const PLANS: Record<PlanId, PlanDefinition> = {
  free: {
    id: "free",
    name: "Free",
    tagline: "Für gelegentliche Anliegen",
    priceMonthly: 0,
    limits: { activeCases: 2, analysesPerMonth: 5, lettersPerMonth: 3, storageBytes: 500 * MB, familySeats: 0 },
    features: [
      "2 aktive Fälle",
      "5 Dokumentenanalysen monatlich",
      "3 KI-Schreiben monatlich",
      "500 MB Speicher",
    ],
  },
  starter: {
    id: "starter",
    name: "Starter",
    tagline: "Für alles, was im Alltag anfällt",
    priceMonthly: 499,
    limits: { activeCases: 15, analysesPerMonth: 50, lettersPerMonth: 30, storageBytes: 5 * GB, familySeats: 0 },
    features: [
      "15 aktive Fälle",
      "50 Dokumentenanalysen monatlich",
      "30 KI-Schreiben monatlich",
      "5 GB Speicher",
      "Erweiterte Analysefunktionen",
    ],
  },
  pro: {
    id: "pro",
    name: "Pro",
    tagline: "Für dich und deine Familie",
    priceMonthly: 999,
    highlight: true,
    limits: { activeCases: null, analysesPerMonth: 200, lettersPerMonth: 100, storageBytes: 20 * GB, familySeats: 5 },
    features: [
      "Unbegrenzte aktive Fälle",
      "200 Dokumentenanalysen monatlich",
      "100 KI-Schreiben monatlich",
      "20 GB Speicher",
      "Familienfreigabe für bis zu 5 Personen",
      "Erweiterte KI-Funktionen",
    ],
  },
};

export const PLAN_ORDER: PlanId[] = ["free", "starter", "pro"];

export const planRank = (id: PlanId) => PLAN_ORDER.indexOf(id);

/** Zeilen für die Vergleichstabelle */
export const COMPARISON_ROWS: {
  label: string;
  group: string;
  values: Record<PlanId, string | boolean>;
}[] = [
  { group: "Nutzung", label: "Aktive Fälle", values: { free: "2", starter: "15", pro: "Unbegrenzt" } },
  { group: "Nutzung", label: "Dokumentenanalysen / Monat", values: { free: "5", starter: "50", pro: "200" } },
  { group: "Nutzung", label: "KI-Schreiben / Monat", values: { free: "3", starter: "30", pro: "100" } },
  { group: "Nutzung", label: "Speicher", values: { free: "500 MB", starter: "5 GB", pro: "20 GB" } },
  { group: "Funktionen", label: "Fristenüberwachung", values: { free: true, starter: true, pro: true } },
  { group: "Funktionen", label: "Vertragsübersicht & Kündigungshilfe", values: { free: true, starter: true, pro: true } },
  { group: "Funktionen", label: "Erweiterte Analysefunktionen", values: { free: false, starter: true, pro: true } },
  { group: "Funktionen", label: "Erweiterte KI-Funktionen", values: { free: false, starter: false, pro: true } },
  { group: "Familie", label: "Familienfreigabe", values: { free: false, starter: false, pro: "bis zu 5 Personen" } },
  { group: "Vertrauen", label: "Monatlich kündbar", values: { free: true, starter: true, pro: true } },
  { group: "Vertrauen", label: "Datenexport jederzeit", values: { free: true, starter: true, pro: true } },
];

/** Ab welcher Auslastung ein dezenter Hinweis erscheint */
export const USAGE_WARNING_THRESHOLD = 0.8;

/** Häufige Fragen zu Preisen – ehrlich und ohne Kleingedrucktes. */
export const PRICING_FAQ: { q: string; a: string }[] = [
  {
    q: "Kann ich jederzeit kündigen?",
    a: "Ja. Alle Tarife sind monatlich kündbar, ohne Mindestlaufzeit. Die Kündigung ist mit zwei Klicks unter Einstellungen → Abonnement möglich und gilt zum Ende des bezahlten Monats.",
  },
  {
    q: "Was passiert mit meinen Daten, wenn ich zu Free wechsle?",
    a: "Nichts geht verloren. Fälle, Dokumente und Verträge bleiben vollständig erhalten. Liegst du über den Grenzen von Free, kannst du bestehende Fälle weiter bearbeiten – neue legst du an, sobald wieder Platz ist.",
  },
  {
    q: "Wann wird abgerechnet?",
    a: "Ein Upgrade gilt sofort, abgerechnet wird monatlich im Voraus. Ein Wechsel in einen günstigeren Tarif gilt zum Ende des laufenden Monats – du verlierst keine bereits bezahlten Leistungen.",
  },
  {
    q: "Wie funktioniert die Familienfreigabe?",
    a: "Im Pro-Tarif kannst du bis zu vier weitere Personen einladen. Jede Person hat einen eigenen, privaten Bereich – Fälle und Dokumente sind nicht gegenseitig sichtbar. Die Abrechnung läuft über dein Konto.",
  },
  {
    q: "Ersetzt KLARFALL eine Rechtsberatung?",
    a: "Nein. KLARFALL hilft dir, Unterlagen zu ordnen, Fristen im Blick zu behalten und Schreiben vorzubereiten. Die Hinweise sind allgemeine Informationen und keine Rechtsberatung im Einzelfall. Für verbindliche Auskünfte wende dich an eine Verbraucherzentrale oder eine Anwaltskanzlei.",
  },
];
