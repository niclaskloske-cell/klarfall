"use client";

import { CalendarCheck2, CalendarClock, CircleCheck, FileSignature, Plus, ReceiptEuro } from "lucide-react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { AnimatedNumber } from "@/components/motion/primitives";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState, ListSkeleton } from "@/components/states/states";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { CONTRACT_CATEGORY_LABEL } from "@/config/case-meta";
import { describeContract, type ContractOverview } from "@/lib/contracts";
import { formatCurrency, formatDate, formatDaysUntil } from "@/lib/format";
import { setCancellationConfirmed } from "@/lib/store/actions";
import { useAppState } from "@/lib/store/store";
import { cn } from "@/lib/utils";
import type { Contract, ContractCategory } from "@/types/domain";
import { CancelContractDialog } from "./cancel-dialog";
import { ContractDetailSheet } from "./contract-detail-sheet";
import { ContractFormDialog } from "./contract-form-dialog";
import { ContractIcon, ContractPhaseBadge, dateLabel, TermProgress } from "./contract-visuals";

type Tab = "aktiv" | "gekuendigt" | "alle";
interface Row {
  contract: Contract;
  overview: ContractOverview;
}

/** Sortierung: dringende Fristen zuerst, dann feste Stichtage, dann flexible Verträge nach Kosten. */
function rank(r: Row) {
  if (r.overview.deadlineDays !== undefined) return r.overview.deadlineDays;
  if (r.overview.phase === "gekuendigt") return 5000 + new Date(r.contract.cancellation?.effectiveDate ?? 0).getTime() / 864e5 / 1e4;
  if (r.overview.phase === "beendet") return 9000;
  return 3000 - r.contract.monthlyCost / 100;
}

