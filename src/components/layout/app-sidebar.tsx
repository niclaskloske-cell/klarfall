"use client";

import { ArrowUpRight, CircleHelp, Command, Gem, Plus, Search } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoEasterEgg } from "@/components/easter-eggs/logo-easter-egg";
import { AnimatedProgress } from "@/components/motion/primitives";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Skeleton } from "@/components/ui/skeleton";
import { PLANS } from "@/config/plans";
import { APP_NAV } from "@/config/site";
import { getUsage } from "@/lib/permissions";
import { useAppState } from "@/lib/store/store";
import { cn } from "@/lib/utils";
import { useAppUi } from "./app-ui-context";
import { UserMenu } from "./user-menu";

export function isNavActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppSidebar() {
  const pathname = usePathname();
  const { openNewCase, setCommandOpen } = useAppUi();
  const state = useAppState();
  const openCases = state?.cases.filter((c) => c.status !== "geloest" && c.status !== "geschlossen").length;

  return (
    <aside
      aria-label="Hauptnavigation"
      className="fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col border-r border-sidebar-border bg-sidebar lg:flex"
    >
      <div className="flex h-16 items-center px-5">
        <LogoEasterEgg />
      </div>

      <div className="space-y-2 px-3 pt-1">
        <Button className="w-full justify-start gap-2.5" onClick={() => openNewCase()}>
          <Plus className="size-4" /> Neues Anliegen
        </Button>
        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="flex h-9 w-full items-center gap-2.5 rounded-xl border border-border bg-surface-2/60 px-3 text-sm text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:outline-none"
        >
          <Search className="size-4" />
          <span className="flex-1 text-left">Suchen …</span>
          <span className="flex items-center gap-0.5">
            <Kbd>
              <Command className="size-3" />
            </Kbd>
            <Kbd>K</Kbd>
          </span>
        </button>
      </div>

      <nav className="mt-5 flex-1 overflow-y-auto px-3">
        <p className="px-3 pb-2 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">Menü</p>
        <ul className="space-y-0.5">
          {APP_NAV.map((item) => {
            const active = isNavActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40",
                    active ? "text-foreground" : "text-muted-foreground hover:bg-accent/70 hover:text-foreground",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="sidebar-active"
                      className="absolute inset-0 rounded-xl border border-border bg-card shadow-sm"
                      transition={{ type: "spring", stiffness: 500, damping: 38 }}
                    />
                  )}
                  <item.icon
                    className={cn(
                      "relative size-[18px] transition-colors",
                      active ? "text-brand-strong" : "text-muted-foreground group-hover:text-foreground",
                    )}
                  />
                  <span className="relative flex-1">{item.label}</span>
                  {item.href === "/faelle" && openCases !== undefined && openCases > 0 && (
                    <span className="relative rounded-md bg-surface-3 px-1.5 py-0.5 text-[11px] font-semibold text-muted-foreground tabular-nums">
                      {openCases}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>

        <p className="mt-6 px-3 pb-2 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Mehr
        </p>
        <ul className="space-y-0.5">
          <li>
            <Link
              href="/tarife/"
              className="flex h-9 items-center gap-3 rounded-xl px-3 text-sm text-muted-foreground transition-colors hover:bg-accent/70 hover:text-foreground"
            >
              <Gem className="size-[18px]" /> Tarife
            </Link>
          </li>
          <li>
            <Link
              href="/hilfe/"
              className="flex h-9 items-center gap-3 rounded-xl px-3 text-sm text-muted-foreground transition-colors hover:bg-accent/70 hover:text-foreground"
            >
              <CircleHelp className="size-[18px]" /> Hilfe & Kontakt
            </Link>
          </li>
        </ul>
      </nav>

      <div className="space-y-3 border-t border-sidebar-border p-3">
        <PlanStatusCard />
        <UserMenu variant="sidebar" />
      </div>
    </aside>
  );
}

function PlanStatusCard() {
  const state = useAppState();
  if (!state) return <Skeleton className="h-[92px] rounded-2xl" />;
  const plan = PLANS[state.profile.plan];
  const cases = getUsage(state).find((u) => u.key === "activeCases")!;
  const letters = getUsage(state).find((u) => u.key === "letters")!;
  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-surface-2/60 p-3.5">
      <div aria-hidden className="absolute -top-10 -right-10 size-24 rounded-full bg-brand/15 blur-2xl" />
      <div className="relative flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">Dein Tarif</span>
        <span
          className={cn(
            "rounded-md px-1.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase",
            plan.id === "pro" ? "bg-gradient-brand text-white" : "bg-card text-foreground ring-1 ring-border",
          )}
        >
          {plan.name}
        </span>
      </div>
      <div className="relative mt-3 space-y-1.5">
        <div className="flex justify-between text-[11px] text-muted-foreground">
          <span>KI-Schreiben</span>
          <span className="tabular-nums">
            {letters.used} / {letters.limit}
          </span>
        </div>
        <AnimatedProgress value={letters.ratio} label="KI-Schreiben genutzt" tone={letters.ratio >= 0.8 ? "warning" : "brand"} />
        {cases.limit !== null && (
          <p className="pt-0.5 text-[11px] text-muted-foreground">
            {cases.used} von {cases.limit} aktiven Fällen
          </p>
        )}
      </div>
      {plan.id !== "pro" && (
        <Link
          href="/tarife/"
          className="relative mt-3 inline-flex items-center gap-1 text-xs font-medium text-brand-strong hover:underline"
        >
          Tarife vergleichen <ArrowUpRight className="size-3" />
        </Link>
      )}
    </div>
  );
}
