"use client";

import { FlaskConical, Search } from "lucide-react";
import Link from "next/link";
import { LogoMark } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { PLANS } from "@/config/plans";
import { SITE } from "@/config/site";
import { useAppState } from "@/lib/store/store";
import { cn } from "@/lib/utils";
import { useAppUi } from "./app-ui-context";
import { NotificationsPopover } from "./notifications-popover";
import { UserMenu } from "./user-menu";

export function AppTopbar() {
  const { setCommandOpen } = useAppUi();
  const state = useAppState();
  const plan = state ? PLANS[state.profile.plan] : null;

  return (
    <header className="pt-safe touch-chrome sticky top-0 z-20 border-b border-border/60 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/65">
      <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-2 px-4 sm:px-6 lg:px-10">
        <Link href="/uebersicht/" className="flex items-center gap-2 rounded-xl lg:hidden" aria-label="KLARFALL – Übersicht">
          <LogoMark className="size-8" />
          <span className="text-sm font-bold tracking-[0.08em]">KLARFALL</span>
        </Link>

        <div className="flex-1" />

        {SITE.demoMode && (
          <Tooltip>
            <TooltipTrigger asChild>
              <span
                tabIndex={0}
                className="hidden items-center gap-1.5 rounded-full border border-dashed border-border-strong px-2.5 py-1 text-xs font-medium text-muted-foreground sm:inline-flex"
              >
                <FlaskConical className="size-3.5" /> Demo-Daten
              </span>
            </TooltipTrigger>
            <TooltipContent>
              Demo-Modus: Alle Inhalte sind Beispieldaten und werden nur lokal in deinem Browser gespeichert. Es ist kein
              Backend und keine echte KI angebunden.
            </TooltipContent>
          </Tooltip>
        )}

        {plan && (
          <Link
            href="/einstellungen/abonnement/"
            className={cn(
              "hidden h-7 items-center rounded-full px-2.5 text-xs font-semibold tracking-wide transition-opacity hover:opacity-85 md:inline-flex",
              plan.id === "pro" ? "bg-gradient-brand text-white" : "bg-card text-foreground ring-1 ring-border",
            )}
          >
            {plan.name}
          </Link>
        )}

        <Button
          variant="ghost"
          size="icon"
          aria-label="Suche öffnen"
          onClick={() => setCommandOpen(true)}
          className="lg:hidden"
        >
          <Search className="size-[18px]" />
        </Button>
        <ThemeToggle />
        <NotificationsPopover />
        <div className="ml-1">
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
