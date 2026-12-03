"use client";

import { FileJson, HardDrive, MessagesSquare, RotateCcw, ShieldCheck, Trash2, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { PageSkeleton } from "@/components/states/states";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PLANS } from "@/config/plans";
import { SITE } from "@/config/site";
import { BILLING_COPY, useBillingChannel } from "@/lib/billing";
import { downloadText } from "@/lib/download";
import { formatBytes } from "@/lib/format";
import { clearConversations, deleteAccount, exportData, resetDemoData, updatePreferences } from "@/lib/store/actions";
import { useAppState } from "@/lib/store/store";
import { SettingRow, SettingsPage, SettingsSection, SwitchRow } from "./settings-shell";
import { SaveLabel } from "@/components/native/save-label";

export function PrivacySettings() {
  const state = useAppState();
  const channel = useBillingChannel();
  const [confirm, setConfirm] = useState<"chats" | "reset" | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  if (!state) return <PageSkeleton rows={2} />;

  const prefs = state.profile.preferences;
  const stats = [
    { label: "Fälle", value: state.cases.length },
    { label: "Dokumente", value: state.documents.length, extra: formatBytes(state.usage.storageBytes) },
    { label: "Verträge", value: state.contracts.length },
    { label: "Gespräche", value: state.conversations.length },
  ];

  const exportNow = () => {
    const date = new Date().toISOString().slice(0, 10);
    downloadText(`klarfall-export-${date}.json`, exportData(), "application/json");
    toast.success("Export erstellt", { description: "Alle Angaben als JSON. Originaldateien lädst du einzeln unter Dokumente herunter." });
  };

  return (
    <SettingsPage title="Datenschutz & Daten" description="Deine Daten gehören dir. Hier siehst du, was gespeichert ist, und entscheidest, was damit passiert.">
      <SettingsSection title="Wo deine Daten liegen" bare>
        <div className="surface rounded-3xl p-4 sm:p-5">
          <div className="flex gap-3.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-success-soft text-success-strong">
              {SITE.demoMode ? <HardDrive className="size-5" /> : <ShieldCheck className="size-5" />}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium">{SITE.demoMode ? "Nur auf diesem Gerät" : "In deinem KLARFALL-Konto"}</p>
              <p className="mt-0.5 text-[13px] text-muted-foreground">
                {SITE.demoMode
                  ? "Im Demo-Modus liegen alle Angaben im Speicher dieses Browsers, Dateien in seiner lokalen Datenbank. Nichts wird an einen Server oder eine KI übertragen."
                  : "Gespeichert beim Hosting-Anbieter laut Datenschutzerklärung. Inhalte gehen nur zur Beantwortung deiner Anfrage an den KI-Dienst und werden dort nicht zum Training verwendet."}
              </p>
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="rounded-2xl bg-surface-2 px-3 py-2.5">
                <dt className="text-xs text-muted-foreground">{s.label}</dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums">
                  {s.value}
                  {s.extra && <span className="ml-1.5 text-xs font-normal text-muted-foreground">{s.extra}</span>}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </SettingsSection>

      <SettingsSection
        title="Einwilligungen"
        footer={
          <>
            Wir verwenden keine Tracking-Cookies und keine Werbe-Tracker. Details in der{" "}
            <Link href="/datenschutz/" className="font-medium text-foreground underline underline-offset-2">
              Datenschutzerklärung
            </Link>
            .
          </>
        }
      >
        <SwitchRow
          title="Anonyme Nutzungsstatistik"
          description={`Hilft uns zu verstehen, welche Funktionen genutzt werden – ohne Inhalte deiner Fälle oder Dokumente. Standardmäßig aus.${SITE.demoMode ? " Im Demo-Modus wird nichts erhoben." : ""}`}
          checked={prefs.analyticsOptIn}
          onCheckedChange={(v) => {
            updatePreferences({ analyticsOptIn: v });
            toast(v ? "Danke! Einwilligung erteilt." : "Einwilligung widerrufen", { description: v ? "Du kannst sie jederzeit hier widerrufen." : undefined });
          }}
        />
      </SettingsSection>

      <SettingsSection title="Deine Daten" description="Auskunft und Datenübertragbarkeit nach Art. 15 und 20 DSGVO.">
        <SettingRow
          title={
            <span className="inline-flex items-center gap-2">
              <FileJson className="size-4 text-muted-foreground" /> Daten exportieren
            </span>
          }
          description="Alle Fälle, Verträge, Notizen, Fristen und Einstellungen als maschinenlesbare JSON-Datei."
          control={
            <Button variant="outline" size="sm" onClick={exportNow}>
              <SaveLabel native="Exportieren">Export</SaveLabel>
            </Button>
          }
        />
        <SettingRow
          title={
            <span className="inline-flex items-center gap-2">
              <MessagesSquare className="size-4 text-muted-foreground" /> KI-Gesprächsverläufe
            </span>
          }
          description={
            state.conversations.length
              ? `${state.conversations.length} gespeicherte ${state.conversations.length === 1 ? "Unterhaltung" : "Unterhaltungen"}. Daraus angelegte Fälle bleiben erhalten.`
              : "Keine gespeicherten Unterhaltungen."
          }
          control={
            <Button variant="outline" size="sm" disabled={!state.conversations.length} onClick={() => setConfirm("chats")}>
              Löschen
            </Button>
          }
        />
        {SITE.demoMode && (
          <SettingRow
            title={
              <span className="inline-flex items-center gap-2">
                <RotateCcw className="size-4 text-muted-foreground" /> Demo-Daten zurücksetzen
              </span>
            }
            description="Stellt die Beispieldaten wieder her. Eigene Einträge und Dateien gehen dabei verloren."
            control={
              <Button variant="outline" size="sm" onClick={() => setConfirm("reset")}>
                Zurücksetzen
              </Button>
            }
          />
        )}
      </SettingsSection>

      <SettingsSection title="Konto löschen" description="Recht auf Löschung nach Art. 17 DSGVO.">
        <SettingRow
          title="Konto und alle Daten löschen"
          description="Fälle, Dokumente, Verträge und Einstellungen werden unwiderruflich entfernt."
          control={
            <Button variant="destructive-ghost" size="sm" onClick={() => setDeleteOpen(true)}>
              <Trash2 /> Löschen
            </Button>
          }
        />
      </SettingsSection>

      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm === "chats" ? "Alle Gesprächsverläufe löschen?" : "Demo-Daten zurücksetzen?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirm === "chats"
                ? "Die Unterhaltungen mit dem KI-Assistenten werden entfernt. Fälle, Schreiben und Dokumente, die daraus entstanden sind, bleiben erhalten."
                : "Alle Änderungen, eigenen Fälle und hochgeladenen Dateien auf diesem Gerät werden durch die Beispieldaten ersetzt."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Abbrechen</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (confirm === "chats") {
                  clearConversations();
                  toast.success("Gesprächsverläufe gelöscht");
                } else {
                  resetDemoData();
                  toast.success("Demo-Daten wiederhergestellt");
                }
                setConfirm(null);
              }}
            >
              {confirm === "chats" ? "Verläufe löschen" : "Zurücksetzen"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <DeleteAccountDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onExport={exportNow}
        storeNote={PLANS[state.profile.plan].priceMonthly > 0 && channel !== "web" ? BILLING_COPY[channel].provider : undefined}
        paid={PLANS[state.profile.plan].priceMonthly > 0}
      />
    </SettingsPage>
  );
}

