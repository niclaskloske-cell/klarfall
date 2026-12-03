"use client";

import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck2,
  Check,
  Copy,
  FolderOpen,
  Info,
  Mail,
  MousePointerClick,
  Send,
  TriangleAlert,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { CONTRACT_CATEGORY_ICON, CONTRACT_CATEGORY_LABEL } from "@/config/case-meta";
import { cancellationLetter, CONTRACT_HINTS, describeContract, GENERAL_CONTRACT_HINT } from "@/lib/contracts";
import { downloadText, fullLetterText } from "@/lib/download";
import { formatCurrency, formatDate, formatDaysUntil } from "@/lib/format";
import { checkLimit } from "@/lib/permissions";
import { caseHref } from "@/lib/routes";
import { cancelContract, updateContract } from "@/lib/store/actions";
import { useAppState } from "@/lib/store/store";
import { emitUiEvent } from "@/lib/store/ui-events";
import { cn } from "@/lib/utils";
import type { Contract } from "@/types/domain";
import { SaveLabel } from "@/components/native/save-label";

const STEPS = ["Termin", "Schreiben", "Abschließen"] as const;

export function CancelContractDialog({
  contract,
  open,
  onOpenChange,
  onCompleted,
}: {
  contract?: Contract;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Wird vor dem Speichern aufgerufen, damit die Erfolgsansicht sichtbar bleibt */
  onCompleted?: (id: string) => void;
}) {
  return (
    <Dialog open={open && !!contract} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        {open && contract && <CancelFlow contract={contract} onCompleted={onCompleted} onClose={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function CancelFlow({ contract, onClose, onCompleted }: { contract: Contract; onClose: () => void; onCompleted?: (id: string) => void }) {
  const state = useAppState();
  const profile = state?.profile;
  const overview = useMemo(() => describeContract(contract), [contract]);
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState<"naechstmoeglich" | "datum">("naechstmoeglich");
  const [date, setDate] = useState(overview.dates.earliestEnd.toISOString().slice(0, 10));
  const [customerNumber, setCustomerNumber] = useState(contract.customerNumber ?? "");
  const [noWinback, setNoWinback] = useState(true);
  const [edited, setEdited] = useState<string | null>(null);
  const caseCheck = state ? checkLimit(state, "activeCases") : { ok: true as const };
  const [asCase, setAsCase] = useState(caseCheck.ok);
  const [done, setDone] = useState<{ caseId?: string; effective: string } | null>(null);

  const dateIso = mode === "datum" && date ? new Date(date).toISOString() : undefined;
  const dateTooEarly = !!dateIso && new Date(dateIso) < overview.dates.earliestEnd;
  const generated = cancellationLetter(contract, profile ?? { firstName: "", lastName: "" }, { date: dateIso, customerNumber, noWinback });
  const body = edited ?? generated.body;
  const letter = { ...generated, body };
  const placeholders = (body.match(/\[[^\]]+\]/g) ?? []).length;
  const Icon = CONTRACT_CATEGORY_ICON[contract.category];
  const hint = CONTRACT_HINTS[contract.category];

  const finish = (e: React.MouseEvent) => {
    onCompleted?.(contract.id);
    if (customerNumber.trim() && customerNumber.trim() !== contract.customerNumber) updateContract(contract.id, { customerNumber: customerNumber.trim() });
    const res = cancelContract(contract.id, { letter: { subject: letter.subject, body }, date: dateIso, createCase: asCase && caseCheck.ok });
    const effective = dateIso && !dateTooEarly ? dateIso : overview.dates.earliestEnd.toISOString();
    setDone({ caseId: res.caseId, effective });
    emitUiEvent({ type: "confetti", origin: { x: e.clientX, y: e.clientY } });
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(fullLetterText(letter, profile));
      toast.success("Schreiben kopiert");
    } catch {
      toast.error("Kopieren nicht möglich", { description: "Bitte markiere den Text und kopiere ihn manuell." });
    }
  };
  const download = () => downloadText(`Kuendigung_${contract.provider}.txt`, fullLetterText(letter, profile));

  if (done) {
    return (
      <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="grid gap-5">
        <div className="flex flex-col items-center gap-3 pt-2 text-center">
          <motion.span
            initial={{ scale: 0.6, rotate: -12 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 18 }}
            className="grid size-14 place-items-center rounded-2xl bg-success-soft text-success-strong"
          >
            <CalendarCheck2 className="size-6" />
          </motion.span>
          <DialogHeader className="items-center pr-0 text-center">
            <DialogTitle>Kündigung vorbereitet</DialogTitle>
            <DialogDescription>
              {contract.provider} · voraussichtliches Vertragsende {formatDate(done.effective)}
            </DialogDescription>
          </DialogHeader>
        </div>
        <ol className="grid gap-2.5 rounded-3xl border border-border p-4 text-sm">
          {[
            "Schreiben versenden – per Kündigungsbutton, E-Mail oder Einschreiben.",
            "Den Versandnachweis aufbewahren (Screenshot, Sendebestätigung oder Einlieferungsbeleg).",
            "Auf die schriftliche Bestätigung achten und sie hier als „bestätigt“ markieren.",
          ].map((t, i) => (
            <li key={i} className="flex gap-3">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface-3 text-xs font-semibold tabular-nums">{i + 1}</span>
              <span className="pt-0.5">{t}</span>
            </li>
          ))}
        </ol>
        <DialogFooter>
          <Button variant="outline" onClick={download}>
            <SaveLabel native="Schreiben teilen">Schreiben herunterladen</SaveLabel>
          </Button>
          {done.caseId ? (
            <Button asChild>
              <Link href={caseHref(done.caseId)}>
                <FolderOpen /> Zum Fall
              </Link>
            </Button>
          ) : (
            <Button onClick={onClose}>Fertig</Button>
          )}
        </DialogFooter>
      </motion.div>
    );
  }

  return (
    <div className="grid gap-5">
      <DialogHeader>
        <DialogTitle>Vertrag kündigen</DialogTitle>
        <DialogDescription className="sr-only">Kündigung in drei Schritten vorbereiten</DialogDescription>
      </DialogHeader>

      {/* Fortschritt */}
      <ol className="grid grid-cols-3 gap-2" aria-label="Schritte">
        {STEPS.map((label, i) => (
          <li key={label} aria-current={i === step ? "step" : undefined} className="grid gap-1.5">
            <span className={cn("h-1 rounded-full transition-colors duration-300", i <= step ? "bg-brand" : "bg-surface-3")} />
            <span className={cn("text-xs", i === step ? "font-medium text-foreground" : "text-muted-foreground")}>
              {i + 1}. {label}
            </span>
          </li>
        ))}
      </ol>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={step} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.2 }} className="grid gap-4">
          {step === 0 && (
            <>
              <div className="flex items-center gap-3 rounded-2xl border border-border p-3.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-2">
                  <Icon className="size-[18px] text-muted-foreground" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{contract.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {contract.provider} · {CONTRACT_CATEGORY_LABEL[contract.category]}
                  </p>
                </div>
                {contract.monthlyCost > 0 && <p className="text-sm font-semibold tabular-nums">{formatCurrency(contract.monthlyCost)}</p>}
              </div>

              <dl className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-surface-2 p-3.5">
                  <dt className="text-xs text-muted-foreground">Kündigung eingehen bis</dt>
                  <dd className="mt-1 text-sm font-semibold">
                    {overview.deadlineDays !== undefined ? formatDate(overview.dates.deadline.toISOString()) : "Jederzeit"}
                  </dd>
                  {overview.deadlineDays !== undefined && (
                    <dd className={cn("text-xs", overview.urgency === "high" ? "font-medium text-destructive-strong" : "text-muted-foreground")}>
                      {formatDaysUntil(overview.dates.deadline.toISOString())}
                    </dd>
                  )}
                </div>
                <div className="rounded-2xl bg-surface-2 p-3.5">
                  <dt className="text-xs text-muted-foreground">Frühestes Vertragsende</dt>
                  <dd className="mt-1 text-sm font-semibold">{formatDate(overview.dates.earliestEnd.toISOString())}</dd>
                  {contract.monthlyCost > 0 && <dd className="text-xs text-muted-foreground">spart {formatCurrency(contract.monthlyCost * 12)} im Jahr</dd>}
                </div>
              </dl>

              <fieldset className="grid gap-2">
                <legend className="mb-2 text-sm font-medium">Kündigen zum …</legend>
                {(
                  [
                    { id: "naechstmoeglich", title: "nächstmöglichen Zeitpunkt", desc: "Empfohlen – der Anbieter muss den frühesten Termin wählen." },
                    { id: "datum", title: "bestimmten Datum", desc: "Mit Zusatz: hilfsweise zum nächstmöglichen Zeitpunkt." },
                  ] as const
                ).map((o) => (
                  <label
                    key={o.id}
                    className={cn(
                      "flex cursor-pointer gap-3 rounded-2xl border p-3.5 transition-colors has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/40",
                      mode === o.id ? "border-brand bg-brand-soft/60" : "border-border hover:border-border-strong",
                    )}
                  >
                    <input type="radio" name="cancel-mode" value={o.id} checked={mode === o.id} onChange={() => setMode(o.id)} className="sr-only" />
                    <span className={cn("mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full border-2", mode === o.id ? "border-brand" : "border-border-strong")}>
                      {mode === o.id && <span className="size-2 rounded-full bg-brand" />}
                    </span>
                    <span>
                      <span className="block text-sm font-medium">{o.title}</span>
                      <span className="block text-xs text-muted-foreground">{o.desc}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
              {mode === "datum" && (
                <div className="grid gap-2">
                  <label htmlFor="cancel-date" className="text-sm font-medium">
                    Gewünschtes Vertragsende
                  </label>
                  <Input id="cancel-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-describedby="cancel-date-hint" />
                  <p id="cancel-date-hint" className={cn("text-xs", dateTooEarly ? "font-medium text-warning-strong" : "text-muted-foreground")}>
                    {dateTooEarly
                      ? `Laut deinen Angaben ist das frühestens zum ${formatDate(overview.dates.earliestEnd.toISOString())} möglich – das Schreiben enthält dafür den Zusatz „hilfsweise“.`
                      : "Liegt das Datum vor dem frühesten Termin, gilt der nächstmögliche Zeitpunkt."}
                  </p>
                </div>
              )}

              <details className="group rounded-2xl bg-surface-2/70 p-3.5 text-xs text-muted-foreground">
                <summary className="flex cursor-pointer list-none items-center gap-2 font-medium text-foreground">
                  <Info className="size-3.5" /> Gut zu wissen
                  <span className="ml-auto text-muted-foreground group-open:hidden">Mehr</span>
                </summary>
                <div className="mt-2 space-y-2 leading-relaxed">
                  {hint && <p>{hint}</p>}
                  <p>{GENERAL_CONTRACT_HINT}</p>
                  <p>Die Termine sind eine Orientierung aus deinen Angaben. Maßgeblich sind deine Vertragsbedingungen – das ist keine Rechtsberatung.</p>
                </div>
              </details>
            </>
          )}

          {step === 1 && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <label htmlFor="cancel-customer" className="flex justify-between text-sm font-medium">
                    Kundennummer <span className="text-xs font-normal text-muted-foreground">empfohlen</span>
                  </label>
                  <Input
                    id="cancel-customer"
                    value={customerNumber}
                    onChange={(e) => {
                      setCustomerNumber(e.target.value);
                      setEdited(null);
                    }}
                    placeholder="z. B. TN-12345"
                    autoComplete="off"
                  />
                </div>
                <label className="flex items-center justify-between gap-3 rounded-2xl border border-border p-3 sm:self-end">
                  <span className="text-sm">
                    <span className="block font-medium">Keine Rückgewinnung</span>
                    <span className="block text-xs text-muted-foreground">Werbeanrufen widersprechen</span>
                  </span>
                  <Switch
                    checked={noWinback}
                    onCheckedChange={(v) => {
                      setNoWinback(v);
                      setEdited(null);
                    }}
                    aria-label="Kontaktaufnahme zu Rückgewinnungszwecken widersprechen"
                  />
                </label>
              </div>
              <div className="grid gap-2">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="cancel-body" className="text-sm font-medium">
                    Dein Schreiben
                  </label>
                  {edited !== null && (
                    <button type="button" onClick={() => setEdited(null)} className="text-xs font-medium text-brand-strong hover:underline">
                      Vorlage wiederherstellen
                    </button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  An: {letter.recipient} · Betreff: {letter.subject}
                </p>
                <Textarea id="cancel-body" value={body} onChange={(e) => setEdited(e.target.value)} rows={11} className="min-h-56 font-[450] leading-relaxed" />
                <p className={cn("text-xs", placeholders ? "font-medium text-warning-strong" : "text-success-strong")} aria-live="polite">
                  {placeholders ? `Noch ${placeholders} Platzhalter in [eckigen Klammern] ausfüllen.` : "Alle Platzhalter sind ausgefüllt."}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" onClick={copy}>
                  <Copy /> Kopieren
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={download}>
                  <SaveLabel native="Als Text teilen">Als Text speichern</SaveLabel>
                </Button>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <p className="text-sm text-muted-foreground">So kommt deine Kündigung nachweisbar an:</p>
              <ul className="grid gap-2">
                {[
                  { icon: MousePointerClick, title: "Kündigungsbutton", desc: "Bei online geschlossenen Verträgen auf der Website des Anbieters – Bestätigung speichern." },
                  { icon: Mail, title: "E-Mail oder Kontaktformular", desc: "Schnell und meist ausreichend – um eine Eingangsbestätigung bitten." },
                  { icon: Send, title: "Einschreiben", desc: "Der sicherste Nachweis, wenn es knapp wird oder Streit droht." },
                ].map((o) => (
                  <li key={o.title} className="flex gap-3 rounded-2xl border border-border p-3.5">
                    <o.icon className="mt-0.5 size-4 shrink-0 text-brand-strong" />
                    <span>
                      <span className="block text-sm font-medium">{o.title}</span>
                      <span className="block text-xs text-muted-foreground">{o.desc}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <label className={cn("flex gap-3 rounded-2xl bg-surface-2 p-3.5", caseCheck.ok ? "cursor-pointer" : "opacity-80")}>
                <Checkbox checked={asCase} onCheckedChange={(v) => setAsCase(v === true)} disabled={!caseCheck.ok} className="mt-0.5" />
                <span>
                  <span className="block text-sm font-medium">Als Fall anlegen</span>
                  <span className="block text-xs text-muted-foreground">
                    {caseCheck.ok
                      ? "Mit Schreiben und einer Erinnerung, die Bestätigung in 14 Tagen zu prüfen."
                      : "Dein Tarif erlaubt gerade keine weiteren aktiven Fälle. Die Kündigung wird trotzdem vorbereitet."}
                  </span>
                </span>
              </label>
              {placeholders > 0 && (
                <p className="flex gap-2 text-xs font-medium text-warning-strong">
                  <TriangleAlert className="mt-px size-3.5 shrink-0" /> Dein Schreiben enthält noch {placeholders} Platzhalter – fülle sie vor dem Versand aus.
                </p>
              )}
            </>
          )}
        </motion.div>
      </AnimatePresence>

      <DialogFooter className="sticky -bottom-6 z-10 -mx-6 -mb-6 border-t border-border bg-popover/95 px-6 pt-3 pb-6 backdrop-blur">
        {step > 0 ? (
          <Button variant="ghost" onClick={() => setStep((s) => s - 1)}>
            <ArrowLeft /> Zurück
          </Button>
        ) : (
          <Button variant="ghost" onClick={onClose}>
            Abbrechen
          </Button>
        )}
        {step < 2 ? (
          <Button onClick={() => setStep((s) => s + 1)}>
            Weiter <ArrowRight />
          </Button>
        ) : (
          <Button variant="brand" onClick={finish}>
            <Check /> Kündigung vorbereiten
          </Button>
        )}
      </DialogFooter>
      <p className="sr-only" aria-live="polite">
        Schritt {step + 1} von 3: {STEPS[step]}
      </p>
    </div>
  );
}
