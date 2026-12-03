"use client";

import { ArrowDownWideNarrow, CalendarClock, Columns3, FolderOpen, List, Plus, Search, SearchX, X } from "lucide-react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useAppUi } from "@/components/layout/app-ui-context";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState, ListSkeleton } from "@/components/states/states";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { CATEGORY_META, isActiveStatus, STATUS_FLOW, STATUS_META } from "@/config/case-meta";
import { formatCurrency, formatDaysUntil, formatRelative } from "@/lib/format";
import { caseHref } from "@/lib/routes";
import { nextDeadlineForCase, urgencyTone } from "@/lib/selectors";
import { useAppState } from "@/lib/store/store";
import { cn } from "@/lib/utils";
import type { CaseCategory, CaseItem } from "@/types/domain";
import { CategoryIcon, PriorityIndicator, StatusBadge, StatusRail } from "./case-visuals";

type View = "aktiv" | "erledigt" | "alle";
type Sort = "aktualisiert" | "prioritaet" | "frist" | "betrag";

const SORT_LABEL: Record<Sort, string> = {
  aktualisiert: "Zuletzt aktualisiert",
  prioritaet: "Priorität",
  frist: "Nächste Frist",
  betrag: "Betrag",
};

const PRIO_RANK = { hoch: 0, mittel: 1, niedrig: 2 };

