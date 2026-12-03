"use client";

import { FileSignature, FolderOpen, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { DocThumb } from "@/components/documents/doc-thumb";
import { DocumentPreviewDialog } from "@/components/documents/document-preview";
import { UploadDialog } from "@/components/documents/upload-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { CONTRACT_CATEGORY_LABEL } from "@/config/case-meta";
import { CONTRACT_HINTS, describeContract } from "@/lib/contracts";
import { formatCurrency, formatDate, formatDaysUntil, startOfDay } from "@/lib/format";
import { caseHref } from "@/lib/routes";
import { reactivateContract, removeContract, setCancellationConfirmed, updateContract } from "@/lib/store/actions";
import { useAppState } from "@/lib/store/store";
import { useMediaQuery } from "@/lib/use-media-query";
import { cn } from "@/lib/utils";
import type { Contract, DocumentItem } from "@/types/domain";
import { ContractIcon, ContractPhaseBadge } from "./contract-visuals";

interface Milestone {
  key: string;
  label: string;
  date: Date;
  detail?: string;
  emphasis?: boolean;
}

export function ContractDetailSheet({
  contract,
  open,
  onOpenChange,
  onCancel,
  onEdit,
}: {
  contract?: Contract;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCancel: (id: string) => void;
  onEdit: (contract: Contract) => void;
}) {
  const desktop = useMediaQuery("(min-width: 1024px)");
  return (
    <Sheet open={open && !!contract} onOpenChange={onOpenChange}>
      <SheetContent
        side={desktop ? "right" : "bottom"}
        className={cn("gap-0 p-0", desktop && "sm:max-w-[440px]")}
        onOpenAutoFocus={(e) => {
          // Fokus auf das Panel selbst: Screenreader lesen zuerst den Titel, kein Fokusring auf „Bearbeiten“
          e.preventDefault();
          (e.currentTarget as HTMLElement).focus();
        }}
      >
        {contract && <ContractDetail contract={contract} onCancel={onCancel} onEdit={onEdit} onClose={() => onOpenChange(false)} />}
      </SheetContent>
    </Sheet>
  );
}

function ContractDetail({ contract, onCancel, onEdit, onClose }: { contract: Contract; onCancel: (id: string) => void; onEdit: (c: Contract) => void; onClose: () => void }) {
  const state = useAppState();
  const overview = useMemo(() => describeContract(contract), [contract]);
  const [upload, setUpload] = useState(false);
  const [preview, setPreview] = useState<DocumentItem>();
  const docs = state?.documents.filter((d) => d.contractId === contract.id || contract.documentIds.includes(d.id)) ?? [];
  const today = startOfDay(new Date());
  const linkedCase = contract.cancellation?.caseId ? state?.cases.find((c) => c.id === contract.cancellation?.caseId) : undefined;

  const milestones: Milestone[] = [{ key: "start", label: "Vertragsbeginn", date: new Date(contract.startDate) }];
  if (overview.dates.termEnd) milestones.push({ key: "term", label: "Ende der Mindestlaufzeit", date: overview.dates.termEnd });
  if (contract.cancellation) {
    milestones.push({ key: "req", label: "Kündigung vorbereitet", date: new Date(contract.cancellation.requestedAt) });
    milestones.push({ key: "end", label: "Vertragsende", date: new Date(contract.cancellation.effectiveDate), emphasis: true, detail: contract.cancellation.confirmed ? "bestätigt" : "Bestätigung ausstehend" });
  } else if (overview.deadlineDays !== undefined) {
    milestones.push({ key: "deadline", label: "Kündigung spätestens bis", date: overview.dates.deadline, emphasis: true, detail: formatDaysUntil(overview.dates.deadline.toISOString()) });
    milestones.push({ key: "end", label: "Nächstmögliches Vertragsende", date: overview.dates.earliestEnd });
  } else if (contract.status === "aktiv") {
    milestones.push({ key: "end", label: "Frühestes Ende bei Kündigung heute", date: overview.dates.earliestEnd, emphasis: true });
  }
  const sorted = milestones.filter((m, i, all) => all.findIndex((x) => x.key === m.key) === i).sort((a, b) => a.date.getTime() - b.date.getTime());
  const todayIndex = sorted.findIndex((m) => m.date >= today);

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <SheetHeader className="gap-3 pr-14">
          <div className="flex items-center gap-3">
            <ContractIcon contract={contract} />
            <div className="min-w-0">
              <SheetTitle className="truncate">{contract.name}</SheetTitle>
              <SheetDescription className="truncate">
                {contract.provider} · {CONTRACT_CATEGORY_LABEL[contract.category]}
              </SheetDescription>
            </div>
          </div>
          <ContractPhaseBadge contract={contract} overview={overview} className="self-start" />
        </SheetHeader>

        <div className="grid gap-6 p-5">
          <dl className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-surface-2 p-3.5">
              <dt className="text-xs text-muted-foreground">Pro Monat</dt>
              <dd className="mt-0.5 text-lg font-semibold tabular-nums">{formatCurrency(contract.monthlyCost)}</dd>
            </div>
            <div className="rounded-2xl bg-surface-2 p-3.5">
              <dt className="text-xs text-muted-foreground">Pro Jahr</dt>
              <dd className="mt-0.5 text-lg font-semibold tabular-nums">{formatCurrency(contract.monthlyCost * 12)}</dd>
            </div>
          </dl>

          <section aria-labelledby="ct-timeline">
            <h3 id="ct-timeline" className="mb-3 text-sm font-semibold">
              Zeitplan
            </h3>
            <ol className="relative grid gap-4 before:absolute before:top-2 before:bottom-2 before:left-[7px] before:w-px before:bg-border">
              {sorted.map((m, i) => {
                const past = m.date < today;
                return (
                  <li key={m.key} className="relative">
                    {i === todayIndex && (
                      <p className="relative mb-4 flex items-center gap-2 pl-7 text-[11px] font-semibold tracking-wide text-brand-strong uppercase">
                        <span className="absolute top-1/2 left-[3px] size-[9px] -translate-y-1/2 rounded-full bg-brand ring-4 ring-brand/15" />
                        Heute
                      </p>
                    )}
                    <div className="flex gap-3">
                      <span
                        className={cn(
                          "relative mt-1 size-[15px] shrink-0 rounded-full border-2 bg-popover",
                          m.emphasis && !past ? (overview.urgency === "high" ? "border-destructive" : "border-brand") : past ? "border-border-strong bg-surface-3" : "border-border-strong",
                        )}
                      />
                      <div className="min-w-0 flex-1">
                        <p className={cn("text-sm", m.emphasis ? "font-semibold" : "font-medium", past && "text-muted-foreground")}>{m.label}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(m.date.toISOString())}
                          {m.detail && ` · ${m.detail}`}
                        </p>
                      </div>
                    </div>
                  </li>
                );
              })}
              {todayIndex === -1 && (
                <li className="relative flex items-center gap-2 pl-7 text-[11px] font-semibold tracking-wide text-brand-strong uppercase">
                  <span className="absolute top-1/2 left-[3px] size-[9px] -translate-y-1/2 rounded-full bg-brand ring-4 ring-brand/15" />
                  Heute
                </li>
              )}
            </ol>
          </section>

          {contract.cancellation && contract.status !== "aktiv" && (
            <section className="grid gap-3 rounded-3xl border border-border p-4">
              <label className="flex items-center justify-between gap-3">
                <span>
                  <span className="block text-sm font-medium">Kündigung bestätigt</span>
                  <span className="block text-xs text-muted-foreground">Hat {contract.provider} das Vertragsende schriftlich bestätigt?</span>
                </span>
                <Switch
                  checked={contract.cancellation.confirmed}
                  onCheckedChange={(v) => {
                    setCancellationConfirmed(contract.id, v);
                    if (v) toast.success("Als bestätigt markiert");
                  }}
                  aria-label="Kündigung bestätigt"
                />
              </label>
              {linkedCase && (
                <Button asChild variant="outline" size="sm" className="justify-self-start">
                  <Link href={caseHref(linkedCase.id)} onClick={onClose}>
                    <FolderOpen /> Zum Fall mit Schreiben
                  </Link>
                </Button>
              )}
            </section>
          )}

          <section aria-labelledby="ct-terms">
            <div className="mb-2 flex items-center justify-between">
              <h3 id="ct-terms" className="text-sm font-semibold">
                Konditionen
              </h3>
              <Button variant="ghost" size="sm" onClick={() => onEdit(contract)}>
                <Pencil /> Bearbeiten
              </Button>
            </div>
            <dl className="divide-y divide-border rounded-2xl border border-border text-sm">
              {[
                ["Mindestlaufzeit", contract.minTermMonths ? `${contract.minTermMonths} Monate` : "Keine"],
                ["Kündigungsfrist", contract.noticeMonths ? `${contract.noticeMonths} ${contract.noticeMonths === 1 ? "Monat" : "Monate"}` : "Jederzeit"],
                ["Verlängerung", contract.renewal === "jaehrlich" ? "um jeweils ein Jahr" : "monatlich"],
                ["Kundennummer", contract.customerNumber ?? "nicht hinterlegt"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 px-3.5 py-2.5">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="truncate text-right font-medium">{v}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section aria-labelledby="ct-docs">
            <div className="mb-2 flex items-center justify-between">
              <h3 id="ct-docs" className="text-sm font-semibold">
                Dokumente
              </h3>
              <Button variant="ghost" size="sm" onClick={() => setUpload(true)}>
                <Plus /> Hinzufügen
              </Button>
            </div>
            {docs.length ? (
              <ul className="grid grid-cols-3 gap-2.5">
                {docs.map((d) => (
                  <li key={d.id}>
                    <button
                      type="button"
                      onClick={() => setPreview(d)}
                      className="block w-full rounded-xl text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
                    >
                      <DocThumb doc={d} />
                      <span className="mt-1.5 block truncate text-xs font-medium">{d.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-2xl border border-dashed border-border-strong p-4 text-center text-xs text-muted-foreground">
                Lege Vertragsunterlagen oder Rechnungen hier ab – praktisch für die Kündigung.
              </p>
            )}
          </section>

          <p className="text-xs leading-relaxed text-muted-foreground">
            {CONTRACT_HINTS[contract.category] ? `${CONTRACT_HINTS[contract.category]} ` : ""}
            Alle Termine sind eine Orientierung aus deinen Angaben. Maßgeblich sind deine Vertragsbedingungen.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-border p-4 sm:px-5">
        {contract.status === "aktiv" ? (
          <Button className="flex-1 sm:flex-none" onClick={() => onCancel(contract.id)}>
            <FileSignature /> Kündigen
          </Button>
        ) : (
          <Button
            variant="outline"
            onClick={() => {
              const previous = contract.cancellation;
              reactivateContract(contract.id);
              toast("Kündigung zurückgenommen", {
                description: "Der Vertrag wird wieder als aktiv geführt.",
                action: previous ? { label: "Rückgängig", onClick: () => updateContract(contract.id, { status: "gekuendigt", cancellation: previous }) } : undefined,
              });
            }}
          >
            <RotateCcw /> Wieder aktiv
          </Button>
        )}
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive-ghost" className="ml-auto">
              <Trash2 /> Entfernen
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Vertrag entfernen?</AlertDialogTitle>
              <AlertDialogDescription>
                {contract.provider} · {contract.name} wird aus KLARFALL entfernt. Der Vertrag beim Anbieter bleibt davon unberührt – das ist keine Kündigung.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Behalten</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive-strong text-white hover:bg-destructive-strong/90"
                onClick={() => {
                  removeContract(contract.id);
                  onClose();
                  toast.success("Vertrag entfernt");
                }}
              >
                Entfernen
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <UploadDialog open={upload} onOpenChange={setUpload} contractId={contract.id} />
      <DocumentPreviewDialog doc={preview} open={!!preview} onOpenChange={(o) => !o && setPreview(undefined)} />
    </>
  );
}
