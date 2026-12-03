"use client";

import { caseHref } from "@/lib/routes";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { useAppUi, type NewCasePrefill } from "@/components/layout/app-ui-context";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CATEGORY_META, PRIORITY_META } from "@/config/case-meta";
import { createCase } from "@/lib/store/actions";
import { caseFormSchema, fieldErrors, parseEuroToCents, withoutKey } from "@/lib/validation";
import { cn } from "@/lib/utils";
import type { CaseCategory, Priority } from "@/types/domain";

const CATEGORY_HINTS: Record<CaseCategory, string> = {
  reklamation: "Produkt defekt oder mangelhaft",
  kuendigung: "Vertrag oder Abo beenden",
  rechnung: "Falsche Abbuchung oder Rechnung",
  betrug: "Verdächtige Nachricht oder Zahlung",
  widerruf: "Online-Kauf zurückgeben",
  reise: "Verspätung, Ausfall, Gepäck",
  sonstiges: "Alles andere",
};

export function NewCaseDialog() {
  const { newCase, closeNewCase } = useAppUi();
  return (
    <Dialog open={newCase.open} onOpenChange={(o) => !o && closeNewCase()}>
      <DialogContent className="max-w-xl">
        {/* key: frischer Zustand bei jedem Öffnen */}
        {newCase.open && <NewCaseForm key={JSON.stringify(newCase.prefill ?? {})} prefill={newCase.prefill} onDone={closeNewCase} />}
      </DialogContent>
    </Dialog>
  );
}

