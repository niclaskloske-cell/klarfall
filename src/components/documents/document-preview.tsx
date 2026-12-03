"use client";

import { FileQuestion, FlaskConical, ImageIcon, Loader2, ScanSearch, Trash2 } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { DOCUMENT_KIND_LABEL } from "@/config/case-meta";
import { downloadBlob } from "@/lib/download";
import { getFile, useStoredFile } from "@/lib/file-store";
import { formatBytes, formatDate } from "@/lib/format";
import { analyzeDocument, assignDocumentToCase, removeDocument, restoreDocument, updateDocument } from "@/lib/store/actions";
import { useAppState } from "@/lib/store/store";
import type { DocumentItem, DocumentKind } from "@/types/domain";
import { SaveLabel } from "@/components/native/save-label";

const isText = (doc: DocumentItem) => doc.mimeType.startsWith("text/") || /\.(txt|eml|csv)$/i.test(doc.name);

/** Vorschau eines Dokuments: echte Datei (Bild, PDF, Text), gerenderte Beispieldaten oder Platzhalter. */
export function DocumentPaper({ doc }: { doc: DocumentItem }) {
  const file = useStoredFile(doc.demo ? undefined : doc.id);

  if (file.status === "loading") return <Skeleton className="mx-auto aspect-[3/4] w-full max-w-md rounded-2xl" />;

  if (file.status === "ready") {
    if (doc.mimeType.startsWith("image/")) {
      return (
        // eslint-disable-next-line @next/next/no-img-element -- lokale Object-URL, kein Bildoptimierer möglich
        <img src={file.url} alt={`Vorschau von ${doc.name}`} className="mx-auto max-h-[60dvh] w-auto max-w-full rounded-2xl object-contain shadow-md" />
      );
    }
    if (doc.mimeType === "application/pdf") {
      return <iframe src={file.url} title={`Vorschau von ${doc.name}`} className="h-[min(60dvh,640px)] w-full rounded-2xl bg-white shadow-md ring-1 ring-black/5" />;
    }
    if (isText(doc)) return <TextPreview blob={file.blob} />;
    return <PaperPlaceholder text="Für dieses Format gibt es keine Vorschau. Lade die Datei herunter, um sie zu öffnen." />;
  }

  if (doc.mimeType.startsWith("image/")) {
    return (
      <div className="grid aspect-[4/3] w-full place-items-center rounded-2xl bg-gradient-to-br from-slate-700 via-slate-800 to-slate-950 text-slate-400">
        <div className="flex flex-col items-center gap-2 px-6 text-center text-sm">
          <ImageIcon className="size-8" />
          {doc.demo ? "Beispielfoto (Demo)" : "Originaldatei nicht auf diesem Gerät vorhanden"}
        </div>
      </div>
    );
  }
  if (doc.preview) {
    return (
      <div className="mx-auto w-full max-w-md rounded-2xl bg-white p-6 text-[#1a1f2e] shadow-md ring-1 ring-black/5 sm:p-8">
        <div className="flex items-start justify-between border-b border-slate-200 pb-4">
          <div>
            <p className="text-sm font-bold">{doc.preview.issuer}</p>
            <p className="text-xs text-slate-500">Musterstraße 1 · 12345 Musterstadt</p>
          </div>
          <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-600">{doc.preview.title}</span>
        </div>
        <dl className="divide-y divide-slate-100 py-2 text-sm">
          {doc.preview.lines.map((l, i) => (
            <div key={i} className="flex justify-between gap-4 py-2">
              <dt className="text-slate-600">{l.label}</dt>
              <dd className="font-medium tabular-nums">{l.value}</dd>
            </div>
          ))}
        </dl>
        {doc.preview.total && (
          <div className="flex justify-between border-t-2 border-slate-800 pt-3 text-sm font-bold">
            <span>Gesamt</span>
            <span className="tabular-nums">{doc.preview.total}</span>
          </div>
        )}
      </div>
    );
  }
  return (
    <PaperPlaceholder
      text={
        doc.demo
          ? "Beispieldokument – Inhalt nicht verfügbar"
          : doc.storeFailed
            ? "Die Datei konnte auf diesem Gerät nicht gespeichert werden."
            : "Die Originaldatei ist auf diesem Gerät nicht vorhanden."
      }
    />
  );
}

function PaperPlaceholder({ text }: { text: string }) {
  return (
    <div className="mx-auto w-full max-w-md rounded-2xl bg-white p-6 text-[#1a1f2e] shadow-md ring-1 ring-black/5 sm:p-8">
      <div className="space-y-3">
        <div className="h-3 w-1/3 rounded bg-slate-800" />
        {[92, 80, 86, 64, 75, 88, 52].map((w, i) => (
          <div key={i} className="h-2 rounded bg-slate-200" style={{ width: `${w}%` }} />
        ))}
        <p className="flex items-center justify-center gap-1.5 pt-4 text-center text-xs text-slate-600">
          <FileQuestion className="size-3.5 shrink-0" /> {text}
        </p>
      </div>
    </div>
  );
}

