"use client";

import { BellOff, Check, CheckCheck, Mail, MailOpen, MoreHorizontal, Settings2, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { NOTIFICATION_META } from "@/components/layout/notification-meta";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState, PageSkeleton } from "@/components/states/states";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { formatRelative, startOfDay } from "@/lib/format";
import { deleteNotification, markAllNotificationsRead, markNotificationRead, restoreNotification } from "@/lib/store/actions";
import { useAppState } from "@/lib/store/store";
import { cn } from "@/lib/utils";
import type { AppNotification, NotificationKind } from "@/types/domain";

type Filter = "alle" | "ungelesen" | NotificationKind;

function groupLabel(iso: string, now: Date) {
  const diff = Math.round((startOfDay(now).getTime() - startOfDay(new Date(iso)).getTime()) / 86_400_000);
  if (diff <= 0) return "Heute";
  if (diff === 1) return "Gestern";
  if (diff < 7) return "Diese Woche";
  return "Älter";
}

export function NotificationCenter() {
  const state = useAppState();
  const [filter, setFilter] = useState<Filter>("alle");
  if (!state) return <PageSkeleton rows={2} />;

  const all = [...state.notifications].sort((a, b) => b.at.localeCompare(a.at));
  const unread = all.filter((n) => !n.read).length;
  const kinds = [...new Set(all.map((n) => n.kind))];
  const filters: { id: Filter; label: string; count: number }[] = [
    { id: "alle", label: "Alle", count: all.length },
    { id: "ungelesen", label: "Ungelesen", count: unread },
    ...kinds.map((k) => ({ id: k as Filter, label: NOTIFICATION_META[k].label, count: all.filter((n) => n.kind === k).length })),
  ];
  const visible = all.filter((n) => (filter === "alle" ? true : filter === "ungelesen" ? !n.read : n.kind === filter));
  const now = new Date();
  const groups = visible.reduce<{ label: string; items: AppNotification[] }[]>((acc, n) => {
    const label = groupLabel(n.at, now);
    const last = acc.at(-1);
    if (last?.label === label) last.items.push(n);
    else acc.push({ label, items: [n] });
    return acc;
  }, []);

  const remove = (n: AppNotification) => {
    const removed = deleteNotification(n.id);
    if (removed) toast("Benachrichtigung gelöscht", { action: { label: "Rückgängig", onClick: () => restoreNotification(removed) } });
  };

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Benachrichtigungen"
        description={unread ? `${unread} ungelesen` : "Du bist auf dem neuesten Stand."}
        actions={
          <>
            {unread > 0 && (
              <Button variant="outline" onClick={markAllNotificationsRead}>
                <CheckCheck /> Alle gelesen
              </Button>
            )}
            <Button variant="ghost" size="icon" asChild>
              <Link href="/einstellungen/benachrichtigungen/" aria-label="Benachrichtigungen einstellen">
                <Settings2 />
              </Link>
            </Button>
          </>
        }
        className="mb-5"
      />

      {all.length > 0 && (
        <div role="group" aria-label="Filter" className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          {filters.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(f.id)}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/40",
                  active ? "border-transparent bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                {f.label}
                <span className={cn("tabular-nums", active ? "text-primary-foreground/70" : "text-muted-foreground/80")}>{f.count}</span>
              </button>
            );
          })}
        </div>
      )}

      {visible.length === 0 ? (
        <div className="surface rounded-3xl">
          <EmptyState
            icon={all.length ? Check : BellOff}
            title={all.length ? "Hier ist nichts offen" : "Keine Benachrichtigungen"}
            description={
              all.length ? "In diesem Filter gibt es gerade nichts. Gut so." : "Wir melden uns, wenn eine Frist näher rückt oder sich in einem Fall etwas tut."
            }
            action={
              all.length && filter !== "alle" ? (
                <Button variant="outline" onClick={() => setFilter("alle")}>
                  Alle anzeigen
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="space-y-6">
          {groups.map((g) => (
            <section key={g.label} aria-label={g.label}>
              <h2 className="mb-2 px-1 text-[13px] font-medium text-muted-foreground">{g.label}</h2>
              <ul className="surface divide-y divide-border overflow-hidden rounded-3xl">
                <AnimatePresence initial={false}>
                  {g.items.map((n) => (
                    <motion.li key={n.id} layout exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                      <NotificationRow n={n} onDelete={() => remove(n)} />
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function NotificationRow({ n, onDelete }: { n: AppNotification; onDelete: () => void }) {
  const meta = NOTIFICATION_META[n.kind];
  const body = (
    <>
      <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", meta.tone)}>
        <meta.icon className="size-[18px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className={cn("text-sm", n.read ? "font-medium text-foreground/85" : "font-semibold")}>{n.title}</span>
          {!n.read && (
            <span className="size-2 shrink-0 rounded-full bg-brand">
              <span className="sr-only">ungelesen</span>
            </span>
          )}
        </span>
        <span className="mt-0.5 block text-[13px] text-muted-foreground">{n.body}</span>
        <span className="mt-1 block text-[11px] text-muted-foreground/90">
          {meta.label} · {formatRelative(n.at)}
        </span>
      </span>
    </>
  );
  return (
    <div className={cn("flex items-start gap-1 pr-2 transition-colors sm:pr-3", !n.read && "bg-brand-soft/25")}>
      {n.href ? (
        <Link
          href={n.href}
          onClick={() => markNotificationRead(n.id)}
          className="flex min-w-0 flex-1 gap-3.5 py-3.5 pl-4 outline-none hover:opacity-85 focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:ring-inset sm:pl-5"
        >
          {body}
        </Link>
      ) : (
        <div className="flex min-w-0 flex-1 gap-3.5 py-3.5 pl-4 sm:pl-5">{body}</div>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" className="mt-3" aria-label={`Optionen für „${n.title}“`}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => markNotificationRead(n.id, !n.read)}>
            {n.read ? <Mail /> : <MailOpen />} {n.read ? "Als ungelesen markieren" : "Als gelesen markieren"}
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onSelect={onDelete}>
            <Trash2 /> Löschen
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