export function ContractsView() {
  const state = useAppState();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [tab, setTab] = useState<Tab>("aktiv");
  const [form, setForm] = useState<{ open: boolean; contract?: Contract; thenCancel?: boolean }>({ open: false });

  const contractId = params.get("vertrag");
  const action = params.get("aktion");
  const selected = contractId ? state?.contracts.find((c) => c.id === contractId) : undefined;
  // Nach dem Abschluss bleibt der Dialog für die Erfolgsansicht offen, obwohl der Vertrag nun gekündigt ist.
  const [completedId, setCompletedId] = useState<string | null>(null);
  const cancelOpen = action === "kuendigen" && !!selected && (selected.status === "aktiv" || completedId === selected.id);
  const pickerOpen = !!state && action === "kuendigen" && !contractId && !form.open;
  const detailOpen = !!selected && !cancelOpen;

  const setParams = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null) next.delete(k);
      else next.set(k, v);
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  // Unbekannte oder entfernte Verträge sauber abfangen
  const lastResolved = useRef<string | null>(null);
  useEffect(() => {
    if (!state || !contractId) return;
    if (selected) {
      lastResolved.current = contractId;
      if (action === "kuendigen" && selected.status !== "aktiv" && completedId !== selected.id) {
        toast("Bereits gekündigt", { id: "ct-already", description: `${selected.provider} · ${selected.name}` });
        setParams({ aktion: null });
      }
      return;
    }
    if (lastResolved.current !== contractId) toast.error("Vertrag nicht gefunden", { id: "ct-missing", description: "Er wurde möglicherweise entfernt." });
    setParams({ vertrag: null, aktion: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, contractId, selected, action, completedId]);

  const rows = useMemo<Row[]>(() => (state?.contracts ?? []).map((contract) => ({ contract, overview: describeContract(contract) })), [state]);
  const visible = rows
    .filter((r) => (tab === "aktiv" ? r.contract.status === "aktiv" : tab === "gekuendigt" ? r.contract.status !== "aktiv" : true))
    .sort((a, b) => rank(a) - rank(b));
  const counts = {
    aktiv: rows.filter((r) => r.contract.status === "aktiv").length,
    gekuendigt: rows.filter((r) => r.contract.status !== "aktiv").length,
    alle: rows.length,
  };

  const openCancel = (id: string) => setParams({ vertrag: id, aktion: "kuendigen" });

  return (
    <div>
      <PageHeader
        title="Verträge"
        description="Laufzeiten, Kündigungsfristen und Kosten im Blick – und Kündigungen in wenigen Schritten."
        actions={
          <>
            <Button variant="outline" className="hidden sm:inline-flex" onClick={() => setParams({ vertrag: null, aktion: "kuendigen" })} disabled={!counts.aktiv}>
              <FileSignature /> Kündigen
            </Button>
            <Button className="hidden sm:inline-flex" onClick={() => setForm({ open: true })}>
              <Plus /> Vertrag hinzufügen
            </Button>
          </>
        }
      />

      {!state ? (
        <div className="grid gap-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-28 rounded-3xl" />
            ))}
          </div>
          <div className="surface rounded-3xl p-5">
            <ListSkeleton rows={3} />
          </div>
        </div>
      ) : rows.length === 0 ? (
        <div className="surface rounded-3xl">
          <EmptyState
            icon={FileSignature}
            title="Noch keine Verträge"
            description="Trage Handy, Streaming, Fitnessstudio oder Versicherungen ein. KLARFALL rechnet die Kündigungsfristen aus und erinnert dich rechtzeitig."
            action={
              <Button onClick={() => setForm({ open: true })}>
                <Plus /> Ersten Vertrag hinzufügen
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <Kpis rows={rows} onOpen={(id) => setParams({ vertrag: id, aktion: null })} />

          <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
            <section aria-label="Vertragsliste" className="min-w-0">
              <div role="tablist" aria-label="Verträge filtern" className="mb-4 inline-flex rounded-xl bg-surface-2 p-1 ring-1 ring-border ring-inset">
                <LayoutGroup id="contract-tab">
                  {(["aktiv", "gekuendigt", "alle"] as Tab[]).map((t) => (
                    <button
                      key={t}
                      role="tab"
                      aria-selected={tab === t}
                      onClick={() => setTab(t)}
                      className={cn(
                        "relative flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-sm font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40",
                        tab === t ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {tab === t && <motion.span layoutId="contract-pill" className="absolute inset-0 rounded-lg bg-card shadow-sm" transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
                      <span className="relative">{t === "aktiv" ? "Aktiv" : t === "gekuendigt" ? "Gekündigt" : "Alle"}</span>
                      <span className="relative text-xs text-muted-foreground tabular-nums">{counts[t]}</span>
                    </button>
                  ))}
                </LayoutGroup>
              </div>

              {visible.length === 0 ? (
                <div className="surface rounded-3xl">
                  <EmptyState
                    compact
                    icon={tab === "gekuendigt" ? CalendarCheck2 : FileSignature}
                    title={tab === "gekuendigt" ? "Keine gekündigten Verträge" : "Keine aktiven Verträge"}
                    description={tab === "gekuendigt" ? "Kündigungen, die du hier vorbereitest, behältst du an dieser Stelle im Blick." : "Füge einen Vertrag hinzu, um Fristen zu überwachen."}
                  />
                </div>
              ) : (
                <motion.ul layout className="grid grid-cols-[minmax(0,1fr)] gap-3">
                  <AnimatePresence initial={false} mode="popLayout">
                    {visible.map((r, i) => (
                      <motion.li
                        key={r.contract.id}
                        layout
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 8) * 0.04, duration: 0.35, ease: [0.22, 1, 0.36, 1] } }}
                        exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.15 } }}
                      >
                        <ContractCard row={r} onOpen={() => setParams({ vertrag: r.contract.id, aktion: null })} onCancel={() => openCancel(r.contract.id)} />
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </motion.ul>
              )}
            </section>

            <aside className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6">
              <DeadlinePlan rows={rows} onOpen={(id) => setParams({ vertrag: id, aktion: null })} />
              <CostBreakdown rows={rows} />
            </aside>
          </div>
        </>
      )}

      {/* Mobil: schwebender Button über der Bottom-Navigation */}
      <Button
        onClick={() => setForm({ open: true })}
        size="icon-lg"
        className="fixed right-4 bottom-[calc(88px+env(safe-area-inset-bottom))] z-20 size-14 rounded-2xl shadow-lg sm:hidden"
        aria-label="Vertrag hinzufügen"
      >
        <Plus className="size-6" />
      </Button>

      <ContractFormDialog
        open={form.open}
        contract={form.contract}
        onOpenChange={(open) => {
          setForm((f) => ({ ...f, open }));
          if (!open && form.thenCancel && action === "kuendigen" && !contractId) setParams({ aktion: null });
        }}
        onSaved={(id) => {
          if (form.thenCancel) setParams({ vertrag: id, aktion: "kuendigen" });
        }}
      />
      <ContractDetailSheet
        contract={selected}
        open={detailOpen}
        onOpenChange={(o) => !o && setParams({ vertrag: null, aktion: null })}
        onCancel={openCancel}
        onEdit={(c) => setForm({ open: true, contract: c })}
      />
      <CancelContractDialog
        contract={selected}
        open={cancelOpen}
        onCompleted={setCompletedId}
        onOpenChange={(o) => {
          if (o) return;
          setCompletedId(null);
          setParams({ vertrag: null, aktion: null });
        }}
      />
      <CancelPicker
        open={pickerOpen}
        rows={rows.filter((r) => r.contract.status === "aktiv").sort((a, b) => rank(a) - rank(b))}
        onPick={openCancel}
        onAdd={() => setForm({ open: true, thenCancel: true })}
        onClose={() => setParams({ aktion: null })}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Kpis({ rows, onOpen }: { rows: Row[]; onOpen: (id: string) => void }) {
  const running = rows.filter((r) => r.overview.phase !== "beendet");
  const monthly = running.reduce((sum, r) => sum + r.contract.monthlyCost, 0);
  const next = rows
    .filter((r) => r.overview.deadlineDays !== undefined && r.overview.deadlineDays >= 0)
    .sort((a, b) => a.overview.deadlineDays! - b.overview.deadlineDays!)[0];
  const flexible = rows.filter((r) => r.overview.phase === "flexibel");
  const cancelled = rows.filter((r) => r.overview.phase === "gekuendigt");
  const pending = cancelled.filter((r) => !r.contract.cancellation?.confirmed).length;
  const active = rows.filter((r) => r.contract.status === "aktiv").length;

  const tile = "surface flex flex-col justify-between gap-3 rounded-3xl p-4 sm:p-5";
  const label = "flex items-center gap-1.5 text-xs font-medium text-muted-foreground";
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div className={tile}>
        <p className={label}>
          <ReceiptEuro className="size-3.5" /> Fixkosten pro Monat
        </p>
        <div>
          <p className="text-2xl font-semibold tracking-tight tabular-nums sm:text-[28px]">
            <AnimatedNumber value={monthly / 100} format={(n) => formatCurrency(Math.round(n * 100))} />
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">{formatCurrency(monthly * 12)} im Jahr</p>
        </div>
      </div>
      {next ? (
        <button
          type="button"
          onClick={() => onOpen(next.contract.id)}
          className={cn(tile, "text-left outline-none transition-shadow hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/40")}
        >
          <p className={label}>
            <CalendarClock className="size-3.5" /> Nächste Kündigungsfrist
          </p>
          <div className="min-w-0">
            <p
              className={cn(
                "text-2xl font-semibold tracking-tight sm:text-[28px]",
                next.overview.urgency === "high" ? "text-destructive-strong" : next.overview.urgency === "medium" ? "text-warning-strong" : "",
              )}
            >
              {formatDaysUntil(next.overview.dates.deadline.toISOString())}
            </p>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              bis {dateLabel(next.overview.dates.deadline.toISOString())} · {next.contract.provider}
            </p>
          </div>
        </button>
      ) : (
        <div className={tile}>
          <p className={label}>
            <CalendarClock className="size-3.5" /> Nächste Kündigungsfrist
          </p>
          <div>
            <p className="text-2xl font-semibold tracking-tight sm:text-[28px]">Keine</p>
            <p className="mt-0.5 text-xs text-muted-foreground">Kein fester Stichtag in Sicht</p>
          </div>
        </div>
      )}
      <div className={tile}>
        <p className={label}>
          <CircleCheck className="size-3.5" /> Jederzeit kündbar
        </p>
        <div>
          <p className="text-2xl font-semibold tracking-tight tabular-nums sm:text-[28px]">{flexible.length}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            von {active} aktiven {active === 1 ? "Vertrag" : "Verträgen"}
          </p>
        </div>
      </div>
      <div className={tile}>
        <p className={label}>
          <CalendarCheck2 className="size-3.5" /> Gekündigt
        </p>
        <div>
          <p className="text-2xl font-semibold tracking-tight tabular-nums sm:text-[28px]">{cancelled.length}</p>
          <p className={cn("mt-0.5 text-xs", pending ? "font-medium text-warning-strong" : "text-muted-foreground")}>
            {cancelled.length === 0 ? "Keine offenen Kündigungen" : pending ? `${pending} Bestätigung${pending === 1 ? "" : "en"} ausstehend` : "Alle bestätigt"}
          </p>
        </div>
      </div>
    </div>
  );
}

