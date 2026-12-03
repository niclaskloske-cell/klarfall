import {
  Bot,
  FileSignature,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Settings,
  type LucideIcon,
} from "lucide-react";

export const SITE = {
  name: "KLARFALL",
  claim: "Deine Rechte. Deine Klarheit.",
  description:
    "KLARFALL hilft dir, Reklamationen, Verträge, Kündigungen, Rechnungen und Fristen an einem Ort zu verwalten – verständlich, sicher und mit KI-Unterstützung.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  /** Klar gekennzeichneter Demo-Betrieb ohne angebundenes Backend */
  demoMode: process.env.NEXT_PUBLIC_DATA_SOURCE !== "supabase",
  /** Support-Kontakt; ohne Angabe blendet die App den Kontakt-Button aus. */
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "",
} as const;

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Kurzlabel für die mobile Bottom-Navigation */
  short?: string;
  shortcut?: string;
}

export const APP_NAV: NavItem[] = [
  { href: "/uebersicht", label: "Übersicht", short: "Übersicht", icon: LayoutDashboard, shortcut: "G U" },
  { href: "/faelle", label: "Meine Fälle", short: "Fälle", icon: FolderKanban, shortcut: "G F" },
  { href: "/assistent", label: "KI-Assistent", short: "Assistent", icon: Bot, shortcut: "G A" },
  { href: "/dokumente", label: "Dokumente", short: "Dokumente", icon: FileText, shortcut: "G D" },
  { href: "/vertraege", label: "Verträge", short: "Verträge", icon: FileSignature, shortcut: "G V" },
  { href: "/einstellungen", label: "Einstellungen", short: "Einstellungen", icon: Settings, shortcut: "G E" },
];

/** Max. 5 Einträge mobil – der fünfte öffnet das „Mehr“-Menü. */
export const MOBILE_PRIMARY = ["/uebersicht", "/faelle", "/assistent", "/dokumente"];


export const APP_VERSION = "0.1.0";
