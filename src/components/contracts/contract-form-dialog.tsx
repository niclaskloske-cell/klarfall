"use client";

import { CalendarClock, Check, Info } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CONTRACT_CATEGORY_ICON, CONTRACT_CATEGORY_LABEL, CONTRACT_PRESETS } from "@/config/case-meta";
import { computeContractDates } from "@/lib/contracts";
import { formatDate } from "@/lib/format";
import { addContract, updateContract } from "@/lib/store/actions";
import { cn } from "@/lib/utils";
import { contractFormSchema, fieldErrors, parseEuroToCents, withoutKey } from "@/lib/validation";
import type { Contract, ContractCategory } from "@/types/domain";

const TERM_OPTIONS = [0, 1, 3, 6, 12, 24];
const NOTICE_OPTIONS = [0, 1, 2, 3];

export function ContractFormDialog({
  open,
  onOpenChange,
  contract,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Vorhandener Vertrag = Bearbeiten */
  contract?: Contract;
  onSaved?: (id: string) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        {open && (
          <ContractForm
            contract={contract}
            onDone={(id) => {
              onOpenChange(false);
              onSaved?.(id);
            }}
            onCancel={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function ContractForm({ contract, onDone, onCancel }: { contract?: Contract; onDone: (id: string) => void; onCancel: () => void }) {
  const editing = !!contract;
  const [category, setCategory] = useState<ContractCategory>(contract?.category ?? "mobilfunk");
  const [minTerm, setMinTerm] = useState(contract?.minTermMonths ?? CONTRACT_PRESETS.mobilfunk!.minTermMonths);
  const [notice, setNotice] = useState(contract?.noticeMonths ?? CONTRACT_PRESETS.mobilfunk!.noticeMonths);
  const [renewal, setRenewal] = useState<Contract["renewal"]>(contract?.renewal ?? "monatlich");
  const [termsTouched, setTermsTouched] = useState(editing);
  const [presetApplied, setPresetApplied] = useState(!editing);
  const [values, setValues] = useState({
    provider: contract?.provider ?? "",
    name: contract?.name ?? "",
    monthlyCost: contract ? (contract.monthlyCost / 100).toFixed(2).replace(".", ",") : "",
    startDate: contract?.startDate.slice(0, 10) ?? "",
    customerNumber: contract?.customerNumber ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (key: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    if (errors[key]) setErrors((prev) => withoutKey(prev, key));
  };

  const chooseCategory = (next: ContractCategory) => {
    setCategory(next);
    const preset = CONTRACT_PRESETS[next];
    if (!termsTouched && preset) {
      setMinTerm(preset.minTermMonths);
      setNotice(preset.noticeMonths);
      setRenewal(preset.renewal);
      setPresetApplied(true);
    } else if (!termsTouched) {
      setPresetApplied(false);
    }
  };
  const touchTerms = () => {
    setTermsTouched(true);
    setPresetApplied(false);
  };

  // Live-Vorschau der Kündigungstermine
  const preview = useMemo(() => {
    if (!values.startDate || Number.isNaN(Date.parse(values.startDate))) return null;
    const draft: Contract = {
      id: "preview",
      provider: values.provider,
      name: values.name,
      category,
      monthlyCost: 0,
      startDate: new Date(values.startDate).toISOString(),
      minTermMonths: minTerm,
      noticeMonths: notice,
      renewal,
      status: "aktiv",
      documentIds: [],
    };
    const dates = computeContractDates(draft);
    const fixed = renewal === "jaehrlich" || (dates.termEnd && dates.termEnd > new Date());
    return { ...dates, fixed };
  }, [values.startDate, values.provider, values.name, category, minTerm, notice, renewal]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = contractFormSchema.safeParse(values);
    setErrors(fieldErrors(result));
    if (!result.success) return;
    const data = {
      provider: result.data.provider,
      name: result.data.name,
      category,
      monthlyCost: parseEuroToCents(values.monthlyCost) ?? 0,
      startDate: new Date(values.startDate).toISOString(),
      minTermMonths: minTerm,
      noticeMonths: notice,
      renewal,
      customerNumber: result.data.customerNumber || undefined,
    };
    if (contract) {
      updateContract(contract.id, data);
      toast.success("Vertrag aktualisiert");
      onDone(contract.id);
    } else {
      const id = addContract(data);
      toast.success("Vertrag hinzugefügt", { description: `${data.provider} · ${data.name}` });
      onDone(id);
    }
  };

  const months = (n: number) => (n === 1 ? "1 Monat" : `${n} Monate`);

  return (
    <form onSubmit={submit} noValidate className="grid gap-5">
      <DialogHeader>
        <DialogTitle>{editing ? "Vertrag bearbeiten" : "Vertrag hinzufügen"}</DialogTitle>
        <DialogDescription>KLARFALL rechnet daraus Kündigungsfristen aus und erinnert dich rechtzeitig.</DialogDescription>
      </DialogHeader>

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">Kategorie</legend>
        <div className="grid grid-cols-4 gap-1.5">
          {(Object.keys(CONTRACT_CATEGORY_LABEL) as ContractCategory[]).map((c) => {
            const Icon = CONTRACT_CATEGORY_ICON[c];
            const active = category === c;
            return (
              <button
                key={c}
                type="button"
                aria-pressed={active}
                onClick={() => chooseCategory(c)}
                className={cn(
                  "flex flex-col items-center gap-1.5 rounded-2xl border px-1 py-2.5 text-[11px] leading-tight font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40",
                  active ? "border-brand bg-brand-soft text-brand-strong" : "border-border bg-card text-muted-foreground hover:border-border-strong hover:text-foreground",
                )}
              >
                <Icon className="size-[18px]" />
                <span className="w-full truncate text-center">{CONTRACT_CATEGORY_LABEL[c].replace(" & Zeitschrift", "")}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Anbieter" error={errors.provider}>
          {(p) => <Input {...p} value={values.provider} onChange={set("provider")} placeholder="z. B. TeleNetz" autoComplete="organization" />}
        </Field>
        <Field label="Tarif / Bezeichnung" error={errors.name}>
          {(p) => <Input {...p} value={values.name} onChange={set("name")} placeholder="z. B. Mobil L 40 GB" />}
        </Field>
        <Field label="Kosten pro Monat" optional error={errors.monthlyCost}>
          {(p) => (
            <div className="relative">
              <Input {...p} value={values.monthlyCost} onChange={set("monthlyCost")} inputMode="decimal" placeholder="0,00" className="pr-9" />
              <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-sm text-muted-foreground">€</span>
            </div>
          )}
        </Field>
        <Field label="Vertragsbeginn" error={errors.startDate}>
          {(p) => <Input {...p} type="date" value={values.startDate} onChange={set("startDate")} />}
        </Field>
      </div>

      <div className="grid gap-4 rounded-3xl border border-border bg-surface-2/50 p-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="grid min-w-0 gap-2">
            <label htmlFor="ct-term" className="text-sm font-medium">
              Mindestlaufzeit
            </label>
            <Select
              value={String(minTerm)}
              onValueChange={(v) => {
                setMinTerm(Number(v));
                touchTerms();
              }}
            >
              <SelectTrigger id="ct-term">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TERM_OPTIONS.map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n === 0 ? "Keine" : months(n)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid min-w-0 gap-2">
            <label htmlFor="ct-notice" className="text-sm font-medium">
              Kündigungsfrist
            </label>
            <Select
              value={String(notice)}
              onValueChange={(v) => {
                setNotice(Number(v));
                touchTerms();
              }}
            >
              <SelectTrigger id="ct-notice">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {NOTICE_OPTIONS.map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n === 0 ? "Jederzeit" : months(n)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="grid gap-2">
          <span id="ct-renewal" className="text-sm font-medium">
            Danach verlängert sich der Vertrag …
          </span>
          <div role="radiogroup" aria-labelledby="ct-renewal" className="grid grid-cols-2 gap-1 rounded-xl bg-surface-3/70 p-1">
            {(["monatlich", "jaehrlich"] as const).map((r) => (
              <button
                key={r}
                type="button"
                role="radio"
                aria-checked={renewal === r}
                onClick={() => {
                  setRenewal(r);
                  touchTerms();
                }}
                className={cn(
                  "h-9 rounded-lg text-sm font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40",
                  renewal === r ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {r === "monatlich" ? "monatlich" : "um ein Jahr"}
              </button>
            ))}
          </div>
        </div>
        {presetApplied && (
          <p className="flex gap-2 text-xs text-muted-foreground">
            <Info className="mt-px size-3.5 shrink-0" />
            Typische Werte für {CONTRACT_CATEGORY_LABEL[category]} übernommen – bitte mit deinem Vertrag abgleichen.
          </p>
        )}
      </div>

      <Field label="Kundennummer" optional hint="Nur für dein Kündigungsschreiben – du kannst sie auch später ergänzen." error={errors.customerNumber}>
        {(p) => <Input {...p} value={values.customerNumber} onChange={set("customerNumber")} autoComplete="off" />}
      </Field>

      {preview && (
        <div className="flex gap-3 rounded-2xl bg-brand-soft p-3.5 text-sm" aria-live="polite">
          <CalendarClock className="mt-0.5 size-4 shrink-0 text-brand-strong" />
          <p>
            {preview.fixed ? (
              <>
                Kündigung spätestens bis <strong className="font-semibold">{formatDate(preview.deadline.toISOString())}</strong> – dann endet der Vertrag am{" "}
                {formatDate(preview.earliestEnd.toISOString())}.
              </>
            ) : (
              <>
                Jederzeit kündbar – frühestes Vertragsende bei Kündigung heute: <strong className="font-semibold">{formatDate(preview.earliestEnd.toISOString())}</strong>.
              </>
            )}
          </p>
        </div>
      )}

      <DialogFooter className="sticky -bottom-6 z-10 -mx-6 -mb-6 border-t border-border bg-popover/95 px-6 pt-3 pb-6 backdrop-blur">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Abbrechen
        </Button>
        <Button type="submit">
          <Check /> {editing ? "Speichern" : "Vertrag hinzufügen"}
        </Button>
      </DialogFooter>
    </form>
  );
}
