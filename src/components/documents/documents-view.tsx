"use client";

import {
  ArrowDownWideNarrow,
  Camera,
  Download,
  Eye,
  FileUp,
  FolderOpen,
  HardDrive,
  LayoutGrid,
  Link2,
  List,
  MoreHorizontal,
  ScanSearch,
  Search,
  SearchX,
  Trash2,
  TriangleAlert,
  Upload,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useAppUi } from "@/components/layout/app-ui-context";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/states";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { DOCUMENT_KIND_LABEL } from "@/config/case-meta";
import { SITE } from "@/config/site";
import { pruneFiles } from "@/lib/file-store";
import { formatBytes, formatDateShort } from "@/lib/format";
import { PLANS, USAGE_WARNING_THRESHOLD } from "@/config/plans";
import { analyzeDocument } from "@/lib/store/actions";
import { useAppState } from "@/lib/store/store";
import { cn } from "@/lib/utils";
import type { AppState, DocumentItem, DocumentKind } from "@/types/domain";
import { DocThumb } from "./doc-thumb";
import { deleteDocumentWithUndo, DocumentPreviewDialog, downloadDocument } from "./document-preview";
import { UploadDialog } from "./upload-dialog";

type Sort = "neu" | "alt" | "name" | "groesse";
type Assignment = "alle" | "ohne" | string;

const SORT_LABEL: Record<Sort, string> = { neu: "Neueste zuerst", alt: "Älteste zuerst", name: "Name (A–Z)", groesse: "Größe" };
const KINDS = Object.keys(DOCUMENT_KIND_LABEL) as DocumentKind[];