function TextPreview({ blob }: { blob: Blob }) {
  const [text, setText] = useState<string>();
  useEffect(() => {
    let alive = true;
    blob
      .slice(0, 40_000)
      .text()
      .then((t) => alive && setText(t))
      .catch(() => alive && setText(""));
    return () => {
      alive = false;
    };
  }, [blob]);
  if (text === undefined) return <Skeleton className="mx-auto aspect-[3/4] w-full max-w-md rounded-2xl" />;
  return (
    <pre className="mx-auto max-h-[60dvh] w-full max-w-md overflow-auto rounded-2xl bg-white p-5 font-mono text-xs leading-relaxed whitespace-pre-wrap text-[#1a1f2e] shadow-md ring-1 ring-black/5">
      {text || "Die Datei ist leer."}
    </pre>
  );
}

/** Löscht ein Dokument mit „Rückgängig“-Option. */
export function deleteDocumentWithUndo(doc: DocumentItem) {
  const removed = removeDocument(doc.id);
  if (!removed) return;
  toast("Dokument gelöscht", {
    description: doc.name,
    action: { label: "Rückgängig", onClick: () => restoreDocument(removed) },
  });
}

export async function downloadDocument(doc: DocumentItem) {
  if (doc.demo) {
    toast("Beispieldokument", { description: "Zu Beispieldaten gibt es keine Originaldatei." });
    return;
  }
  const blob = await getFile(doc.id).catch(() => undefined);
  if (!blob) {
    toast.error("Datei nicht gefunden", { description: "Die Originaldatei ist auf diesem Gerät nicht (mehr) vorhanden." });
    return;
  }
  downloadBlob(doc.name, blob);
}

export function DocumentPreviewDialog({ doc, open, onOpenChange }: { doc?: DocumentItem; open: boolean; onOpenChange: (o: boolean) => void }) {
  const state = useAppState();
  const current = doc ? (state?.documents.find((d) => d.id === doc.id) ?? doc) : undefined;
  return (
    <Dialog open={open && !!current} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl gap-0 p-0">
        {current && (
          <div className="grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
            <div className="grid place-items-center rounded-t-3xl bg-surface-2 p-5 sm:p-8 md:rounded-l-3xl md:rounded-tr-none">
              <DocumentPaper doc={current} />
            </div>
            <div className="flex min-w-0 flex-col gap-5 p-6">
              <DialogHeader>
                <DialogTitle className="break-all">{current.name}</DialogTitle>
                <DialogDescription>
                  {DOCUMENT_KIND_LABEL[current.kind]} · {formatBytes(current.size)} · {formatDate(current.uploadedAt)}
                </DialogDescription>
              </DialogHeader>

              <AnalysisBlock doc={current} />

              {state && (
                <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-1">
                  <div className="grid min-w-0 gap-2">
                    <label className="text-sm font-medium" htmlFor={`kind-${current.id}`}>
                      Art
                    </label>
                    <Select value={current.kind} onValueChange={(v) => updateDocument(current.id, { kind: v as DocumentKind })}>
                      <SelectTrigger id={`kind-${current.id}`}>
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
                  </div>
                  <div className="grid min-w-0 gap-2">
                    <label className="text-sm font-medium" htmlFor={`assign-${current.id}`}>
                      Zugeordneter Fall
                    </label>
                    <Select value={current.caseId ?? "none"} onValueChange={(v) => assignDocumentToCase(current.id, v === "none" ? undefined : v)}>
                      <SelectTrigger id={`assign-${current.id}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Keinem Fall zugeordnet</SelectItem>
                        {state.cases.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              <div className="mt-auto flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => downloadDocument(current)}>
                  <SaveLabel native="Teilen">Herunterladen</SaveLabel>
                </Button>
                <Button
                  variant="destructive-ghost"
                  onClick={() => {
                    onOpenChange(false);
                    deleteDocumentWithUndo(current);
                  }}
                >
                  <Trash2 /> Löschen
                </Button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function AnalysisBlock({ doc }: { doc: DocumentItem }) {
  const { analysis } = doc;
  if (analysis.status === "pending") {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-border p-4 text-sm" role="status">
        <Loader2 className="size-4 animate-spin text-brand-strong" />
        <span>Dokument wird analysiert …</span>
      </div>
    );
  }
  if (analysis.status === "none") {
    return (
      <div className="rounded-2xl border border-dashed border-border-strong p-4">
        <p className="text-sm font-medium">Noch nicht analysiert</p>
        <p className="mt-1 text-xs text-muted-foreground">Die Analyse erkennt Beträge, Daten und Vertragspartner. Verbraucht 1 Analyse aus deinem Kontingent.</p>
        <Button size="sm" variant="soft" className="mt-3" onClick={() => analyzeDocument(doc.id)}>
          <ScanSearch /> Analysieren
        </Button>
      </div>
    );
  }
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-border bg-surface-2/50 p-4">
      <p className="flex items-center gap-2 text-sm font-medium">
        <ScanSearch className="size-4 text-brand-strong" /> Analyse
        {analysis.simulated && (
          <span className="ml-auto inline-flex items-center gap-1 rounded-full border border-dashed border-border-strong px-2 py-0.5 text-[11px] font-normal text-muted-foreground">
            <FlaskConical className="size-3" /> Demo
          </span>
        )}
      </p>
      {analysis.summary && <p className="mt-2 text-sm text-muted-foreground">{analysis.summary}</p>}
      {analysis.facts && (
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5">
          {analysis.facts.map((f) => (
            <div key={f.label} className="min-w-0">
              <dt className="text-[11px] text-muted-foreground">{f.label}</dt>
              <dd className="truncate text-sm font-medium">{f.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </motion.div>
  );
}
