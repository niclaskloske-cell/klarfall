"use client";

import { Bell, BellOff, CheckCheck } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useLayoutEffect, useState } from "react";
import { EmptyState } from "@/components/states/states";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatRelative } from "@/lib/format";
import { markAllNotificationsRead, markNotificationRead } from "@/lib/store/actions";
import { useAppState } from "@/lib/store/store";
import { cn } from "@/lib/utils";
import { NOTIFICATION_META } from "./notification-meta";

export function NotificationsPopover() {
  const state = useAppState();
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => () => setOpen(false), []);
  const items = state?.notifications.slice(0, 6) ?? [];
  const unread = state?.notifications.filter((n) => !n.read).length ?? 0;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={unread ? `Benachrichtigungen, ${unread} ungelesen` : "Benachrichtigungen"}
        >
          <Bell className="size-[18px]" />
          <AnimatePresence>
            {unread > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                className="absolute top-1.5 right-1.5 grid min-w-4 place-items-center rounded-full bg-destructive-strong px-1 text-[10px] leading-4 font-semibold text-white ring-2 ring-background"
              >
                {unread}
              </motion.span>
            )}
          </AnimatePresence>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(380px,calc(100vw-1.5rem))] p-0">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div>
            <p className="text-sm font-semibold">Benachrichtigungen</p>
            <p className="text-xs text-muted-foreground">{unread ? `${unread} ungelesen` : "Alles gelesen"}</p>
          </div>
          {unread > 0 && (
            <Button variant="ghost" size="sm" onClick={markAllNotificationsRead}>
              <CheckCheck /> Alle gelesen
            </Button>
          )}
        </div>
        {items.length === 0 ? (
          <EmptyState compact icon={BellOff} title="Keine Benachrichtigungen" description="Wir melden uns, wenn eine Frist näher rückt." />
        ) : (
          <ul className="max-h-[360px] overflow-y-auto p-1.5">
            {items.map((n) => {
              const meta = NOTIFICATION_META[n.kind];
              return (
                <li key={n.id}>
                  <Link
                    href={n.href ?? "/benachrichtigungen/"}
                    onClick={() => {
                      markNotificationRead(n.id);
                      setOpen(false);
                    }}
                    className="flex gap-3 rounded-xl p-2.5 transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
                  >
                    <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", meta.tone)}>
                      <meta.icon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className={cn("truncate text-sm", n.read ? "font-normal" : "font-semibold")}>{n.title}</span>
                        {!n.read && <span className="size-1.5 shrink-0 rounded-full bg-brand" aria-label="ungelesen" />}
                      </span>
                      <span className="line-clamp-2 text-xs text-muted-foreground">{n.body}</span>
                      <span className="mt-1 block text-[11px] text-muted-foreground/80">{formatRelative(n.at)}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <div className="border-t border-border p-1.5">
          <Button asChild variant="ghost" className="w-full" size="sm">
            <Link href="/benachrichtigungen/" onClick={() => setOpen(false)}>
              Alle Benachrichtigungen anzeigen
            </Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