export function DocumentsView() {
  const state = useAppState();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<DocumentKind | "alle">("alle");
  const [assignment, setAssignment] = useState<Assignment>("alle");
  const [sort, setSort] = useState<Sort>("neu");
  const [layout, setLayout] = useState<"raster" | "liste">("raster");
  const [upload, setUpload] = useState<{ open: boolean; files?: File[] }>({ open: false });
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);

  const docId = params.get("doc");
  const previewDoc = docId ? state?.documents.find((d) => d.id === docId) : undefined;

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value === null) next.delete(key);
    else next.set(key, value);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  // ?upload=1 öffnet den Upload-Dialog (die Dateiauswahl selbst braucht eine Nutzergeste)
  const wantsUpload = params.get("upload") === "1";
  const uploadOpen = upload.open || wantsUpload;

  // Unbekannte Dokument-ID → Hinweis statt leerem Dialog. Wurde das geöffnete
  // Dokument gerade gelöscht, genügt es, den Parameter zu entfernen.
  const lastResolved = useRef<string | null>(null);
  useEffect(() => {
    if (!state || !docId) return;
    if (previewDoc) {
      lastResolved.current = docId;
      return;
    }
    if (lastResolved.current !== docId) toast.error("Dokument nicht gefunden", { id: "doc-not-found", description: "Es wurde möglicherweise gelöscht." });
    setParam("doc", null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, docId, previewDoc]);

  // Verwaiste lokale Dateien aufräumen (einmal pro Besuch)
  const pruned = useRef(false);
  useEffect(() => {
    if (!state || pruned.current) return;
    pruned.current = true;
    pruneFiles(new Set(state.documents.map((d) => d.id))).catch(() => undefined);
  }, [state]);

  const documents = useMemo(() => {
    if (!state) return [];
    const q = query.trim().toLowerCase();
    const caseTitle = new Map(state.cases.map((c) => [c.id, c.title]));
    return state.documents
      .filter((d) => kind === "alle" || d.kind === kind)
      .filter((d) => (assignment === "alle" ? true : assignment === "ohne" ? !d.caseId : d.caseId === assignment))
      .filter((d) => !q || `${d.name} ${DOCUMENT_KIND_LABEL[d.kind]} ${d.caseId ? caseTitle.get(d.caseId) : ""}`.toLowerCase().includes(q))
      .sort((a, b) => {
        if (sort === "alt") return a.uploadedAt.localeCompare(b.uploadedAt);
        if (sort === "name") return a.name.localeCompare(b.name, "de");
        if (sort === "groesse") return b.size - a.size;
        return b.uploadedAt.localeCompare(a.uploadedAt);
      });
  }, [state, query, kind, assignment, sort]);

  const kindCounts = useMemo(() => {
    const counts = Object.fromEntries(KINDS.map((k) => [k, 0])) as Record<DocumentKind, number>;
    state?.documents.forEach((d) => counts[d.kind]++);
    return counts;
  }, [state]);

  const filtersActive = query !== "" || kind !== "alle" || assignment !== "alle";
  const resetFilters = () => {
    setQuery("");
    setKind("alle");
    setAssignment("alle");
  };
  const failed = state?.documents.filter((d) => d.storeFailed).length ?? 0;
  const assignedCase = assignment !== "alle" && assignment !== "ohne" ? state?.cases.find((c) => c.id === assignment) : undefined;

  return (
    <div
      className="relative"
      onDragEnter={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        dragDepth.current++;
        setDragging(true);
      }}
      onDragOver={(e) => e.dataTransfer.types.includes("Files") && e.preventDefault()}
      onDragLeave={() => {
        dragDepth.current = Math.max(0, dragDepth.current - 1);
        if (dragDepth.current === 0) setDragging(false);
      }}
      onDrop={(e) => {
        if (!e.dataTransfer.files.length) return;
        e.preventDefault();
        dragDepth.current = 0;
        setDragging(false);
        setUpload({ open: true, files: Array.from(e.dataTransfer.files) });
      }}
    >
      <PageHeader
        title="Dokumente"
        description="Belege, Rechnungen, Verträge und Schriftverkehr – geordnet an einem Ort."
        actions={
          <Button onClick={() => setUpload({ open: true })} className="hidden sm:inline-flex">
            <Upload /> Hochladen
          </Button>
        }
      />

      {state ? <StorageMeter state={state} /> : <Skeleton className="mb-6 h-[74px] rounded-3xl" />}

      {failed > 0 && (
        <div role="alert" className="mb-5 flex gap-3 rounded-2xl border border-warning/30 bg-warning-soft p-4 text-sm">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning-strong" />
          <p>
            <span className="font-medium">{failed === 1 ? "Eine Datei konnte" : `${failed} Dateien konnten`} nicht auf diesem Gerät gespeichert werden.</span>{" "}
            <span className="text-muted-foreground">Das passiert z. B. im privaten Modus des Browsers. Name und Zuordnung bleiben erhalten – lade die Datei bei Bedarf erneut hoch.</span>
          </p>
        </div>
      )}

      {/* Suche & Filter */}
      <div className="mb-6 space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Dokumente durchsuchen …"
              aria-label="Dokumente durchsuchen"
              className="h-11 pl-10 sm:h-10"
              type="search"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <p className="mr-auto text-sm text-muted-foreground tabular-nums sm:hidden">
              {state ? `${documents.length} ${documents.length === 1 ? "Dokument" : "Dokumente"}` : " "}
            </p>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className={cn("h-10 max-w-52 sm:h-9", assignment !== "alle" && "border-brand/50 text-brand-strong")}>
                  <Link2 />
                  <span className="truncate">{assignment === "alle" ? "Alle Fälle" : assignment === "ohne" ? "Ohne Fall" : (assignedCase?.title ?? "Fall")}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="max-w-72">
                <DropdownMenuLabel>Zuordnung</DropdownMenuLabel>
                <DropdownMenuRadioGroup value={assignment} onValueChange={setAssignment}>
                  <DropdownMenuRadioItem value="alle">Alle Dokumente</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="ohne">Keinem Fall zugeordnet</DropdownMenuRadioItem>
                  {state && state.cases.length > 0 && <DropdownMenuSeparator />}
                  {state?.cases
                    .filter((c) => state.documents.some((d) => d.caseId === c.id))
                    .map((c) => (
                      <DropdownMenuRadioItem key={c.id} value={c.id}>
                        <span className="truncate">{c.title}</span>
                      </DropdownMenuRadioItem>
                    ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-10 sm:h-9" aria-label={`Sortierung: ${SORT_LABEL[sort]}`}>
                  <ArrowDownWideNarrow />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Sortieren nach</DropdownMenuLabel>
                <DropdownMenuRadioGroup value={sort} onValueChange={(v) => setSort(v as Sort)}>
                  {(Object.keys(SORT_LABEL) as Sort[]).map((s) => (
                    <DropdownMenuRadioItem key={s} value={s}>
                      {SORT_LABEL[s]}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <div className="inline-flex rounded-xl border border-border bg-card p-0.5" role="group" aria-label="Darstellung">
              {[
                { id: "raster" as const, icon: LayoutGrid, label: "Raster" },
                { id: "liste" as const, icon: List, label: "Liste" },
              ].map((o) => (
                <button
                  key={o.id}
                  onClick={() => setLayout(o.id)}
                  aria-pressed={layout === o.id}
                  aria-label={`${o.label}-Ansicht`}
                  className={cn(
                    "grid size-9 place-items-center rounded-[10px] transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 sm:size-8",
                    layout === o.id ? "bg-surface-3 text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <o.icon className="size-4" />
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="-mx-4 sm:mx-0">
          <ul className="no-scrollbar flex gap-1.5 overflow-x-auto px-4 sm:flex-wrap sm:px-0" aria-label="Art des Dokuments">
            {(["alle", ...KINDS] as (DocumentKind | "alle")[]).map((k) => {
              const active = kind === k;
              const count = k === "alle" ? (state?.documents.length ?? 0) : kindCounts[k];
              if (k !== "alle" && count === 0 && !active) return null;
              return (
                <li key={k}>
                  <button
                    onClick={() => setKind(k)}
                    aria-pressed={active}
                    className={cn(
                      "flex h-9 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium whitespace-nowrap transition-all outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40",
                      active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:border-border-strong hover:text-foreground",
                    )}
                  >
                    {k === "alle" ? "Alle" : DOCUMENT_KIND_LABEL[k]}
                    <span className={cn("tabular-nums", active ? "text-primary-foreground/70" : "text-muted-foreground/80")}>{state ? count : ""}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {!state ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5" aria-busy="true" aria-label="Dokumente werden geladen">
          {Array.from({ length: 6 }, (_, i) => (
            <li key={i} className="space-y-2 p-1.5">
              <Skeleton className="aspect-[3/4] w-full rounded-xl" />
              <Skeleton className="h-3.5 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </li>
          ))}
        </ul>
      ) : state.documents.length === 0 ? (
        <UploadEmptyState onUpload={() => setUpload({ open: true })} />
      ) : documents.length === 0 ? (
        <div className="surface rounded-3xl">
          <EmptyState
            icon={SearchX}
            title="Keine passenden Dokumente"
            description="Probiere einen anderen Suchbegriff oder setze die Filter zurück."
            action={
              <Button variant="outline" onClick={resetFilters}>
                <X /> Filter zurücksetzen
              </Button>
            }
          />
        </div>
      ) : layout === "raster" ? (
        <motion.ul layout className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          <AnimatePresence initial={false} mode="popLayout">
            {documents.map((d, i) => (
              <motion.li
                key={d.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 10) * 0.03, duration: 0.35, ease: [0.22, 1, 0.36, 1] } }}
                exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
                className="group relative"
              >
                <button
                  type="button"
                  onClick={() => setParam("doc", d.id)}
                  className="block w-full rounded-2xl p-1.5 text-left transition-colors outline-none hover:bg-surface-2/70 focus-visible:ring-[3px] focus-visible:ring-ring/40"
                >
                  <DocThumb doc={d} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:shadow-md" />
                  <span className="mt-2 block truncate pr-1 text-[13px] font-medium">{d.name}</span>
                  <span className="block truncate text-[11px] text-muted-foreground">
                    {DOCUMENT_KIND_LABEL[d.kind]} · {formatBytes(d.size)} · {formatDateShort(d.uploadedAt)}
                  </span>
                  <DocMeta doc={d} state={state} className="mt-1.5" />
                </button>
                <DocActions doc={d} onOpen={() => setParam("doc", d.id)} className="absolute top-3 left-3" />
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      ) : (
        <motion.ul layout className="surface divide-y divide-border overflow-hidden rounded-3xl">
          <AnimatePresence initial={false}>
            {documents.map((d) => (
              <motion.li key={d.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, height: 0 }} className="flex items-center gap-1 pr-2">
                <button
                  type="button"
                  onClick={() => setParam("doc", d.id)}
                  className="flex min-w-0 flex-1 items-center gap-3.5 px-4 py-3 text-left outline-none transition-colors hover:bg-surface-2/60 focus-visible:bg-surface-2 sm:px-5"
                >
                  <DocThumb doc={d} compact className="w-10 shrink-0 rounded-md" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{d.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {DOCUMENT_KIND_LABEL[d.kind]} · {formatBytes(d.size)} · {formatDateShort(d.uploadedAt)}
                    </span>
                    <DocMeta doc={d} state={state} className="mt-1 md:hidden" />
                  </span>
                  <DocMeta doc={d} state={state} className="hidden max-w-64 md:flex" />
                </button>
                <DocActions doc={d} onOpen={() => setParam("doc", d.id)} />
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      )}

      {/* Mobil: schwebender Button über der Bottom-Navigation */}
      <Button
        onClick={() => setUpload({ open: true })}
        size="icon-lg"
        className="fixed right-4 bottom-[calc(88px+env(safe-area-inset-bottom))] z-20 size-14 rounded-2xl shadow-lg sm:hidden"
        aria-label="Dokument hochladen"
      >
        <Upload className="size-6" />
      </Button>

      <AnimatePresence>
        {dragging && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none fixed inset-0 z-40 grid place-items-center bg-brand-soft/70 backdrop-blur-[2px]"
          >
            <div className="flex flex-col items-center gap-3 rounded-3xl border-2 border-dashed border-brand bg-card px-10 py-8 shadow-lg">
              <FileUp className="size-7 text-brand-strong" />
              <p className="text-sm font-medium">Loslassen zum Hochladen</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <UploadDialog
        open={uploadOpen}
        initialFiles={upload.files}
        onOpenChange={(open) => {
          setUpload((u) => ({ ...u, open }));
          if (!open && wantsUpload) setParam("upload", null);
        }}
        onUploaded={(docs) => {
          if (filtersActive && docs.length) resetFilters();
        }}
      />
      <DocumentPreviewDialog doc={previewDoc} open={!!previewDoc} onOpenChange={(o) => !o && setParam("doc", null)} />
    </div>
  );
}

function StorageMeter({ state }: { state: AppState }) {
  const { openUpgrade } = useAppUi();
  const limit = PLANS[state.profile.plan].limits.storageBytes;
  const used = state.usage.storageBytes;
  const ratio = Math.min(1, used / limit);
  const near = ratio >= USAGE_WARNING_THRESHOLD;
  return (
    <div className="surface mb-6 flex items-center gap-4 rounded-3xl p-4 sm:p-5">
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-2xl", near ? "bg-warning-soft text-warning-strong" : "bg-brand-soft text-brand-strong")}>
        <HardDrive className="size-[18px]" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
          <p className="text-sm font-medium">
            {formatBytes(used)} <span className="font-normal text-muted-foreground">von {formatBytes(limit)} belegt</span>
          </p>
          <p className="text-xs text-muted-foreground tabular-nums">
            {state.documents.length} {state.documents.length === 1 ? "Dokument" : "Dokumente"}
          </p>
        </div>
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-3"
          role="meter"
          aria-label="Belegter Speicher"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(ratio * 100)}
          aria-valuetext={`${formatBytes(used)} von ${formatBytes(limit)}`}
        >
          <motion.div
            className={cn("h-full rounded-full", near ? "bg-warning" : "bg-brand")}
            initial={{ width: 0 }}
            animate={{ width: `${Math.max(ratio * 100, used > 0 ? 1.5 : 0)}%` }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
        {(near || SITE.demoMode) && (
          <p className="mt-2 text-xs text-muted-foreground">
            {near ? (
              <>
                Dein Speicher ist fast voll.{" "}
                <button type="button" onClick={() => openUpgrade("Mehr Speicher für deine Dokumente")} className="font-medium text-brand-strong underline-offset-2 hover:underline">
                  Tarife ansehen
                </button>
              </>
            ) : (
              "Demo-Modus: Deine Dateien werden nur lokal auf diesem Gerät gespeichert."
            )}
          </p>
        )}
      </div>
    </div>
  );
}

function DocMeta({ doc, state, className }: { doc: DocumentItem; state: AppState; className?: string }) {
  const linked = doc.caseId ? state.cases.find((c) => c.id === doc.caseId) : undefined;
  const analysed = doc.analysis.status === "done";
  const pending = doc.analysis.status === "pending";
  if (!linked && !analysed && !pending) return null;
  return (
    <span className={cn("flex min-w-0 flex-wrap items-center gap-1", className)}>
      {linked && (
        <span className="inline-flex max-w-full min-w-0 items-center gap-1 rounded-md bg-surface-2 px-1.5 py-0.5 text-[11px] text-muted-foreground ring-1 ring-border ring-inset">
          <FolderOpen className="size-3 shrink-0" />
          <span className="truncate">{linked.title}</span>
        </span>
      )}
      {(analysed || pending) && (
        <span className="inline-flex items-center gap-1 rounded-md bg-brand-soft px-1.5 py-0.5 text-[11px] font-medium text-brand-strong">
          <ScanSearch className={cn("size-3", pending && "animate-pulse")} />
          {pending ? "Analyse läuft" : "Analysiert"}
        </span>
      )}
    </span>
  );
}

function DocActions({ doc, onOpen, className }: { doc: DocumentItem; onOpen: () => void; className?: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Aktionen für ${doc.name}`}
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-xl bg-card/95 text-muted-foreground shadow-sm ring-1 ring-border transition-[opacity,color] outline-none hover:text-foreground focus-visible:opacity-100 focus-visible:ring-[3px] focus-visible:ring-ring/40 data-[state=open]:opacity-100 sm:size-8",
            className && "pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100",
            className,
          )}
        >
          <MoreHorizontal className="size-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={onOpen}>
          <Eye /> Öffnen & zuordnen
        </DropdownMenuItem>
        {doc.analysis.status === "none" && (
          <DropdownMenuItem
            onSelect={async () => {
              const ok = await analyzeDocument(doc.id);
              if (ok) toast.success("Analyse abgeschlossen", { description: doc.name, action: { label: "Ansehen", onClick: onOpen } });
            }}
          >
            <ScanSearch /> Analysieren
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={() => downloadDocument(doc)}>
          <Download /> Herunterladen
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={() => deleteDocumentWithUndo(doc)}>
          <Trash2 /> Löschen
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function UploadEmptyState({ onUpload }: { onUpload: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center gap-4 rounded-3xl border-2 border-dashed border-border-strong bg-surface-2/40 px-6 py-14 text-center"
    >
      <div className="relative">
        <span className="grid size-14 place-items-center rounded-2xl bg-card shadow-sm ring-1 ring-border">
          <FileUp className="size-6 text-brand-strong" />
        </span>
        <span className="absolute -right-2 -bottom-2 grid size-7 place-items-center rounded-xl bg-brand-solid text-white shadow-md">
          <Camera className="size-3.5" />
        </span>
      </div>
      <div className="space-y-1.5">
        <h2 className="text-base font-semibold">Noch keine Dokumente</h2>
        <p className="max-w-sm text-sm text-muted-foreground">
          Lade Kaufbelege, Rechnungen, Verträge oder Fotos hoch. Mit Belegen kannst du Ansprüche später leichter nachweisen.
        </p>
      </div>
      <Button onClick={onUpload}>
        <Upload /> Dokumente hochladen
      </Button>
      <p className="hidden text-xs text-muted-foreground pointer-fine:block">oder Dateien einfach hierher ziehen</p>
    </motion.div>
  );
}
