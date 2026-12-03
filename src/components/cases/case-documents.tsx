"use client";

import { FileUp, Link2, Unlink, Upload } from "lucide-react";
import { motion } from "motion/react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { DocThumb } from "@/components/documents/doc-thumb";
import { DocumentPreviewDialog } from "@/components/documents/document-preview";
import { EmptyState } from "@/components/states/states";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { DOCUMENT_KIND_LABEL } from "@/config/case-meta";
import { formatBytes, formatDateShort } from "@/lib/format";
import { addDocuments, assignDocumentToCase } from "@/lib/store/actions";
import type { CaseItem, DocumentItem } from "@/types/domain";

const MAX_FILE = 20 * 1024 * 1024;

export function CaseDocuments({ item, documents }: { item: CaseItem; documents: DocumentItem[] }) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<DocumentItem>();
  const [dragging, setDragging] = useState(false);
  const own = documents.filter((d) => d.caseId === item.id);
  const unassigned = documents.filter((d) => !d.caseId && !d.contractId);

  const upload = (files: FileList | File[] | null) => {
    if (!files?.length) return;
    const list = Array.from(files);
    const tooBig = list.filter((f) => f.size > MAX_FILE);
    if (tooBig.length) toast.error("Datei zu groß", { description: `${tooBig.map((f) => f.name).join(", ")} – maximal 20 MB pro Datei.` });
    const ok = list.filter((f) => f.size <= MAX_FILE);
    if (!ok.length) return;
    const added = addDocuments(ok, { caseId: item.id });
    if (added.length) toast.success(added.length === 1 ? "Dokument hinzugefügt" : `${added.length} Dokumente hinzugefügt`, { description: "Die Datei bleibt lokal auf diesem Gerät gespeichert." });
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        upload(e.dataTransfer.files);
      }}
      className="relative"
    >
      <input ref={input} type="file" multiple hidden accept="application/pdf,image/*,.doc,.docx,.txt,.eml" onChange={(e) => upload(e.target.files)} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={() => input.current?.click()}>
          <Upload /> Hochladen
        </Button>
        {unassigned.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="outline">
                <Link2 /> Vorhandenes zuordnen
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="max-w-72">
              <DropdownMenuLabel>Nicht zugeordnete Dokumente</DropdownMenuLabel>
              {unassigned.map((d) => (
                <DropdownMenuItem key={d.id} onSelect={() => assignDocumentToCase(d.id, item.id)}>
                  <span className="truncate">{d.name}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <span className="hidden text-xs text-muted-foreground sm:inline">oder Dateien hierher ziehen</span>
      </div>

      {own.length === 0 ? (
        <EmptyState
          compact
          icon={FileUp}
          title="Noch keine Dokumente"
          description="Kaufbeleg, Fotos oder Schriftverkehr helfen dir, deinen Anspruch zu belegen."
          className="rounded-3xl border border-dashed border-border-strong"
        />
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {own.map((d, i) => (
            <motion.li
              key={d.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0, transition: { delay: i * 0.04 } }}
              className="group relative"
            >
              <button
                type="button"
                onClick={() => setPreview(d)}
                className="block w-full rounded-2xl p-1.5 text-left transition-colors outline-none hover:bg-surface-2/70 focus-visible:ring-[3px] focus-visible:ring-ring/40"
              >
                <DocThumb doc={d} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:shadow-md" />
                <span className="mt-2 block truncate text-[13px] font-medium">{d.name}</span>
                <span className="block text-[11px] text-muted-foreground">
                  {DOCUMENT_KIND_LABEL[d.kind]} · {formatBytes(d.size)} · {formatDateShort(d.uploadedAt)}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  assignDocumentToCase(d.id, undefined);
                  toast("Zuordnung entfernt", {
                    description: d.name,
                    action: { label: "Rückgängig", onClick: () => assignDocumentToCase(d.id, item.id) },
                  });
                }}
                aria-label={`${d.name} vom Fall lösen`}
                className="absolute top-3 left-3 grid size-8 place-items-center rounded-lg bg-card/95 text-muted-foreground shadow-sm ring-1 ring-border transition-opacity hover:text-foreground focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
              >
                <Unlink className="size-3.5" />
              </button>
            </motion.li>
          ))}
        </ul>
      )}

      {dragging && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center rounded-3xl border-2 border-dashed border-brand bg-brand-soft/80 backdrop-blur-sm">
          <p className="flex items-center gap-2 text-sm font-medium text-brand-strong">
            <Upload className="size-4" /> Loslassen zum Hochladen
          </p>
        </div>
      )}
      <DocumentPreviewDialog doc={preview} open={!!preview} onOpenChange={(o) => !o && setPreview(undefined)} />
    </div>
  );
}
