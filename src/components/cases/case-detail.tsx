"use client";

import {
  Archive,
  ArrowLeft,
  CalendarClock,
  Check,
  ChevronDown,
  FileSignature,
  FileText,
  FolderSearch,
  History,
  LayoutList,
  MessageSquareText,
  MoreHorizontal,
  Pencil,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CaseDocuments } from "@/components/cases/case-documents";
import { CaseOverview } from "@/components/cases/case-overview";
import { CaseTimeline, CommentsPanel, DeadlinesPanel, LettersPanel } from "@/components/cases/case-panels";
import { CategoryIcon, PriorityIndicator, StatusBadge } from "@/components/cases/case-visuals";
import { EditCaseDialog } from "@/components/cases/edit-case-dialog";
import { EmptyState, PageSkeleton } from "@/components/states/states";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CATEGORY_META, STATUS_FLOW, STATUS_META, isActiveStatus } from "@/config/case-meta";
import { SITE } from "@/config/site";
import { formatCurrency, formatDate, formatDaysUntil, formatRelative } from "@/lib/format";
import { nextDeadlineForCase, urgencyTone } from "@/lib/selectors";
import { deleteCase, setCaseStatus } from "@/lib/store/actions";
import { useAppState } from "@/lib/store/store";
import { cn } from "@/lib/utils";
import type { CaseItem, CaseStatus } from "@/types/domain";

const TABS = [
  { id: "ueberblick", label: "Überblick", icon: LayoutList },
  { id: "verlauf", label: "Verlauf", icon: History },
  { id: "dokumente", label: "Dokumente", icon: FileText },
  { id: "schreiben", label: "Schreiben", icon: FileSignature },
  { id: "notizen", label: "Notizen", icon: MessageSquareText },
] as const;
type TabId = (typeof TABS)[number]["id"];