function DeleteAccountDialog({
  open,
  onOpenChange,
  onExport,
  storeNote,
  paid,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onExport: () => void;
  storeNote?: string;
  paid: boolean;
}) {
  const [ack, setAck] = useState(false);
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true);
    await deleteAccount();
    // Vollständiger Neustart, damit nichts mehr im Arbeitsspeicher liegt.
    window.location.replace("/?konto=geloescht");
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) setAck(false);
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <span className="mb-1 grid size-11 place-items-center rounded-2xl bg-destructive-soft">
            <TriangleAlert className="size-5 text-destructive-strong" />
          </span>
          <DialogTitle>Konto endgültig löschen?</DialogTitle>
          <DialogDescription>
            Alle Fälle, Dokumente, Verträge, Gesprächsverläufe und Einstellungen werden gelöscht. Das lässt sich nicht rückgängig machen.
          </DialogDescription>
        </DialogHeader>
        <ul className="space-y-2 text-sm">
          <li className="flex gap-2">
            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-muted-foreground" />
            <span>
              Tipp: Sichere vorher deine Daten mit dem{" "}
              <button type="button" onClick={onExport} className="font-medium text-brand-strong underline underline-offset-2">
                Export
              </button>
              .
            </span>
          </li>
          {paid && (
            <li className="flex gap-2">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-muted-foreground" />
              <span>
                {storeNote
                  ? `Dein Abo läuft über deinen ${storeNote} – bitte kündige es dort zusätzlich, sonst wird es weiter abgerechnet.`
                  : "Dein Abo wird mit der Löschung sofort beendet."}
              </span>
            </li>
          )}
        </ul>
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border p-3.5 text-sm">
          <Checkbox checked={ack} onCheckedChange={(v) => setAck(v === true)} className="mt-0.5" />
          <span>Ich verstehe, dass meine Daten unwiderruflich gelöscht werden.</span>
        </label>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Abbrechen
          </Button>
          <Button variant="destructive" disabled={!ack || busy} onClick={remove}>
            {busy && <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
            Konto löschen
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
