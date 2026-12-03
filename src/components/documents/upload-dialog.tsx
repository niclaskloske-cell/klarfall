"use client";

import { Camera, FileText, FileUp, ImageIcon, TriangleAlert, Upload, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useAppUi } from "@/components/layout/app-ui-context";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DOCUMENT_KIND_LABEL, isActiveStatus } from "@/config/case-meta";
import { PLANS } from "@/config/plans";
import { SITE } from "@/config/site";
import { formatBytes } from "@/lib/format";
import { addDocuments, guessDocumentKind } from "@/lib/store/actions";
import { useAppState } from "@/lib/store/store";
import { cn } from "@/lib/utils";
import type { DocumentItem, DocumentKind } from "@/types/domain";

export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;
const MAX_FILES = 10;
export const UPLOAD_ACCEPT = "application/pdf,image/*,.doc,.docx,.txt,.eml";
const ACCEPTED = /\.(pdf|png|jpe?g|heic|heif|webp|gif|docx?|txt|eml)$/i;

interface Pending {
  key: string;
  file: File;
  kind: DocumentKind;
}

function validate(file: File): string | null {
  if (file.size > MAX_UPLOAD_BYTES) return "größer als 20 MB";
  if (file.size === 0) return "leere Datei";
  if (!file.type.startsWith("image/") && file.type !== "application/pdf" && !ACCEPTED.test(file.name)) return "Format nicht unterstützt";
  return null;
}

function collect(current: Pending[], incoming: File[]) {
  const next = [...current];
  const bad: { name: string; reason: string }[] = [];
  for (const file of incoming) {
    const reason = validate(file);
    if (reason) bad.push({ name: file.name, reason });
    else if (next.length >= MAX_FILES) bad.push({ name: file.name, reason: `maximal ${MAX_FILES} Dateien auf einmal` });
    else next.push({ key: `${file.name}-${file.size}-${file.lastModified}-${next.length}`, file, kind: guessDocumentKind(file.name, file.type) });
  }
  return { items: next, rejected: bad };
}

