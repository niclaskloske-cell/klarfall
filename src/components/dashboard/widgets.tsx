"use client";

import {
  ArrowRight,
  Bot,
  CalendarCheck2,
  CalendarClock,
  CircleAlert,
  FileSignature,
  FileText,
  FolderKanban,
  FolderOpen,
  Gem,
  History,
  ListChecks,
  Sparkles,
  Upload,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { UsageMeters, usageResetDate } from "@/components/billing/usage-meters";
import { AnimatedNumber, Stagger, StaggerItem } from "@/components/motion/primitives";
import { CategoryIcon, StatusBadge, StatusRail } from "@/components/cases/case-visuals";
import { DocThumb } from "@/components/documents/doc-thumb";
import { EmptyState, ListSkeleton } from "@/components/states/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { isActiveStatus } from "@/config/case-meta";
import { PLANS } from "@/config/plans";
import { formatBytes, formatCurrency, formatDaysUntil, formatRelative } from "@/lib/format";
import { caseHref } from "@/lib/routes";
import { getUpcomingDeadlines, nextDeadlineForCase, urgencyTone } from "@/lib/selectors";
import { cn } from "@/lib/utils";
import type { Activity, AppState } from "@/types/domain";

/* ------------------------------------------------------------------ */

export function Panel({
  title,
  icon: Icon,
  action,
  children,
  className,
  bodyClassName,
}: {
  title: string;
  icon?: LucideIcon;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("surface flex min-w-0 flex-col rounded-3xl", className)} aria-label={title}>
      <header className="flex items-center justify-between gap-3 px-5 pt-5 pb-3">
        <h2 className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
          {Icon && <Icon className="size-4 text-muted-foreground" />}
          {title}
        </h2>
        {action}
      </header>
      <div className={cn("flex-1 px-5 pb-5", bodyClassName)}>{children}</div>
    </section>
  );
}

function PanelLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="group inline-flex min-h-11 items-center gap-1 rounded-lg text-[13px] font-medium text-brand-strong outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 sm:min-h-0"
    >
      {children}
      <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/* KPI-Zeile                                                           */
/* ------------------------------------------------------------------ */

export function KpiStrip({ state }: { state: AppState }) {
  const active = state.cases.filter((c) => isActiveStatus(c.status));
  const deadlines = getUpcomingDeadlines(state).filter((d) => d.days <= 7);
  const inClarification = active.reduce((sum, c) => sum + (c.amount ?? 0), 0);
  const resolved = state.cases.filter((c) => c.status === "geloest").length;

  const items = [
    { label: "Aktive Fälle", value: active.length, icon: FolderKanban, href: "/faelle/" },
    { label: "Fristen in 7 Tagen", value: deadlines.length, icon: CalendarClock, href: "#fristen", alert: deadlines.some((d) => d.days <= 3) },
    { label: "Betrag in Klärung", value: inClarification, icon: ListChecks, href: "/faelle/", currency: true },
    { label: "Gelöste Fälle", value: resolved, icon: CalendarCheck2, href: "/faelle/?ansicht=erledigt" },
  ];

  return (
    <Stagger as="section" aria-label="Kennzahlen" className="surface grid grid-cols-2 overflow-hidden rounded-3xl lg:grid-cols-4">
      {items.map((item, i) => (
        <StaggerItem
          key={item.label}
          className={cn(
            "border-border",
            i % 2 === 0 && "border-r",
            i < 2 && "border-b lg:border-b-0",
            i === 1 && "lg:border-r",
            i === 2 && "lg:border-r",
          )}
        >
          <Link
            href={item.href}
            className="group flex h-full flex-col gap-3 p-4 outline-none transition-colors hover:bg-surface-2/60 focus-visible:bg-surface-2/60 sm:p-5"
          >
            <span className="flex items-center justify-between text-[13px] text-muted-foreground">
              {item.label}
              <item.icon className="size-4 transition-colors group-hover:text-brand-strong" />
            </span>
            <span className="flex items-baseline gap-2">
              <AnimatedNumber
                value={item.currency ? item.value / 100 : item.value}
                format={item.currency ? (n) => formatCurrency(Math.round(n * 100)) : undefined}
                className="text-2xl font-semibold tracking-tight sm:text-[28px]"
              />
              {item.alert && (
                <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-1.5 py-0.5 text-[11px] font-medium text-warning-strong">
                  <CircleAlert className="size-3" /> bald
                </span>
              )}
            </span>
          </Link>
        </StaggerItem>
      ))}
    </Stagger>
  );
}

/* ------------------------------------------------------------------ */
/* Aktive Fälle                                                        */
/* ------------------------------------------------------------------ */