function ContractCard({ row, onOpen, onCancel }: { row: Row; onOpen: () => void; onCancel: () => void }) {
  const { contract: c, overview } = row;
  const awaitingConfirmation = overview.phase === "gekuendigt" && !c.cancellation?.confirmed;
  return (
    <div className="group surface relative rounded-3xl p-4 transition-shadow duration-300 hover:shadow-md sm:p-5">
      <div className="flex gap-3.5 sm:gap-4">
        <ContractIcon contract={c} className={cn(overview.phase === "beendet" && "opacity-60")} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-[15px] leading-snug font-medium">
                <button
                  type="button"
                  onClick={onOpen}
                  className="text-left outline-none transition-colors group-hover:text-brand-strong after:absolute after:inset-0 after:rounded-3xl focus-visible:after:ring-[3px] focus-visible:after:ring-ring/40"
                >
                  {c.name}
                </button>
              </h3>
              <p className="mt-0.5 truncate text-[13px] text-muted-foreground">
                {c.provider} · {CONTRACT_CATEGORY_LABEL[c.category]}
              </p>
            </div>
            <p className="shrink-0 text-right">
              <span className={cn("block text-[15px] font-semibold tabular-nums", overview.phase === "beendet" && "text-muted-foreground line-through")}>{formatCurrency(c.monthlyCost)}</span>
              <span className="block text-[11px] text-muted-foreground">pro Monat</span>
            </p>
          </div>
          <TermProgress overview={overview} className="mt-4" />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <ContractPhaseBadge contract={c} overview={overview} className="min-w-0" />
            {(c.status === "aktiv" || awaitingConfirmation) && (
              <div className="relative z-10 ml-auto">
                {c.status === "aktiv" ? (
                  <Button size="sm" variant={overview.urgency === "high" ? "default" : "outline"} onClick={onCancel}>
                    Kündigen
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setCancellationConfirmed(c.id, true);
                      toast.success("Kündigung als bestätigt markiert", {
                        description: c.provider,
                        action: { label: "Rückgängig", onClick: () => setCancellationConfirmed(c.id, false) },
                      });
                    }}
                  >
                    <CircleCheck /> Bestätigung erhalten
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Chronologische Liste kommender Stichtage (12 Monate). */
function DeadlinePlan({ rows, onOpen }: { rows: Row[]; onOpen: (id: string) => void }) {
  const items = rows
    .flatMap((r): { row: Row; date: Date; kind: "frist" | "ende" }[] => {
      if (r.overview.deadlineDays !== undefined && r.overview.deadlineDays >= 0 && r.overview.deadlineDays <= 365) {
        return [{ row: r, date: r.overview.dates.deadline, kind: "frist" }];
      }
      if (r.overview.phase === "gekuendigt" && r.contract.cancellation) {
        return [{ row: r, date: new Date(r.contract.cancellation.effectiveDate), kind: "ende" }];
      }
      return [];
    })
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  return (
    <section className="surface rounded-3xl p-5" aria-labelledby="plan-title">
      <h2 id="plan-title" className="text-[15px] font-semibold">
        Fristen-Zeitplan
      </h2>
      <p className="mt-0.5 text-xs text-muted-foreground">Kündigungsfristen und Vertragsenden der nächsten 12 Monate</p>
      {items.length === 0 ? (
        <p className="mt-4 rounded-2xl bg-surface-2 p-4 text-center text-xs text-muted-foreground">Keine festen Stichtage – deine Verträge sind flexibel kündbar.</p>
      ) : (
        <ol className="mt-4 grid gap-1">
          {items.map(({ row, date, kind }) => {
            const days = formatDaysUntil(date.toISOString());
            const urgent = kind === "frist" && row.overview.urgency === "high";
            return (
              <li key={`${row.contract.id}-${kind}`}>
                <button
                  type="button"
                  onClick={() => onOpen(row.contract.id)}
                  className="flex w-full items-center gap-3 rounded-2xl p-2 text-left outline-none transition-colors hover:bg-surface-2 focus-visible:ring-[3px] focus-visible:ring-ring/40"
                >
                  <span
                    className={cn(
                      "grid w-12 shrink-0 place-items-center rounded-xl py-1.5 leading-none",
                      urgent ? "bg-destructive-soft text-destructive-strong" : kind === "ende" ? "bg-success-soft text-success-strong" : "bg-surface-2",
                    )}
                  >
                    <span className="text-[15px] font-semibold tabular-nums">{date.getDate()}</span>
                    <span className="mt-0.5 text-[10px] font-medium uppercase">{date.toLocaleDateString("de-DE", { month: "short" }).replace(".", "")}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{row.contract.provider}</span>
                    <span className={cn("block truncate text-xs", urgent ? "font-medium text-destructive-strong" : "text-muted-foreground")}>
                      {kind === "frist" ? `Kündigen bis · ${days}` : `Vertragsende · ${days}`}
                    </span>
                  </span>
                  {kind === "ende" ? <CalendarCheck2 className="size-4 shrink-0 text-success-strong" /> : <CalendarClock className={cn("size-4 shrink-0", urgent ? "text-destructive-strong" : "text-muted-foreground")} />}
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

/** Monatskosten nach Kategorie – eine Farbe, sortiert, Werte direkt beschriftet. */
function CostBreakdown({ rows }: { rows: Row[] }) {
  const byCategory = new Map<ContractCategory, number>();
  rows
    .filter((r) => r.contract.status === "aktiv")
    .forEach((r) => byCategory.set(r.contract.category, (byCategory.get(r.contract.category) ?? 0) + r.contract.monthlyCost));
  const entries = [...byCategory.entries()].sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((s, [, v]) => s + v, 0);
  const max = entries[0]?.[1] ?? 0;
  if (!entries.length || total === 0) return null;
  return (
    <section className="surface rounded-3xl p-5" aria-labelledby="cost-title">
      <h2 id="cost-title" className="text-[15px] font-semibold">
        Kosten nach Kategorie
      </h2>
      <p className="mt-0.5 text-xs text-muted-foreground">Aktive Verträge, pro Monat</p>
      <ul className="mt-4 grid gap-3.5">
        {entries.map(([cat, value], i) => (
          <li key={cat} title={`${CONTRACT_CATEGORY_LABEL[cat]}: ${formatCurrency(value)} pro Monat (${Math.round((value / total) * 100)} %)`}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate">{CONTRACT_CATEGORY_LABEL[cat]}</span>
              <span className="shrink-0 font-medium tabular-nums">
                {formatCurrency(value)} <span className="text-xs font-normal text-muted-foreground">· {Math.round((value / total) * 100)} %</span>
              </span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-3" aria-hidden>
              <motion.div
                className="h-full rounded-full bg-brand"
                initial={{ width: 0 }}
                animate={{ width: `${(value / max) * 100}%` }}
                transition={{ duration: 0.7, delay: 0.1 + i * 0.05, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function CancelPicker({
  open,
  rows,
  onPick,
  onAdd,
  onClose,
}: {
  open: boolean;
  rows: Row[];
  onPick: (id: string) => void;
  onAdd: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Welchen Vertrag möchtest du kündigen?</DialogTitle>
          <DialogDescription>Wir berechnen den frühesten Termin und bereiten das Schreiben vor.</DialogDescription>
        </DialogHeader>
        {rows.length ? (
          <ul className="-mx-2 grid gap-1">
            {rows.map(({ contract: c, overview }) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => onPick(c.id)}
                  className="flex w-full items-center gap-3 rounded-2xl p-2 text-left outline-none transition-colors hover:bg-surface-2 focus-visible:ring-[3px] focus-visible:ring-ring/40"
                >
                  <ContractIcon contract={c} className="size-10 rounded-xl" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{c.name}</span>
                    <span className={cn("block truncate text-xs", overview.urgency === "high" ? "font-medium text-destructive-strong" : "text-muted-foreground")}>
                      {c.provider} ·{" "}
                      {overview.deadlineDays !== undefined
                        ? `kündbar bis ${dateLabel(overview.dates.deadline.toISOString())}`
                        : `Ende frühestens ${formatDate(overview.dates.earliestEnd.toISOString())}`}
                    </span>
                  </span>
                  <span className="text-sm font-medium tabular-nums">{formatCurrency(c.monthlyCost)}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-2xl bg-surface-2 p-4 text-sm text-muted-foreground">Du hast noch keine aktiven Verträge eingetragen.</p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onAdd}>
            <Plus /> Vertrag ist nicht dabei
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