function originOf(el: Element | null) {
  if (!el) return undefined;
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

export function CaseDetail() {
  const params = useSearchParams();
  const id = params.get("id");
  const state = useAppState();
  const item = state?.cases.find((c) => c.id === id);

  useEffect(() => {
    if (item) document.title = `${item.title} · ${SITE.name}`;
  }, [item]);

  if (!state) return <PageSkeleton rows={2} />;
  if (!item) {
    return (
      <EmptyState
        icon={FolderSearch}
        title="Fall nicht gefunden"
        description="Dieser Fall existiert nicht mehr oder der Link ist unvollständig."
        action={
          <Button asChild>
            <Link href="/faelle/">
              <ArrowLeft /> Zu meinen Fällen
            </Link>
          </Button>
        }
        className="min-h-[60dvh]"
      />
    );
  }
  return <CaseDetailView key={item.id} item={item} />;
}

function CaseDetailView({ item }: { item: CaseItem }) {
  const state = useAppState()!;
  const params = useSearchParams();
  const initialTab = (TABS.some((t) => t.id === params.get("tab")) ? params.get("tab") : "ueberblick") as TabId;
  const [tab, setTab] = useState<TabId>(initialTab);
  const docCount = state.documents.filter((d) => d.caseId === item.id).length;
  const counts: Partial<Record<TabId, number>> = {
    verlauf: item.events.length,
    dokumente: docCount,
    schreiben: item.letters.length,
    notizen: item.comments.length,
  };

  return (
    <div className="mx-auto max-w-6xl">
      <CaseHeader item={item} />
      <StatusStepper item={item} />
      <NextDeadlineHint item={item} />

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <Tabs value={tab} onValueChange={(v) => setTab(v as TabId)} className="min-w-0">
          <div className="no-scrollbar -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <TabsList className="h-11 sm:h-10">
              {TABS.map((t) => (
                <TabsTrigger key={t.id} value={t.id} className="px-3">
                  <t.icon />
                  {t.label}
                  {!!counts[t.id] && <span className="rounded-full bg-surface-3 px-1.5 text-[11px] tabular-nums text-muted-foreground">{counts[t.id]}</span>}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          <TabsContent value="ueberblick">
            <CaseOverview item={item} onWriteLetter={() => setTab("schreiben")} />
          </TabsContent>
          <TabsContent value="verlauf" className="surface rounded-3xl p-5">
            <CaseTimeline item={item} />
          </TabsContent>
          <TabsContent value="dokumente" className="surface rounded-3xl p-5">
            <CaseDocuments item={item} documents={state.documents} />
          </TabsContent>
          <TabsContent value="schreiben" className="surface rounded-3xl p-5">
            <LettersPanel item={item} profile={state.profile} />
          </TabsContent>
          <TabsContent value="notizen" className="surface rounded-3xl p-5">
            <CommentsPanel item={item} />
          </TabsContent>
        </Tabs>

        <aside className="grid min-w-0 gap-4 lg:sticky lg:top-24">
          <section id="fristen" aria-labelledby="fristen-titel" className="surface scroll-mt-24 rounded-3xl p-5">
            <h2 id="fristen-titel" className="mb-2 flex items-center gap-2 text-[15px] font-semibold tracking-tight">
              <CalendarClock className="size-4 text-muted-foreground" /> Fristen
            </h2>
            <DeadlinesPanel item={item} />
          </section>
          <CaseFacts item={item} />
        </aside>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function CaseHeader({ item }: { item: CaseItem }) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const closed = item.status === "geschlossen" || item.status === "geloest";

  return (
    <header className="mb-5">
      <Link
        href="/faelle/"
        className="mb-4 inline-flex min-h-11 items-center gap-1.5 rounded-lg text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40 sm:min-h-0"
      >
        <ArrowLeft className="size-4" /> Meine Fälle
      </Link>
      <div className="flex items-start gap-3.5">
        <CategoryIcon category={item.category} size="lg" className="hidden sm:grid" />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <CategoryIcon category={item.category} size="sm" className="size-5 rounded-md sm:hidden [&_svg]:size-3" />
              {CATEGORY_META[item.category].label}
            </span>
            <span aria-hidden>·</span>
            <span className="truncate">{item.company}</span>
            {item.demo && (
              <span className="rounded-full border border-dashed border-border-strong px-1.5 text-[11px]" title="Beispieldaten aus dem Demo-Modus">
                Beispiel
              </span>
            )}
          </p>
          <h1 className="mt-1 text-[22px] leading-tight font-semibold tracking-tight text-balance sm:text-[28px]">{item.title}</h1>
          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2">
            <StatusBadge status={item.status} />
            <PriorityIndicator priority={item.priority} showLabel />
            {item.amount !== undefined && <span className="text-sm font-semibold tabular-nums">{formatCurrency(item.amount)}</span>}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <StatusMenu item={item} />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" aria-label="Weitere Aktionen">
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem onSelect={() => setEditOpen(true)}>
                <Pencil /> Bearbeiten
              </DropdownMenuItem>
              {closed ? (
                <DropdownMenuItem
                  onSelect={() => {
                    setCaseStatus(item.id, "in_bearbeitung");
                    toast.success("Fall wieder geöffnet");
                  }}
                >
                  <RotateCcw /> Wieder öffnen
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem
                  onSelect={() => {
                    const previous = item.status;
                    setCaseStatus(item.id, "geschlossen");
                    toast("Fall archiviert", { action: { label: "Rückgängig", onClick: () => setCaseStatus(item.id, previous) } });
                  }}
                >
                  <Archive /> Archivieren
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => setDeleteOpen(true)}>
                <Trash2 /> Löschen
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <EditCaseDialog item={item} open={editOpen} onOpenChange={setEditOpen} />
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Fall endgültig löschen?</AlertDialogTitle>
            <AlertDialogDescription>
              „{item.title}“ wird mit Verlauf, Fristen, Notizen und Schreiben gelöscht. Zugeordnete Dokumente bleiben in deiner Dokumentenablage erhalten.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Abbrechen</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                deleteCase(item.id);
                toast.success("Fall gelöscht");
                router.push("/faelle/");
              }}
            >
              <Trash2 /> Endgültig löschen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </header>
  );
}

function StatusMenu({ item }: { item: CaseItem }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="hidden sm:inline-flex">
          Status ändern <ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel>Status</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={item.status}
          onValueChange={(v) => {
            setCaseStatus(item.id, v as CaseStatus);
          }}
        >
          {[...STATUS_FLOW, "geschlossen" as const].map((s) => (
            <DropdownMenuRadioItem key={s} value={s} className="items-start">
              <span>
                <span className="block">{STATUS_META[s].label}</span>
                <span className="block text-xs text-muted-foreground">{STATUS_META[s].description}</span>
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Interaktiver Status-Stepper: Jeder Schritt ist ein Button. Auf dem Handy
 * kompakt mit Beschriftung des aktuellen Schritts, ab sm mit allen Labels.
 */
function StatusStepper({ item }: { item: CaseItem }) {
  const current = STATUS_META[item.status].step;
  const closed = item.status === "geschlossen";
  return (
    <nav aria-label="Status des Falls" className="surface rounded-3xl px-4 py-4 sm:px-6 sm:py-5">
      <ol className="flex items-start">
        {STATUS_FLOW.map((s, i) => {
          const reached = i <= current && !closed;
          const isCurrent = s === item.status;
          const resolved = s === "geloest";
          return (
            <li key={s} className="relative flex flex-1 flex-col items-center last:flex-none sm:last:flex-1">
              {i < STATUS_FLOW.length - 1 && (
                <span aria-hidden className="absolute top-[15px] left-[calc(50%+18px)] h-0.5 w-[calc(100%-36px)] overflow-hidden rounded-full bg-surface-3 sm:top-[17px]">
                  <motion.span
                    className={cn("block h-full", item.status === "geloest" ? "bg-success" : "bg-gradient-brand")}
                    initial={false}
                    animate={{ scaleX: i < current && !closed ? 1 : 0 }}
                    style={{ originX: 0 }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  />
                </span>
              )}
              <button
                type="button"
                onClick={(e) => {
                  if (isCurrent) return;
                  setCaseStatus(item.id, s, originOf(e.currentTarget));
                  if (!resolved) toast.success(`Status: ${STATUS_META[s].label}`);
                }}
                aria-current={isCurrent ? "step" : undefined}
                aria-label={`${STATUS_META[s].label}${isCurrent ? " (aktueller Status)" : " – Status setzen"}`}
                className={cn(
                  "relative z-10 grid size-8 place-items-center rounded-full text-xs font-semibold tabular-nums ring-1 transition-all outline-none ring-inset focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:size-9",
                  reached
                    ? item.status === "geloest"
                      ? "bg-success text-white ring-success"
                      : "bg-brand-solid text-white ring-brand-solid"
                    : "bg-card text-muted-foreground ring-border-strong hover:ring-brand hover:text-brand-strong",
                  isCurrent && !closed && "shadow-[0_0_0_4px_var(--brand-soft)]",
                )}
              >
                {reached && !isCurrent ? <Check className="size-4" /> : i + 1}
              </button>
              <span
                className={cn(
                  "mt-2 hidden max-w-[11ch] text-center text-[11px] leading-tight sm:block",
                  isCurrent ? "font-semibold text-foreground" : "text-muted-foreground",
                )}
              >
                {STATUS_META[s].label}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-center text-[13px] sm:hidden">
        <span className="font-semibold">{STATUS_META[item.status].label}</span>
        <span className="text-muted-foreground"> – {STATUS_META[item.status].description}</span>
      </p>
      {closed && <p className="mt-3 text-center text-[13px] text-muted-foreground">Dieser Fall ist archiviert. Tippe auf einen Schritt, um ihn wieder zu öffnen.</p>}
    </nav>
  );
}

function NextDeadlineHint({ item }: { item: CaseItem }) {
  // Erledigte Fälle mahnen keine Fristen mehr an.
  if (!isActiveStatus(item.status)) return null;
  const next = nextDeadlineForCase(item);
  if (!next) return null;
  const tone = urgencyTone(next.days);
  if (tone === "later") return null;
  const urgent = tone === "urgent" || tone === "overdue";
  return (
    <motion.a
      href="#fristen"
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "mt-3 flex items-center gap-3 rounded-2xl px-4 py-3 text-sm ring-1 ring-inset outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 lg:hidden",
        urgent ? "bg-destructive-soft text-destructive-strong ring-destructive/20" : "bg-warning-soft text-warning-strong ring-warning/25",
      )}
    >
      <CalendarClock className="size-4 shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="font-semibold">{next.title}</span> · {formatDaysUntil(next.dueDate)}
      </span>
    </motion.a>
  );
}

function CaseFacts({ item }: { item: CaseItem }) {
  const rows: { label: string; value: React.ReactNode }[] = [
    { label: "Kategorie", value: CATEGORY_META[item.category].label },
    { label: "Unternehmen", value: item.company },
    { label: "Kaufdatum", value: item.purchaseDate ? formatDate(item.purchaseDate) : "–" },
    { label: "Betrag", value: item.amount !== undefined ? formatCurrency(item.amount) : "–" },
    { label: "Angelegt", value: formatDate(item.createdAt) },
    { label: "Zuletzt geändert", value: formatRelative(item.updatedAt) },
  ];
  if (item.resolvedAt) rows.push({ label: "Gelöst am", value: formatDate(item.resolvedAt) });
  return (
    <section aria-labelledby="details-titel" className="surface rounded-3xl p-5">
      <h2 id="details-titel" className="mb-3 text-[15px] font-semibold tracking-tight">
        Details
      </h2>
      <dl className="divide-y divide-border text-sm">
        {rows.map((r) => (
          <div key={r.label} className="flex justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
            <dt className="text-muted-foreground">{r.label}</dt>
            <dd className="min-w-0 truncate text-right font-medium">{r.value}</dd>
          </div>
        ))}
      </dl>
      {item.description && (
        <div className="mt-4 rounded-2xl bg-surface-2/70 p-3.5 text-[13px] leading-relaxed text-foreground/85 ring-1 ring-border ring-inset">
          {item.description}
        </div>
      )}
    </section>
  );
}
