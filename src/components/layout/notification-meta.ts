import { CalendarClock, FolderKanban, Gem, Info, ShieldCheck, type LucideIcon } from "lucide-react";
import type { NotificationKind } from "@/types/domain";

export const NOTIFICATION_META: Record<NotificationKind, { icon: LucideIcon; label: string; tone: string }> = {
  frist: { icon: CalendarClock, label: "Frist", tone: "bg-warning-soft text-warning-strong" },
  fall: { icon: FolderKanban, label: "Fall", tone: "bg-brand-soft text-brand-strong" },
  system: { icon: Info, label: "System", tone: "bg-surface-3 text-muted-foreground" },
  tarif: { icon: Gem, label: "Tarif", tone: "bg-violet-500/10 text-violet-600 dark:text-violet-300" },
  sicherheit: { icon: ShieldCheck, label: "Sicherheit", tone: "bg-success-soft text-success-strong" },
};
