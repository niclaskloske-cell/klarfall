"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CATEGORY_META, PRIORITY_META } from "@/config/case-meta";
import { updateCase } from "@/lib/store/actions";
import { caseFormSchema, fieldErrors, parseEuroToCents, withoutKey } from "@/lib/validation";
import type { CaseCategory, CaseItem, Priority } from "@/types/domain";

export function EditCaseDialog({ item, open, onOpenChange }: { item: CaseItem; open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">{open && <EditCaseForm item={item} onDone={() => onOpenChange(false)} />}</DialogContent>
    </Dialog>
  );
}

function EditCaseForm({ item, onDone }: { item: CaseItem; onDone: () => void }) {
  const [category, setCategory] = useState<CaseCategory>(item.category);
  const [priority, setPriority] = useState<Priority>(item.priority);
  const [values, setValues] = useState({
    title: item.title,
    company: item.company,
    description: item.description,
    purchaseDate: item.purchaseDate?.slice(0, 10) ?? "",
    amount: item.amount ? (item.amount / 100).toFixed(2).replace(".", ",") : "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (key: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    if (errors[key]) setErrors((prev) => withoutKey(prev, key));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = caseFormSchema.safeParse(values);
    setErrors(fieldErrors(result));
    if (!result.success) return;
    updateCase(item.id, {
      title: result.data.title,
      company: result.data.company,
      description: result.data.description ?? "",
      category,
      priority,
      purchaseDate: values.purchaseDate ? new Date(values.purchaseDate).toISOString() : undefined,
      amount: values.amount ? parseEuroToCents(values.amount) : undefined,
      updatedAt: new Date().toISOString(),
    });
    toast.success("Änderungen gespeichert");
    onDone();
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Fall bearbeiten</DialogTitle>
        <DialogDescription>Änderungen am Kaufdatum aktualisieren auch die berechneten Fristen.</DialogDescription>
      </DialogHeader>
      <Field label="Titel" error={errors.title}>
        {(p) => <Input {...p} value={values.title} onChange={set("title")} />}
      </Field>
      <Field label="Unternehmen oder Händler" error={errors.company}>
        {(p) => <Input {...p} value={values.company} onChange={set("company")} autoComplete="organization" />}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Kategorie">
          {(p) => (
            <Select value={category} onValueChange={(v) => setCategory(v as CaseCategory)}>
              <SelectTrigger id={p.id}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(CATEGORY_META) as CaseCategory[]).map((k) => (
                  <SelectItem key={k} value={k}>
                    {CATEGORY_META[k].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </Field>
        <Field label="Priorität">
          {(p) => (
            <Select value={priority} onValueChange={(v) => setPriority(v as Priority)}>
              <SelectTrigger id={p.id}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(PRIORITY_META) as Priority[]).map((k) => (
                  <SelectItem key={k} value={k}>
                    {PRIORITY_META[k].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </Field>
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
      <Field label="Beschreibung" optional error={errors.description}>
        {(p) => <Textarea {...p} value={values.description} onChange={set("description")} rows={4} />}
      </Field>
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onDone}>
          Abbrechen
        </Button>
        <Button type="submit">
          <Check /> Speichern
        </Button>
      </DialogFooter>
    </form>
  );
}
