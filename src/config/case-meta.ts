import {
  Banknote,
  CircleHelp,
  Dumbbell,
  FileSignature,
  FileX2,
  Newspaper,
  PackageX,
  Plane,
  ShieldAlert,
  Smartphone,
  Tv,
  Umbrella,
  Undo2,
  Wifi,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { CaseCategory, CaseStatus, ContractCategory, DocumentKind, Priority } from "@/types/domain";

export interface StatusMeta {
  label: string;
  description: string;
  /** Position im Ablauf (für die Status-Schiene) */
  step: number;
  dot: string;
  badge: string;
}

export const STATUS_FLOW: CaseStatus[] = [
  "neu",
  "in_bearbeitung",
  "schreiben_vorbereitet",
  "versendet",
  "antwort_ausstehend",
  "geloest",
];

export const STATUS_META: Record<CaseStatus, StatusMeta> = {
  neu: {
    label: "Neu",
    description: "Fall angelegt, noch nicht bearbeitet",
    step: 0,
    dot: "bg-brand",
    badge: "bg-brand-soft text-brand-strong ring-brand/20",
  },
  in_bearbeitung: {
    label: "In Bearbeitung",
    description: "Du sammelst Informationen und Belege",
    step: 1,
    dot: "bg-indigo-500",
    badge: "bg-indigo-500/10 text-indigo-700 ring-indigo-500/20 dark:text-indigo-300",
  },
  schreiben_vorbereitet: {
    label: "Schreiben vorbereitet",
    description: "Ein Schreiben ist entworfen und kann versendet werden",
    step: 2,
    dot: "bg-violet-500",
    badge: "bg-violet-500/10 text-violet-700 ring-violet-500/20 dark:text-violet-300",
  },
  versendet: {
    label: "Versendet",
    description: "Dein Schreiben ist unterwegs",
    step: 3,
    dot: "bg-sky-500",
    badge: "bg-sky-500/10 text-sky-700 ring-sky-500/20 dark:text-sky-300",
  },
  antwort_ausstehend: {
    label: "Antwort ausstehend",
    description: "Du wartest auf eine Reaktion des Unternehmens",
    step: 4,
    dot: "bg-warning",
    badge: "bg-warning-soft text-warning-strong ring-warning/25",
  },
  geloest: {
    label: "Gelöst",
    description: "Dein Anliegen wurde geklärt",
    step: 5,
    dot: "bg-success",
    badge: "bg-success-soft text-success-strong ring-success/25",
  },
  geschlossen: {
    label: "Geschlossen",
    description: "Fall archiviert",
    step: 5,
    dot: "bg-muted-foreground",
    badge: "bg-muted text-muted-foreground ring-border",
  },
};

export interface CategoryMeta {
  label: string;
  icon: LucideIcon;
  tint: string;
}

export const CATEGORY_META: Record<CaseCategory, CategoryMeta> = {
  reklamation: { label: "Reklamation", icon: PackageX, tint: "from-sky-400/20 to-brand/20 text-brand-strong" },
  kuendigung: { label: "Kündigung", icon: FileX2, tint: "from-violet-400/20 to-indigo-500/20 text-violet-600 dark:text-violet-300" },
  rechnung: { label: "Rechnung", icon: Banknote, tint: "from-emerald-400/20 to-teal-500/20 text-success-strong" },
  betrug: { label: "Betrugsverdacht", icon: ShieldAlert, tint: "from-rose-400/20 to-orange-400/20 text-destructive-strong" },
  widerruf: { label: "Widerruf", icon: Undo2, tint: "from-amber-300/25 to-orange-400/20 text-warning-strong" },
  reise: { label: "Reise & Flug", icon: Plane, tint: "from-cyan-400/20 to-sky-500/20 text-sky-600 dark:text-sky-300" },
  sonstiges: { label: "Sonstiges", icon: CircleHelp, tint: "from-slate-300/30 to-slate-400/20 text-muted-foreground" },
};

export const PRIORITY_META: Record<Priority, { label: string; className: string; bars: number }> = {
  niedrig: { label: "Niedrig", className: "text-muted-foreground", bars: 1 },
  mittel: { label: "Mittel", className: "text-warning-strong", bars: 2 },
  hoch: { label: "Hoch", className: "text-destructive-strong", bars: 3 },
};

export const DOCUMENT_KIND_LABEL: Record<DocumentKind, string> = {
  rechnung: "Rechnung",
  vertrag: "Vertrag",
  kaufbeleg: "Kaufbeleg",
  schreiben: "Schreiben",
  foto: "Foto",
  sonstiges: "Sonstiges",
};

export const CONTRACT_CATEGORY_ICON: Record<ContractCategory, LucideIcon> = {
  mobilfunk: Smartphone,
  internet: Wifi,
  streaming: Tv,
  fitness: Dumbbell,
  versicherung: Umbrella,
  energie: Zap,
  zeitschrift: Newspaper,
  sonstiges: FileSignature,
};

/** Typische Konditionen als Startwerte im Formular – immer mit dem eigenen Vertrag abgleichen. */
export const CONTRACT_PRESETS: Partial<Record<ContractCategory, { minTermMonths: number; noticeMonths: number; renewal: "monatlich" | "jaehrlich" }>> = {
  mobilfunk: { minTermMonths: 24, noticeMonths: 1, renewal: "monatlich" },
  internet: { minTermMonths: 24, noticeMonths: 1, renewal: "monatlich" },
  streaming: { minTermMonths: 0, noticeMonths: 0, renewal: "monatlich" },
  fitness: { minTermMonths: 12, noticeMonths: 1, renewal: "monatlich" },
  versicherung: { minTermMonths: 12, noticeMonths: 3, renewal: "jaehrlich" },
  energie: { minTermMonths: 12, noticeMonths: 1, renewal: "monatlich" },
  zeitschrift: { minTermMonths: 0, noticeMonths: 1, renewal: "monatlich" },
};

export const CONTRACT_CATEGORY_LABEL: Record<ContractCategory, string> = {
  mobilfunk: "Mobilfunk",
  internet: "Internet",
  streaming: "Streaming",
  fitness: "Fitness",
  versicherung: "Versicherung",
  energie: "Energie",
  zeitschrift: "Abo & Zeitschrift",
  sonstiges: "Sonstiges",
};

export const isActiveStatus = (status: CaseStatus) => status !== "geloest" && status !== "geschlossen";