export function ActiveCases({ state, onNewCase }: { state: AppState; onNewCase: () => void }) {
  const active = state.cases
    .filter((c) => isActiveStatus(c.status))
    .sort((a, b) => (a.priority === "hoch" ? -1 : 0) - (b.priority === "hoch" ? -1 : 0) || b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 4);

  return (
    <Panel title="Aktive Fälle" icon={FolderKanban} action={<PanelLink href="/faelle/">Alle Fälle</PanelLink>} bodyClassName="px-2 pb-2 sm:px-2.5 sm:pb-2.5">
      {active.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="Keine aktiven Fälle"
          description="Wenn etwas schiefläuft – defektes Produkt, falsche Rechnung, lästiger Vertrag – lege hier deinen ersten Fall an."
          action={<Button onClick={onNewCase}>Ersten Fall anlegen</Button>}
        />
      ) : (
        <Stagger as="ul" className="space-y-1">
          {active.map((c) => {
            const next = nextDeadlineForCase(c);
            const tone = next ? urgencyTone(next.days) : undefined;
            return (
              <StaggerItem as="li" key={c.id}>
                <Link
                  href={caseHref(c.id)}
                  className="group flex gap-3.5 rounded-2xl p-3 outline-none transition-colors hover:bg-surface-2/70 focus-visible:bg-surface-2/70 sm:p-3.5"
                >
                  <CategoryIcon category={c.category} />
                  <div className="min-w-0 flex-1 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-medium sm:text-sm">{c.title}</p>
                        <p className="truncate text-[13px] text-muted-foreground">
                          {c.company}
                          {c.amount ? ` · ${formatCurrency(c.amount)}` : ""}
                        </p>
                      </div>
                      <StatusBadge status={c.status} className="hidden sm:inline-flex" />
                    </div>
                    <StatusRail status={c.status} />
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <StatusBadge status={c.status} className="sm:hidden" />
                      {next ? (
                        <span
                          className={cn(
                            "ml-auto inline-flex items-center gap-1",
                            tone === "urgent" || tone === "overdue" ? "font-medium text-destructive-strong" : tone === "soon" ? "text-warning-strong" : "text-muted-foreground",
                          )}
                        >
                          <CalendarClock className="size-3.5" />
                          {next.title.length > 28 ? "Frist" : next.title} {formatDaysUntil(next.dueDate)}
                        </span>
                      ) : (
                        <span className="ml-auto text-muted-foreground">Aktualisiert {formatRelative(c.updatedAt)}</span>
                      )}
                    </div>
                  </div>
                </Link>
              </StaggerItem>
            );
          })}
        </Stagger>
      )}
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* Fristen                                                             */
/* ------------------------------------------------------------------ */

const MONTH = new Intl.DateTimeFormat("de-DE", { month: "short" });

export function UpcomingDeadlines({ state }: { state: AppState }) {
  const deadlines = getUpcomingDeadlines(state).slice(0, 5);
  return (
    <Panel title="Anstehende Fristen" icon={CalendarClock} className="scroll-mt-24" action={<span id="fristen" />}>
      {deadlines.length === 0 ? (
        <EmptyState compact icon={CalendarCheck2} title="Keine offenen Fristen" description="Sobald ein Fall oder Vertrag eine Frist hat, erscheint sie hier – mit Erinnerung." />
      ) : (
        <Stagger as="ol" className="relative space-y-1">
          <span aria-hidden className="absolute top-3 bottom-3 left-[22px] w-px bg-border" />
          {deadlines.map((d) => {
            const tone = urgencyTone(d.days);
            const date = new Date(d.dueDate);
            const href = d.source.type === "case" ? caseHref(d.source.caseId) : `/vertraege/?vertrag=${d.source.contractId}`;
            return (
              <StaggerItem as="li" key={d.id}>
                <Link href={href} className="group relative flex items-center gap-3.5 rounded-2xl p-1.5 pr-2 outline-none hover:bg-surface-2/70 focus-visible:bg-surface-2/70">
                  <span
                    className={cn(
                      "relative z-10 flex size-[46px] shrink-0 flex-col items-center justify-center rounded-xl border bg-card leading-none",
                      tone === "urgent" || tone === "overdue" ? "border-destructive/40" : tone === "soon" ? "border-warning/50" : "border-border",
                    )}
                  >
                    <span className="text-base font-semibold tabular-nums">{date.getDate()}</span>
                    <span className="mt-0.5 text-[10px] font-medium text-muted-foreground uppercase">{MONTH.format(date).replace(".", "")}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{d.title}</span>
                    <span className="block truncate text-xs text-muted-foreground">{d.source.label}</span>
                  </span>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
                      tone === "urgent" || tone === "overdue"
                        ? "bg-destructive-soft text-destructive-strong"
                        : tone === "soon"
                          ? "bg-warning-soft text-warning-strong"
                          : "bg-surface-3 text-muted-foreground",
                    )}
                  >
                    {formatDaysUntil(d.dueDate)}
                  </span>
                </Link>
              </StaggerItem>
            );
          })}
        </Stagger>
      )}
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* Aktivitäten                                                         */
/* ------------------------------------------------------------------ */

const ACTIVITY_ICON: Record<Activity["icon"], LucideIcon> = {
  case: FolderKanban,
  document: FileText,
  letter: FileSignature,
  deadline: CalendarClock,
  contract: FileSignature,
  assistant: Bot,
  plan: Gem,
  status: ListChecks,
};

export function ActivityFeed({ state }: { state: AppState }) {
  const items = state.activities.slice(0, 5);
  return (
    <Panel title="Letzte Aktivitäten" icon={History}>
      {items.length === 0 ? (
        <EmptyState compact icon={History} title="Noch nichts passiert" description="Hier siehst du, was sich zuletzt in deinen Fällen getan hat." />
      ) : (
        <Stagger as="ol" className="space-y-0.5">
          {items.map((a, i) => {
            const Icon = ACTIVITY_ICON[a.icon];
            const content = (
              <>
                <span className="relative flex flex-col items-center self-stretch">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full border border-border bg-card">
                    <Icon className="size-3.5 text-muted-foreground" />
                  </span>
                  {i < items.length - 1 && <span aria-hidden className="w-px flex-1 bg-border" />}
                </span>
                <span className="min-w-0 flex-1 pb-3">
                  <span className="block text-sm font-medium">{a.title}</span>
                  {a.detail && <span className="block truncate text-xs text-muted-foreground">{a.detail}</span>}
                  <span className="mt-0.5 block text-[11px] text-muted-foreground/80">{formatRelative(a.at)}</span>
                </span>
              </>
            );
            return (
              <StaggerItem as="li" key={a.id}>
                {a.href ? (
                  <Link href={a.href} className="flex gap-3 rounded-xl pt-1 outline-none hover:opacity-80 focus-visible:ring-[3px] focus-visible:ring-ring/40">
                    {content}
                  </Link>
                ) : (
                  <div className="flex gap-3 pt-1">{content}</div>
                )}
              </StaggerItem>
            );
          })}
        </Stagger>
      )}
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* Dokumente                                                           */
/* ------------------------------------------------------------------ */

export function DocumentsOverview({ state }: { state: AppState }) {
  const docs = [...state.documents].sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt)).slice(0, 3);
  return (
    <Panel title="Dokumente" icon={FileText} action={<PanelLink href="/dokumente/">Alle</PanelLink>}>
      {docs.length === 0 ? (
        <EmptyState
          compact
          icon={Upload}
          title="Noch keine Dokumente"
          description="Lade Belege, Verträge oder Rechnungen hoch – sicher an einem Ort."
          action={
            <Button asChild variant="outline" size="sm">
              <Link href="/dokumente/?upload=1">Hochladen</Link>
            </Button>
          }
        />
      ) : (
        <>
          <p className="mb-4 text-sm text-muted-foreground">
            <span className="font-semibold text-foreground tabular-nums">{state.documents.length}</span> Dokumente ·{" "}
            {formatBytes(state.usage.storageBytes)} belegt
          </p>
          <Stagger className="grid grid-cols-3 gap-2.5">
            {docs.map((d) => (
              <StaggerItem key={d.id}>
                <Link href={`/dokumente/?doc=${d.id}`} className="group block outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 rounded-xl">
                  <DocThumb doc={d} className="transition-transform duration-300 group-hover:-translate-y-1" />
                  <p className="mt-2 truncate text-xs font-medium">{d.name}</p>
                </Link>
              </StaggerItem>
            ))}
          </Stagger>
        </>
      )}
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* Kontingente (Meter-Liste)                                           */
/* ------------------------------------------------------------------ */

export function UsageCard({ state }: { state: AppState }) {
  const plan = PLANS[state.profile.plan];
  return (
    <Panel
      title="Dein Kontingent"
      icon={Sparkles}
      action={
        <Link href="/einstellungen/abonnement/" className="rounded-md bg-surface-3 px-2 py-0.5 text-[11px] font-semibold tracking-wide uppercase">
          {plan.name}
        </Link>
      }
    >
      <UsageMeters state={state} />
      <p className="mt-5 text-xs text-muted-foreground">
        Monatliche Kontingente setzen sich am {usageResetDate(state).toLocaleDateString("de-DE", { day: "numeric", month: "long" })} zurück.
      </p>
    </Panel>
  );
}

/* ------------------------------------------------------------------ */

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <span className="sr-only">Übersicht wird geladen</span>
      <div className="space-y-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-8 w-64" />
      </div>
      <Skeleton className="h-[360px] rounded-[28px]" />
      <Skeleton className="h-28 rounded-3xl" />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="surface rounded-3xl p-5 lg:col-span-2">
          <ListSkeleton rows={3} />
        </div>
        <div className="surface rounded-3xl p-5">
          <ListSkeleton rows={3} />
        </div>
      </div>
    </div>
  );
}
