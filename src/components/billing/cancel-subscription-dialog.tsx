"use client";

import { CircleCheck, FlaskConical } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PLANS } from "@/config/plans";
import { SITE } from "@/config/site";
import { downloadText } from "@/lib/download";
import { formatCurrency, formatDate, formatTime } from "@/lib/format";
import { cancelSubscription, nextBillingDate } from "@/lib/store/actions";
import { useAppState } from "@/lib/store/store";
import { cn } from "@/lib/utils";
import { SaveLabel } from "@/components/native/save-label";

const REASONS = ["Zu teuer", "Brauche ich gerade nicht", "Mir fehlt eine Funktion", "Anderer Grund"];

/**
 * Kündigung nach § 312k BGB: eine Bestätigungsseite mit den nötigen
 * Angaben und ein eindeutig beschrifteter „Jetzt kündigen“-Button.
 * Keine Rückhalteangebote, keine Pflichtfelder, kein Umweg.
 */
export function CancelSubscriptionDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">{open && <Flow onClose={() => onOpenChange(false)} />}</DialogContent>
    </Dialog>
  );
}

function Flow({ onClose }: { onClose: () => void }) {
  const state = useAppState();
  const [reason, setReason] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ effectiveDate: string; reference: string; receivedAt: string; plan: string; price: number }>();
  if (!state) return null;

  const { profile } = state;
  const plan = PLANS[profile.plan];
  const name = `${profile.firstName} ${profile.lastName}`.trim();
  const effective = nextBillingDate(state).toISOString();

  const confirm = async () => {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 600));
    const res = cancelSubscription(reason);
    setDone({ ...res, receivedAt: new Date().toISOString(), plan: plan.name, price: plan.priceMonthly });
    setBusy(false);
  };

  if (done) {
    const receipt = [
      "Kündigungsbestätigung – KLARFALL",
      "",
      `Referenz: ${done.reference}`,
      `Eingegangen am: ${formatDate(done.receivedAt)}, ${formatTime(done.receivedAt)} Uhr`,
      "",
      `Vertrag: KLARFALL ${done.plan} (${formatCurrency(done.price)} / Monat)`,
      `Kund:in: ${name || "—"} · ${profile.email}`,
      "Art der Kündigung: ordentliche Kündigung",
      `Vertragsende: ${formatDate(done.effectiveDate)}`,
      "",
      "Bis zum Vertragsende stehen dir alle Leistungen zur Verfügung. Danach gilt der kostenlose Free-Tarif; deine Daten bleiben erhalten.",
      SITE.demoMode ? "\nHinweis: Demo-Modus – dies ist keine echte Vertragsbestätigung." : "",
    ].join("\n");

    return (
      <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="grid justify-items-center gap-4 py-2 text-center">
        <span className="grid size-14 place-items-center rounded-full bg-success-soft">
          <CircleCheck className="size-7 text-success-strong" />
        </span>
        <DialogHeader className="items-center text-center">
          <DialogTitle className="text-xl">Kündigung eingegangen</DialogTitle>
          <DialogDescription className="max-w-sm">
            Dein {done.plan}-Abo endet am <strong className="font-medium text-foreground">{formatDate(done.effectiveDate)}</strong>. Bis dahin nutzt du alles wie
            gewohnt, danach gilt Free – deine Daten bleiben erhalten.
          </DialogDescription>
        </DialogHeader>
        <dl className="w-full overflow-hidden rounded-2xl border border-border text-left text-sm">
          <div className="flex justify-between gap-4 px-4 py-2.5">
            <dt className="text-muted-foreground">Referenz</dt>
            <dd className="font-mono text-[13px]">{done.reference}</dd>
          </div>
          <div className="flex justify-between gap-4 border-t border-border px-4 py-2.5">
            <dt className="text-muted-foreground">Eingegangen</dt>
            <dd>
              {formatDate(done.receivedAt)}, {formatTime(done.receivedAt)} Uhr
            </dd>
          </div>
        </dl>
        <p className="text-xs text-muted-foreground">
          {SITE.demoMode
            ? "Demo-Modus: Es wurde keine E-Mail versendet. Speichere die Bestätigung bei Bedarf als Datei."
            : `Eine Bestätigung haben wir an ${profile.email} gesendet.`}
        </p>
        <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-center">
          <Button variant="outline" onClick={() => downloadText(`klarfall-kuendigung-${done.reference}.txt`, receipt)}>
            <SaveLabel native="Bestätigung sichern">Bestätigung speichern</SaveLabel>
          </Button>
          <Button onClick={onClose}>Fertig</Button>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="grid gap-5">
      <DialogHeader>
        <DialogTitle>Abo kündigen</DialogTitle>
        <DialogDescription>Bitte prüfe die Angaben. Mit einem Klick auf „Jetzt kündigen“ ist die Kündigung erledigt.</DialogDescription>
      </DialogHeader>

      <dl className="overflow-hidden rounded-2xl border border-border text-sm">
        {[
          ["Vertrag", `KLARFALL ${plan.name} · ${formatCurrency(plan.priceMonthly)} / Monat`],
          ["Name", name || "—"],
          ["E-Mail", profile.email],
          ["Art", "Ordentlich, zum nächstmöglichen Zeitpunkt"],
          ["Wirksam zum", formatDate(effective)],
        ].map(([k, v], i) => (
          <div key={k} className={cn("flex justify-between gap-4 px-4 py-2.5", i > 0 && "border-t border-border", i === 0 && "bg-surface-2/60")}>
            <dt className="shrink-0 text-muted-foreground">{k}</dt>
            <dd className="min-w-0 text-right font-medium [overflow-wrap:anywhere]">{v}</dd>
          </div>
        ))}
      </dl>

      <p className="text-sm text-muted-foreground">
        Bis zum {formatDate(effective)} behältst du alle Leistungen. Danach nutzt du automatisch den kostenlosen Free-Tarif – nichts wird gelöscht.
      </p>

      <fieldset>
        <legend className="text-sm font-medium">
          Magst du uns sagen, warum? <span className="font-normal text-muted-foreground">(optional)</span>
        </legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {REASONS.map((r) => {
            const active = reason === r;
            return (
              <button
                key={r}
                type="button"
                aria-pressed={active}
                onClick={() => setReason(active ? undefined : r)}
                className={cn(
                  "min-h-9 rounded-full border px-3 text-[13px] outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/40",
                  active ? "border-brand bg-brand-soft font-medium text-brand-strong" : "border-border hover:border-border-strong",
                )}
              >
                {r}
              </button>
            );
          })}
        </div>
      </fieldset>

      {SITE.demoMode && (
        <p className="flex items-start gap-2 rounded-xl border border-dashed border-border-strong p-3 text-xs text-muted-foreground">
          <FlaskConical className="mt-0.5 size-3.5 shrink-0" />
          Demo-Modus: Es wird nur der lokale Tarif umgestellt.
        </p>
      )}

      <DialogFooter>
        <Button variant="ghost" onClick={onClose}>
          Abbrechen
        </Button>
        <Button onClick={confirm} disabled={busy}>
          {busy && <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
          Jetzt kündigen
        </Button>
      </DialogFooter>
    </div>
  );
}
