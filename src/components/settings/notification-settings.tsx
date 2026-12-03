"use client";

import { ArrowRight, BellRing } from "lucide-react";
import Link from "next/link";
import { useId, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { PageSkeleton } from "@/components/states/states";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SITE } from "@/config/site";
import { syncDeadlineReminders, updatePreferences } from "@/lib/store/actions";
import { useAppState } from "@/lib/store/store";
import { SettingRow, SettingsPage, SettingsSection, SwitchRow } from "./settings-shell";

const LEAD_OPTIONS = [1, 3, 7, 14];

type Permission = NotificationPermission | "unsupported" | "unknown";
const noop = () => () => undefined;
const readPermission = (): Permission => (typeof Notification === "undefined" ? "unsupported" : Notification.permission);

const PERMISSION_LABEL: Record<Permission, string> = {
  granted: "Erlaubt",
  denied: "Im Browser blockiert",
  default: "Noch nicht gefragt",
  unsupported: "Von diesem Browser nicht unterstützt",
  unknown: "",
};

export function NotificationSettings() {
  const state = useAppState();
  // Wird bei jedem Rendern frisch gelesen – nach der Abfrage rendert die Seite über den Store neu.
  const permission = useSyncExternalStore(noop, readPermission, () => "unknown" as Permission);
  const leadId = useId();
  if (!state) return <PageSkeleton rows={2} />;
  const prefs = state.profile.preferences;

  const togglePush = async (on: boolean) => {
    if (!on) {
      updatePreferences({ pushNotifications: false });
      return;
    }
    if (typeof Notification === "undefined") {
      toast("Push wird hier nicht unterstützt", { description: "In der KLARFALL-App für iOS und Android erhältst du Push-Benachrichtigungen." });
      return;
    }
    const result = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
    if (result === "granted") {
      updatePreferences({ pushNotifications: true });
      toast.success("Push-Benachrichtigungen aktiviert");
    } else {
      updatePreferences({ pushNotifications: false });
      toast("Benachrichtigungen sind blockiert", { description: "Du kannst sie in den Einstellungen deines Browsers oder Geräts erlauben." });
    }
  };

  const changeLead = (value: string) => {
    updatePreferences({ deadlineReminderDays: Number(value) });
    const added = syncDeadlineReminders();
    toast.success("Vorlauf gespeichert", {
      description: added ? `${added} ${added === 1 ? "Frist liegt" : "Fristen liegen"} jetzt im Erinnerungsfenster – du findest sie bei den Benachrichtigungen.` : undefined,
    });
  };

  return (
    <SettingsPage title="Benachrichtigungen" description="Wir melden uns, wenn es wichtig ist – nicht öfter.">
      <SettingsSection title="Fristen">
        <SettingRow
          title="Vorlauf für Erinnerungen"
          htmlFor={leadId}
          description="So viele Tage vor Ablauf einer Frist melden wir uns."
          control={
            <Select value={String(prefs.deadlineReminderDays)} onValueChange={changeLead}>
              <SelectTrigger id={leadId} className="w-[7.5rem]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                {LEAD_OPTIONS.map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n === 1 ? "1 Tag" : `${n} Tage`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          }
        />
        <SwitchRow
          title="Wochenüberblick"
          description="Montags eine kurze Zusammenfassung: offene Fälle, anstehende Fristen, Antworten."
          checked={prefs.weeklySummary}
          onCheckedChange={(v) => updatePreferences({ weeklySummary: v })}
        />
      </SettingsSection>

      <SettingsSection
        title="Kanäle"
        footer={
          SITE.demoMode
            ? "Demo-Modus: E-Mails werden nicht versendet. Erinnerungen erscheinen in der App und – wenn erlaubt – als Browser-Benachrichtigung."
            : "Sicherheitsrelevante Hinweise, etwa zu einer neuen Anmeldung, senden wir immer per E-Mail."
        }
      >
        <SwitchRow
          title="E-Mail"
          description={`An ${state.profile.email}`}
          checked={prefs.emailNotifications}
          onCheckedChange={(v) => updatePreferences({ emailNotifications: v })}
        />
        <SwitchRow
          title="Push-Benachrichtigungen"
          description={
            <>
              Auf diesem Gerät{permission !== "unknown" && <> · {PERMISSION_LABEL[permission]}</>}
            </>
          }
          checked={prefs.pushNotifications && permission === "granted"}
          onCheckedChange={togglePush}
          disabled={permission === "unsupported"}
        />
      </SettingsSection>

      <SettingsSection title="Neuigkeiten">
        <SwitchRow
          title="Produktneuigkeiten"
          description="Höchstens einmal im Monat: neue Funktionen und Tipps. Jederzeit abbestellbar."
          checked={prefs.productNews}
          onCheckedChange={(v) => updatePreferences({ productNews: v })}
        />
      </SettingsSection>

      <Link
        href="/benachrichtigungen/"
        className="surface group flex items-center gap-3.5 rounded-3xl p-4 outline-none transition-shadow hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/40 sm:p-5"
      >
        <span className="grid size-10 place-items-center rounded-2xl bg-brand-soft text-brand-strong">
          <BellRing className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">Alle Benachrichtigungen</span>
          <span className="block text-[13px] text-muted-foreground">
            {state.notifications.filter((n) => !n.read).length} ungelesen · {state.notifications.length} insgesamt
          </span>
        </span>
        <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
      </Link>
    </SettingsPage>
  );
}
