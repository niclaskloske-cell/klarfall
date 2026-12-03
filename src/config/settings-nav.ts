import { Bell, CreditCard, Palette, ShieldCheck, SlidersHorizontal, UserRound, Users, type LucideIcon } from "lucide-react";

export interface SettingsNavItem {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
}

export const SETTINGS_NAV: SettingsNavItem[] = [
  { href: "/einstellungen/", label: "Allgemein", description: "Konto, Hilfe und App-Infos", icon: SlidersHorizontal },
  { href: "/einstellungen/profil/", label: "Profil", description: "Name, E-Mail, Passwort und Abzeichen", icon: UserRound },
  { href: "/einstellungen/abonnement/", label: "Abonnement", description: "Tarif, Nutzung und Kündigung", icon: CreditCard },
  { href: "/einstellungen/familie/", label: "Familie", description: "Personen einladen und verwalten", icon: Users },
  { href: "/einstellungen/benachrichtigungen/", label: "Benachrichtigungen", description: "Erinnerungen und Kanäle", icon: Bell },
  { href: "/einstellungen/darstellung/", label: "Darstellung", description: "Hell, Dunkel und Bewegung", icon: Palette },
  { href: "/einstellungen/datenschutz/", label: "Datenschutz & Daten", description: "Einwilligungen, Export und Löschung", icon: ShieldCheck },
];