export function UploadDialog({
  open,
  onOpenChange,
  initialFiles,
  defaultCaseId,
  contractId,
  onUploaded,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialFiles?: File[];
  defaultCaseId?: string;
  /** Upload direkt zu einem Vertrag (blendet die Fallzuordnung aus) */
  contractId?: string;
  onUploaded?: (docs: DocumentItem[]) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        {open && (
          <UploadForm
            initialFiles={initialFiles}
            defaultCaseId={defaultCaseId}
            contractId={contractId}
            onDone={(docs) => {
              onOpenChange(false);
              onUploaded?.(docs);
            }}
            onCancel={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function UploadForm({
  initialFiles = [],
  defaultCaseId,
  contractId,
  onDone,
  onCancel,
}: {
  initialFiles?: File[];
  defaultCaseId?: string;
  contractId?: string;
  onDone: (docs: DocumentItem[]) => void;
  onCancel: () => void;
}) {
  const state = useAppState();
  const { openUpgrade } = useAppUi();
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [caseId, setCaseId] = useState(defaultCaseId ?? "none");
  const [{ items, rejected }, setSelection] = useState(() => collect([], initialFiles));

  const add = (list: FileList | File[] | null) => {
    if (!list?.length) return;
    setSelection((s) => collect(s.items, Array.from(list)));
  };

  const total = items.reduce((sum, i) => sum + i.file.size, 0);
  const limit = state ? PLANS[state.profile.plan].limits.storageBytes : 0;
  const used = state?.usage.storageBytes ?? 0;
  const overStorage = !!state && used + total > limit;
  const activeCases = useMemo(() => state?.cases.filter((c) => isActiveStatus(c.status)) ?? [], [state]);

  const submit = () => {
    if (!items.length || overStorage) return;
    const docs = addDocuments(
      items.map((i) => i.file),
      { caseId: caseId === "none" ? undefined : caseId, contractId, kinds: items.map((i) => i.kind) },
    );
    if (!docs.length) return;
    toast.success(docs.length === 1 ? "Dokument hochgeladen" : `${docs.length} Dokumente hochgeladen`, {
      description: SITE.demoMode ? "Die Dateien bleiben lokal auf diesem Gerät gespeichert." : undefined,
    });
    onDone(docs);
  };

  return (
    <div className="grid gap-5">
      <DialogHeader>
        <DialogTitle>Dokumente hochladen</DialogTitle>
        <DialogDescription>PDF, Fotos, Word- oder Textdateien bis 20 MB pro Datei.</DialogDescription>
      </DialogHeader>

      <input ref={fileInput} type="file" multiple hidden accept={UPLOAD_ACCEPT} onChange={(e) => (add(e.target.files), (e.target.value = ""))} />
      <input ref={cameraInput} type="file" hidden accept="image/*" capture="environment" onChange={(e) => (add(e.target.files), (e.target.value = ""))} />

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          add(e.dataTransfer.files);
        }}
        className={cn(
          "flex flex-col items-center gap-3 rounded-3xl border-2 border-dashed px-5 text-center transition-colors",
          items.length ? "py-5" : "py-9",
          dragging ? "border-brand bg-brand-soft" : "border-border-strong bg-surface-2/50",
        )}
      >
        {!items.length && (
          <span className="grid size-12 place-items-center rounded-2xl bg-card shadow-sm ring-1 ring-border">
            <FileUp className="size-5 text-brand-strong" />
          </span>
        )}
        <p className="text-sm text-muted-foreground">
          <span className="hidden pointer-fine:inline">Dateien hierher ziehen oder </span>
          <span className="pointer-fine:hidden">Wähle Dateien aus oder fotografiere einen Beleg.</span>
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button type="button" variant={items.length ? "outline" : "default"} onClick={() => fileInput.current?.click()}>
            <Upload /> {items.length ? "Weitere Dateien" : "Dateien auswählen"}
          </Button>
          <Button type="button" variant="outline" className="pointer-fine:hidden" onClick={() => cameraInput.current?.click()}>
            <Camera /> Foto aufnehmen
          </Button>
        </div>
      </div>

      {rejected.length > 0 && (
        <div role="alert" className="flex gap-3 rounded-2xl bg-destructive-soft p-3.5 text-sm">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive-strong" />
          <div className="min-w-0">
            <p className="font-medium text-destructive-strong">{rejected.length === 1 ? "Eine Datei wurde nicht übernommen" : `${rejected.length} Dateien wurden nicht übernommen`}</p>
            <ul className="mt-1 space-y-0.5 text-foreground/80">
              {rejected.map((r, i) => (
                <li key={`${r.name}-${i}`} className="truncate">
                  {r.name} – {r.reason}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {items.length > 0 && (
        <ul className="grid gap-2" aria-label="Ausgewählte Dateien">
          <AnimatePresence initial={false}>
            {items.map((item) => {
              const Icon = item.file.type.startsWith("image/") ? ImageIcon : FileText;
              return (
                <motion.li
                  key={item.key}
                  layout
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, height: 0 }}
                  className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-border bg-card p-2.5 pl-3 sm:flex-nowrap"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface-2">
                    <Icon className="size-4 text-muted-foreground" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{item.file.name}</span>
                    <span className="block text-xs text-muted-foreground">{formatBytes(item.file.size)}</span>
                  </span>
                  <Select
                    value={item.kind}
                    onValueChange={(v) => setSelection((s) => ({ ...s, items: s.items.map((i) => (i.key === item.key ? { ...i, kind: v as DocumentKind } : i)) }))}
                  >
                    <SelectTrigger className="h-9 w-[calc(100%-3rem)] sm:w-36" aria-label={`Art von ${item.file.name}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(DOCUMENT_KIND_LABEL) as DocumentKind[]).map((k) => (
                        <SelectItem key={k} value={k}>
                          {DOCUMENT_KIND_LABEL[k]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <button
                    type="button"
                    onClick={() => setSelection((s) => ({ ...s, items: s.items.filter((i) => i.key !== item.key) }))}
                    aria-label={`${item.file.name} entfernen`}
                    className="grid size-9 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:outline-none"
                  >
                    <X className="size-4" />
                  </button>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}

      {state && !contractId && activeCases.length > 0 && (
        <div className="grid gap-2">
          <label htmlFor="upload-case" className="flex justify-between text-sm font-medium">
            Einem Fall zuordnen <span className="text-xs font-normal text-muted-foreground">optional</span>
          </label>
          <Select value={caseId} onValueChange={setCaseId}>
            <SelectTrigger id="upload-case">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Keinem Fall zuordnen</SelectItem>
              {activeCases.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {state && (
        <div className="grid gap-1.5">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Speicher{items.length ? " nach dem Hochladen" : ""}</span>
            <span className={cn("tabular-nums", overStorage && "font-medium text-destructive-strong")}>
              {formatBytes(used + total)} von {formatBytes(limit)}
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-surface-3" aria-hidden>
            <div className="flex h-full">
              <span className="h-full bg-foreground/35" style={{ width: `${Math.min(100, (used / limit) * 100)}%` }} />
              <span className={cn("h-full", overStorage ? "bg-destructive" : "bg-brand")} style={{ width: `${Math.min(100 - Math.min(100, (used / limit) * 100), (total / limit) * 100)}%` }} />
            </div>
          </div>
          {overStorage && (
            <p role="alert" className="text-xs font-medium text-destructive-strong">
              Nicht genug Speicher. Entferne Dateien aus der Auswahl, lösche ältere Dokumente oder{" "}
              <button type="button" className="underline underline-offset-2" onClick={() => openUpgrade("Mehr Speicher für deine Dokumente")}>
                wechsle den Tarif
              </button>
              .
            </p>
          )}
        </div>
      )}

      <DialogFooter className="sticky -bottom-6 z-10 -mx-6 -mb-6 border-t border-border bg-popover/95 px-6 pt-3 pb-6 backdrop-blur">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Abbrechen
        </Button>
        <Button type="button" onClick={submit} disabled={!items.length || overStorage}>
          <Upload /> {items.length > 1 ? `${items.length} Dateien hochladen` : "Hochladen"}
        </Button>
      </DialogFooter>
    </div>
  );
}