export function CasesView() {
  const state = useAppState();
  const { openNewCase } = useAppUi();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const view = (params.get("ansicht") as View) ?? "aktiv";
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CaseCategory | "alle">("alle");
  const [sort, setSort] = useState<Sort>("aktualisiert");
  const [layout, setLayout] = useState<"liste" | "board">("liste");

  const setView = (v: View) => {
    const next = new URLSearchParams(params);
    next.set("ansicht", v);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };

  const cases = useMemo(() => {
    if (!state) return [];
    const q = query.trim().toLowerCase();
    return state.cases
      .filter((c) => (view === "aktiv" ? isActiveStatus(c.status) : view === "erledigt" ? !isActiveStatus(c.status) : true))
      .filter((c) => category === "alle" || c.category === category)
      .filter((c) => !q || `${c.title} ${c.company} ${c.description}`.toLowerCase().includes(q))
      .sort((a, b) => {
        if (sort === "prioritaet") return PRIO_RANK[a.priority] - PRIO_RANK[b.priority];
        if (sort === "betrag") return (b.amount ?? 0) - (a.amount ?? 0);
        if (sort === "frist") return (nextDeadlineForCase(a)?.days ?? 9999) - (nextDeadlineForCase(b)?.days ?? 9999);
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [state, view, category, query, sort]);

  const counts = useMemo(() => {
    const all = state?.cases ?? [];
    return { aktiv: all.filter((c) => isActiveStatus(c.status)).length, erledigt: all.filter((c) => !isActiveStatus(c.status)).length, alle: all.length };
  }, [state]);

  const filtersActive = query !== "" || category !== "alle";

  return (
    <div>
      <PageHeader
        title="Meine Fälle"
        description="Alle Anliegen an einem Ort – mit Status, Fristen und Schreiben."
        actions={
          <Button onClick={() => openNewCase()} className="hidden sm:inline-flex">
            <Plus /> Neuer Fall
          </Button>
        }
      />

      {/* Ansicht */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div role="tablist" aria-label="Fälle filtern" className="inline-flex rounded-xl bg-surface-2 p-1 ring-1 ring-border ring-inset">
          <LayoutGroup id="case-view">
            {(["aktiv", "erledigt", "alle"] as View[]).map((v) => (
              <button
                key={v}
                role="tab"
                aria-selected={view === v}
                onClick={() => setView(v)}
                className={cn(
                  "relative flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-sm font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40",
                  view === v ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {view === v && <motion.span layoutId="view-pill" className="absolute inset-0 rounded-lg bg-card shadow-sm" transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
                <span className="relative capitalize">{v === "aktiv" ? "Aktiv" : v === "erledigt" ? "Erledigt" : "Alle"}</span>
                <span className="relative text-xs text-muted-foreground tabular-nums">{state ? counts[v] : "–"}</span>
              </button>
            ))}
          </LayoutGroup>
        </div>
        <div className="ml-auto flex items-center gap-1">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-10 sm:h-9">
                <ArrowDownWideNarrow /> <span className="hidden sm:inline">{SORT_LABEL[sort]}</span>
                <span className="sr-only sm:hidden">Sortierung: {SORT_LABEL[sort]}</span>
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
              { id: "liste" as const, icon: List, label: "Liste" },
              { id: "board" as const, icon: Columns3, label: "Board" },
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

      {/* Suche & Kategorien */}
      <div className="mb-6 space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Fälle durchsuchen …"
            aria-label="Fälle durchsuchen"
            className="h-11 pl-10 sm:h-10"
            type="search"
          />
        </div>
        <div className="-mx-4 sm:mx-0">
          <ul className="no-scrollbar flex gap-1.5 overflow-x-auto px-4 sm:flex-wrap sm:px-0" aria-label="Kategorie">
            {(["alle", ...Object.keys(CATEGORY_META)] as (CaseCategory | "alle")[]).map((cat) => {
              const active = category === cat;
              const meta = cat === "alle" ? null : CATEGORY_META[cat];
              return (
                <li key={cat}>
                  <button
                    onClick={() => setCategory(cat)}
                    aria-pressed={active}
                    className={cn(
                      "flex h-9 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium whitespace-nowrap transition-all outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40",
                      active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:border-border-strong hover:text-foreground",
                    )}
                  >
                    {meta && <meta.icon className="size-3.5" />}
                    {meta ? meta.label : "Alle Kategorien"}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {!state ? (
        <div className="surface rounded-3xl p-5">
          <ListSkeleton rows={4} />
        </div>
      ) : cases.length === 0 ? (
        <div className="surface rounded-3xl">
          {filtersActive ? (
            <EmptyState
              icon={SearchX}
              title="Keine passenden Fälle"
              description="Probiere einen anderen Suchbegriff oder setze die Filter zurück."
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setQuery("");
                    setCategory("alle");
                  }}
                >
                  <X /> Filter zurücksetzen
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={FolderOpen}
              title={view === "erledigt" ? "Noch keine erledigten Fälle" : "Keine aktiven Fälle"}
              description={view === "erledigt" ? "Sobald du einen Fall löst oder schließt, findest du ihn hier." : "Lege einen Fall an oder beschreibe dein Anliegen dem KI-Assistenten."}
              action={
                <>
                  <Button onClick={() => openNewCase()}>
                    <Plus /> Fall anlegen
                  </Button>
                  <Button variant="outline" asChild>
                    <Link href="/assistent/">Assistent fragen</Link>
                  </Button>
                </>
              }
            />
          )}
        </div>
      ) : layout === "liste" ? (
        <motion.ul layout className="grid grid-cols-[minmax(0,1fr)] gap-3">
          <AnimatePresence initial={false} mode="popLayout">
            {cases.map((c, i) => (
              <motion.li
                key={c.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 8) * 0.04, duration: 0.35, ease: [0.22, 1, 0.36, 1] } }}
                exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.15 } }}
              >
                <CaseCard item={c} />
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      ) : (
        <CaseBoard cases={cases} />
      )}

      {/* Mobil: schwebender Button über der Bottom-Navigation */}
      <Button
        onClick={() => openNewCase()}
        size="icon-lg"
        className="fixed right-4 bottom-[calc(88px+env(safe-area-inset-bottom))] z-20 size-14 rounded-2xl shadow-lg sm:hidden"
        aria-label="Neuen Fall anlegen"
      >
        <Plus className="size-6" />
      </Button>
    </div>
  );
}

export function CaseCard({ item: c, compact }: { item: CaseItem; compact?: boolean }) {
  const next = nextDeadlineForCase(c);
  const tone = next ? urgencyTone(next.days) : undefined;
  return (
    <Link
      href={caseHref(c.id)}
      className="group surface block rounded-3xl p-4 outline-none transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/40 sm:p-5"
    >
      <div className="flex gap-3.5 sm:gap-4">
        <CategoryIcon category={c.category} size={compact ? "sm" : "md"} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="line-clamp-2 text-[15px] leading-snug font-medium transition-colors group-hover:text-brand-strong">{c.title}</p>
              <p className="mt-0.5 truncate text-[13px] text-muted-foreground">
                {CATEGORY_META[c.category].label} · {c.company}
              </p>
            </div>
            {!compact && c.amount !== undefined && <p className="shrink-0 text-[15px] font-semibold tabular-nums">{formatCurrency(c.amount)}</p>}
          </div>
          {!compact && <StatusRail status={c.status} className="mt-4" animate={false} />}
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
            <StatusBadge status={c.status} />
            <PriorityIndicator priority={c.priority} />
            {next ? (
              <span
                className={cn(
                  "inline-flex items-center gap-1",
                  tone === "urgent" || tone === "overdue" ? "font-medium text-destructive-strong" : tone === "soon" ? "text-warning-strong" : "text-muted-foreground",
                )}
              >
                <CalendarClock className="size-3.5" /> Frist {formatDaysUntil(next.dueDate)}
              </span>
            ) : null}
            <span className="ml-auto text-muted-foreground">{formatRelative(c.updatedAt)}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}

function CaseBoard({ cases }: { cases: CaseItem[] }) {
  const columns = [...STATUS_FLOW, "geschlossen" as const].filter((s) => cases.some((c) => c.status === s) || STATUS_FLOW.includes(s));
  return (
    <div className="-mx-4 sm:mx-0">
      <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:px-0">
        {columns.map((status) => {
          const items = cases.filter((c) => c.status === status);
          return (
            <section key={status} aria-label={STATUS_META[status].label} className="w-[82%] shrink-0 snap-start rounded-3xl bg-surface-2/70 p-2.5 ring-1 ring-border ring-inset sm:w-72">
              <header className="flex items-center gap-2 px-2 pt-1 pb-2.5">
                <span className={cn("size-2 rounded-full", STATUS_META[status].dot)} />
                <h3 className="text-sm font-semibold">{STATUS_META[status].label}</h3>
                <span className="ml-auto text-xs text-muted-foreground tabular-nums">{items.length}</span>
              </header>
              <ul className="space-y-2">
                {items.map((c) => (
                  <motion.li key={c.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <CaseCard item={c} compact />
                  </motion.li>
                ))}
                {items.length === 0 && <li className="rounded-2xl border border-dashed border-border-strong px-3 py-6 text-center text-xs text-muted-foreground">Keine Fälle</li>}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
