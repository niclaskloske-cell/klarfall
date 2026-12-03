"use client";

import { Bell, CircleHelp, Gem, LogOut, Menu, Plus } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { APP_NAV, MOBILE_PRIMARY } from "@/config/site";
import { endDemoSession } from "@/lib/session";
import { useAppState } from "@/lib/store/store";
import { cn } from "@/lib/utils";
import { isNavActive } from "./app-sidebar";
import { useAppUi } from "./app-ui-context";

/** Mobile Bottom-Navigation: 4 Hauptbereiche + „Mehr“. Der Assistent sitzt prominent in der Mitte. */
export function MobileNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [moreOpen, setMoreOpen] = useState(false);
  const { openNewCase } = useAppUi();
  const state = useAppState();
  useLayoutEffect(() => () => setMoreOpen(false), []);

  const primary = APP_NAV.filter((i) => MOBILE_PRIMARY.includes(i.href));
  const secondary = APP_NAV.filter((i) => !MOBILE_PRIMARY.includes(i.href));
  const moreActive = secondary.some((i) => isNavActive(pathname, i.href)) || ["/tarife", "/benachrichtigungen"].some((h) => isNavActive(pathname, h));
  const unread = state?.notifications.filter((n) => !n.read).length ?? 0;

  const ordered = [primary[0], primary[1], primary[2], primary[3]];

  return (
    <>
      <nav
        aria-label="Hauptnavigation"
        className="touch-chrome fixed inset-x-0 bottom-0 z-30 border-t border-border/70 bg-background/85 pb-safe backdrop-blur-xl lg:hidden"
      >
        <ul className="mx-auto grid h-16 max-w-md grid-cols-5 items-center px-2">
          {ordered.map((item) => {
            const active = isNavActive(pathname, item.href);
            const isAssistant = item.href === "/assistent";
            return (
              <li key={item.href} className="flex justify-center">
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex flex-col items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40",
                    active ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {isAssistant ? (
                    <span
                      className={cn(
                        "-mt-6 grid size-12 place-items-center rounded-2xl bg-gradient-brand text-white shadow-glow ring-4 ring-background transition-transform active:scale-95",
                        active && "scale-105",
                      )}
                    >
                      <item.icon className="size-5" />
                    </span>
                  ) : (
                    <span className="relative grid h-7 w-12 place-items-center">
                      {active && (
                        <motion.span
                          layoutId="mobile-active"
                          className="absolute inset-0 rounded-full bg-brand-soft"
                          transition={{ type: "spring", stiffness: 500, damping: 38 }}
                        />
                      )}
                      <item.icon className={cn("relative size-5", active && "text-brand-strong")} />
                    </span>
                  )}
                  <span>{item.short}</span>
                </Link>
              </li>
            );
          })}
          <li className="flex justify-center">
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-haspopup="dialog"
              className={cn(
                "relative flex flex-col items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40",
                moreActive ? "text-foreground" : "text-muted-foreground",
              )}
            >
              <span className={cn("relative grid h-7 w-12 place-items-center rounded-full", moreActive && "bg-brand-soft")}>
                <Menu className={cn("size-5", moreActive && "text-brand-strong")} />
                {unread > 0 && <span className="absolute top-0.5 right-2.5 size-2 rounded-full bg-destructive-strong ring-2 ring-background" />}
              </span>
              <span>Mehr</span>
            </button>
          </li>
        </ul>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom" className="lg:hidden">
          <SheetHeader className="pt-2">
            <SheetTitle>Mehr</SheetTitle>
            <SheetDescription>Weitere Bereiche und Einstellungen</SheetDescription>
          </SheetHeader>
          <div className="grid grid-cols-2 gap-2 px-5">
            {[
              ...secondary.map((i) => ({ href: i.href, label: i.label, icon: i.icon })),
              { href: "/benachrichtigungen/", label: unread ? `Mitteilungen (${unread})` : "Mitteilungen", icon: Bell },
              { href: "/tarife/", label: "Tarife", icon: Gem },
              { href: "/hilfe/", label: "Hilfe", icon: CircleHelp },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMoreOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5 text-sm font-medium transition-colors hover:bg-accent",
                  isNavActive(pathname, item.href) && "border-brand/40 bg-brand-soft/50",
                )}
              >
                <item.icon className="size-5 text-brand-strong" />
                {item.label}
              </Link>
            ))}
            <button
              type="button"
              onClick={() => {
                setMoreOpen(false);
                openNewCase();
              }}
              className="flex items-center gap-3 rounded-2xl bg-primary p-3.5 text-sm font-medium text-primary-foreground"
            >
              <Plus className="size-5" /> Neues Anliegen
            </button>
            <button
              type="button"
              onClick={() => {
                endDemoSession();
                router.push("/login/?abgemeldet=1");
              }}
              className="flex items-center gap-3 rounded-2xl border border-border p-3.5 text-sm font-medium text-destructive-strong hover:bg-destructive-soft"
            >
              <LogOut className="size-5" /> Abmelden
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