function NewCaseForm({ prefill, onDone }: { prefill?: NewCasePrefill; onDone: () => void }) {
  const router = useRouter();
  const [step, setStep] = useState(prefill?.category ? 1 : 0);
  const [category, setCategory] = useState<CaseCategory | undefined>(prefill?.category);
  const [priority, setPriority] = useState<Priority>(prefill?.priority ?? "mittel");
  const [values, setValues] = useState({
    title: prefill?.title ?? "",
    company: prefill?.company ?? "",
    description: prefill?.description ?? "",
    purchaseDate: prefill?.purchaseDate?.slice(0, 10) ?? "",
    amount: prefill?.amount ? (prefill.amount / 100).toFixed(2).replace(".", ",") : "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (key: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    if (errors[key]) setErrors((prev) => withoutKey(prev, key));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = caseFormSchema.safeParse(values);
    const errs = fieldErrors(result);
    setErrors(errs);
    if (!result.success || !category) return;
    const res = createCase({
      title: result.data.title,
      company: result.data.company,
      description: result.data.description ?? "",
      category,
      priority,
      purchaseDate: values.purchaseDate ? new Date(values.purchaseDate).toISOString() : undefined,
      amount: values.amount ? parseEuroToCents(values.amount) : undefined,
      documentIds: prefill?.documentIds,
      letters: prefill?.letters,
    });
    onDone();
    if (res.ok) {
      toast.success("Fall angelegt", { description: result.data.title });
      router.push(caseHref(res.id));
    }
  };

  return (
    <>
      <DialogHeader>
        <div className="mb-1 flex items-center gap-1.5" aria-hidden>
          {[0, 1].map((i) => (
            <motion.span
              key={i}
              className="h-1 rounded-full bg-brand"
              animate={{ width: i === step ? 28 : 10, opacity: i <= step ? 1 : 0.25 }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
            />
          ))}
        </div>
        <DialogTitle>{step === 0 ? "Worum geht es?" : "Erzähl uns mehr"}</DialogTitle>
        <DialogDescription>
          {step === 0
            ? "Wähle eine Kategorie – du kannst sie später jederzeit ändern."
            : "Nur Titel und Unternehmen sind nötig. Alles andere hilft, Fristen genauer zu berechnen."}
        </DialogDescription>
      </DialogHeader>

      <AnimatePresence mode="wait" initial={false}>
        {step === 0 ? (
          <motion.div
            key="step-0"
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.22 }}
          >
            <div role="radiogroup" aria-label="Kategorie" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {(Object.keys(CATEGORY_META) as CaseCategory[]).map((key) => {
                const meta = CATEGORY_META[key];
                const active = category === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      setCategory(key);
                      setStep(1);
                    }}
                    className={cn(
                      "group flex flex-col items-start gap-2.5 rounded-2xl border p-3.5 text-left transition-all outline-none hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/40",
                      active ? "border-brand bg-brand-soft/60" : "border-border bg-card hover:border-border-strong",
                    )}
                  >
                    <span className={cn("grid size-9 place-items-center rounded-xl bg-gradient-to-br", meta.tint)}>
                      <meta.icon className="size-[18px]" />
                    </span>
                    <span>
                      <span className="block text-sm font-medium">{meta.label}</span>
                      <span className="block text-xs text-muted-foreground">{CATEGORY_HINTS[key]}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        ) : (
          <motion.form
            key="step-1"
            onSubmit={submit}
            noValidate
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 16 }}
            transition={{ duration: 0.22 }}
            className="grid gap-4"
          >
            {category && (
              <button
                type="button"
                onClick={() => setStep(0)}
                className="flex w-fit items-center gap-2 rounded-full border border-border bg-surface-2 py-1 pr-3 pl-1 text-xs font-medium transition-colors hover:border-border-strong"
              >
                <span className={cn("grid size-6 place-items-center rounded-full bg-gradient-to-br", CATEGORY_META[category].tint)}>
                  {(() => {
                    const Icon = CATEGORY_META[category].icon;
                    return <Icon className="size-3.5" />;
                  })()}
                </span>
                {CATEGORY_META[category].label}
                <span className="text-muted-foreground">· ändern</span>
              </button>
            )}
            <Field label="Titel" error={errors.title}>
              {(p) => <Input {...p} autoFocus value={values.title} onChange={set("title")} placeholder="z. B. Kopfhörer nach 3 Monaten defekt" />}
            </Field>
            <Field label="Unternehmen oder Händler" error={errors.company}>
              {(p) => <Input {...p} value={values.company} onChange={set("company")} placeholder="z. B. Musterhandel GmbH" autoComplete="organization" />}
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Kaufdatum" optional error={errors.purchaseDate}>
                {(p) => <Input {...p} type="date" value={values.purchaseDate} onChange={set("purchaseDate")} max={new Date().toISOString().slice(0, 10)} />}
              </Field>
              <Field label="Betrag" optional error={errors.amount}>
                {(p) => (
                  <div className="relative">
                    <Input {...p} inputMode="decimal" value={values.amount} onChange={set("amount")} placeholder="0,00" className="pr-9" />
                    <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-sm text-muted-foreground">€</span>
                  </div>
                )}
              </Field>
            </div>
            <Field label="Beschreibung" optional error={errors.description} hint="Was ist passiert? Stichpunkte reichen.">
              {(p) => <Textarea {...p} value={values.description} onChange={set("description")} rows={3} className="min-h-24" />}
            </Field>
            <fieldset className="grid gap-2">
              <legend className="mb-2 text-sm font-medium">Priorität</legend>
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-surface-2 p-1 ring-1 ring-border ring-inset">
                {(Object.keys(PRIORITY_META) as Priority[]).map((p) => (
                  <label
                    key={p}
                    className={cn(
                      "relative flex h-9 cursor-pointer items-center justify-center rounded-lg text-sm font-medium transition-colors has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/40",
                      priority === p ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <input type="radio" name="priority" value={p} checked={priority === p} onChange={() => setPriority(p)} className="sr-only" />
                    {priority === p && (
                      <motion.span layoutId="prio-pill" className="absolute inset-0 rounded-lg bg-card shadow-sm" transition={{ type: "spring", stiffness: 500, damping: 36 }} />
                    )}
                    <span className="relative">{PRIORITY_META[p].label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
              <Button type="button" variant="ghost" onClick={() => setStep(0)}>
                <ArrowLeft /> Zurück
              </Button>
              <Button type="submit">
                <Check /> Fall anlegen
              </Button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
      {step === 0 && (
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          Unsicher? Beschreibe dein Anliegen dem <a href="/assistent/" className="font-medium text-brand-strong hover:underline">KI-Assistenten</a> <ArrowRight className="size-3" />
        </p>
      )}
    </>
  );
}
